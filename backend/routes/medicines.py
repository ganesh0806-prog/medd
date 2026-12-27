"""
Medicines, AI TF-IDF Search, Barcode Lookup, and Rack Location Routes.
"""

from datetime import datetime, timezone
from typing import Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query
from database import db_session
from schemas import MedicineCreate, MedicineUpdate
from seed_data import compute_ean13
from services.medicine_search import recommend_similar, search_medicines

router = APIRouter()


def _days_until(date_str: str) -> int:
    today = datetime.now(timezone.utc).date()
    target = datetime.strptime(date_str, "%Y-%m-%d").date()
    return (target - today).days


def fetch_full_medicines() -> List[Dict]:
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT m.id, m.name, m.brand, m.generic_name, m.category, m.dosage_form,
                   m.strength, m.description, m.manufacturer, m.unit_price, m.requires_prescription,
                   r.slot_id, r.rack_number, r.row_label, r.col_number,
                   i.quantity, i.reorder_level, i.batch_number, i.mfg_date, i.expiry_date, i.supplier_name,
                   b.barcode_value
            FROM medicines m
            JOIN inventory i ON i.medicine_id = m.id
            LEFT JOIN rack_locations r ON r.medicine_id = m.id
            LEFT JOIN barcode_records b ON b.medicine_id = m.id
            ORDER BY m.name ASC
            """
        ).fetchall()

    results = []
    for row in rows:
        item = dict(row)
        days = _days_until(item["expiry_date"])
        item["days_to_expiry"] = days
        item["expiry_status"] = "expired" if days < 0 else ("expiring_soon" if days <= 30 else "valid")
        item["stock_status"] = (
            "out_of_stock" if item["quantity"] == 0 else ("low_stock" if item["quantity"] <= item["reorder_level"] else "in_stock")
        )
        results.append(item)
    return results


@router.get("/medicines")
def list_medicines(
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
):
    meds = fetch_full_medicines()
    if category and category != "All":
        meds = [m for m in meds if m["category"] == category]
    if status and status != "all":
        if status in ("low_stock", "out_of_stock"):
            meds = [m for m in meds if m["stock_status"] == status]
        elif status in ("expiring_soon", "expired"):
            meds = [m for m in meds if m["expiry_status"] == status]
        elif status == "sellable":
            meds = [m for m in meds if m["expiry_status"] != "expired" and m["quantity"] > 0]
    if q and q.strip():
        needle = q.strip().lower()
        meds = [
            m for m in meds
            if needle in m["name"].lower()
            or needle in m["brand"].lower()
            or needle in m["generic_name"].lower()
            or needle in m["category"].lower()
            or needle in (m.get("slot_id") or "").lower()
            or needle in (m.get("barcode_value") or "").lower()
        ]
    return {"medicines": meds}


@router.get("/medicines/search")
def ai_search(q: str = Query(""), limit: int = Query(12, ge=1, le=40)):
    meds = fetch_full_medicines()
    matches = search_medicines(meds, q, limit=limit)
    return {
        "query": q,
        "algorithm": "TF-IDF Vectorization (unigrams + bigrams, sublinear TF) + Cosine Similarity",
        "corpus_size": len(meds),
        "disclaimer": "For inventory discovery and shelf location only. Does not diagnose diseases or prescribe medicines.",
        "results": matches,
    }


@router.get("/medicines/{medicine_id}/recommendations")
def medicine_recommendations(medicine_id: int):
    meds = fetch_full_medicines()
    source = next((m for m in meds if m["id"] == medicine_id), None)
    if not source:
        raise HTTPException(status_code=404, detail="Medicine not found.")
    return {
        "source": source,
        "recommendations": recommend_similar(meds, medicine_id, limit=6),
        "disclaimer": "Similarity matches are based purely on stored catalog text attributes for inventory lookup.",
    }


@router.get("/medicines/barcode/{code}")
def lookup_barcode(code: str):
    meds = fetch_full_medicines()
    found = next((m for m in meds if m.get("barcode_value") == code.strip()), None)
    if not found:
        raise HTTPException(status_code=404, detail=f"No medicine found for barcode '{code}'.")
    return {"medicine": found, "similar": recommend_similar(meds, found["id"], limit=3)}


@router.post("/medicines", status_code=201)
def add_medicine(payload: MedicineCreate):
    if payload.expiry_date <= payload.mfg_date:
        raise HTTPException(status_code=400, detail="Expiry date must be later than manufacturing date.")

    with db_session() as conn:
        slot = conn.execute(
            "SELECT slot_id, medicine_id FROM rack_locations WHERE slot_id = ?",
            (payload.slot_id.strip(),),
        ).fetchone()
        if not slot:
            raise HTTPException(status_code=400, detail=f"Rack slot '{payload.slot_id}' does not exist.")
        if slot["medicine_id"] is not None:
            raise HTTPException(status_code=409, detail=f"Rack slot '{payload.slot_id}' is already occupied.")

        max_id = conn.execute("SELECT COALESCE(MAX(id), 0) FROM medicines").fetchone()[0]
        barcode = (payload.barcode_value or "").strip() or compute_ean13(max_id + 100)
        if conn.execute("SELECT id FROM barcode_records WHERE barcode_value = ?", (barcode,)).fetchone():
            raise HTTPException(status_code=409, detail=f"Barcode '{barcode}' is already assigned.")

        cursor = conn.execute(
            """
            INSERT INTO medicines (
                name, brand, generic_name, category, dosage_form, strength,
                description, manufacturer, unit_price, requires_prescription
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.name.strip(),
                payload.brand.strip(),
                payload.generic_name.strip(),
                payload.category.strip(),
                payload.dosage_form.strip(),
                payload.strength.strip(),
                payload.description.strip() or f"{payload.name} ({payload.generic_name}) stocked in {payload.category}.",
                payload.manufacturer.strip(),
                payload.unit_price,
                1 if payload.requires_prescription else 0,
            ),
        )
        med_id = cursor.lastrowid
        batch = (payload.batch_number or "").strip() or f"MF26N{med_id:03d}"

        conn.execute(
            """
            INSERT INTO inventory (medicine_id, batch_number, quantity, reorder_level, mfg_date, expiry_date, supplier_name)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (med_id, batch, payload.quantity, payload.reorder_level, payload.mfg_date, payload.expiry_date, payload.supplier_name.strip()),
        )
        conn.execute("UPDATE rack_locations SET medicine_id = ? WHERE slot_id = ?", (med_id, slot["slot_id"]))
        fmt = "EAN13" if len(barcode) == 13 and barcode.isdigit() else "CODE128"
        conn.execute(
            "INSERT INTO barcode_records (medicine_id, barcode_value, format) VALUES (?, ?, ?)",
            (med_id, barcode, fmt),
        )
        conn.execute(
            """
            INSERT INTO stock_movements (medicine_id, movement_type, quantity_change, previous_qty, new_qty, reference_note)
            VALUES (?, 'INITIAL', ?, 0, ?, ?)
            """,
            (med_id, payload.quantity, payload.quantity, f"Initial entry · Batch {batch}"),
        )

    created = next((m for m in fetch_full_medicines() if m["id"] == med_id), None)
    return {"medicine": created}


@router.put("/medicines/{medicine_id}")
def update_medicine(medicine_id: int, payload: MedicineUpdate):
    if payload.expiry_date <= payload.mfg_date:
        raise HTTPException(status_code=400, detail="Expiry date must be later than manufacturing date.")

    with db_session() as conn:
        if not conn.execute("SELECT id FROM medicines WHERE id = ?", (medicine_id,)).fetchone():
            raise HTTPException(status_code=404, detail="Medicine not found.")

        if payload.slot_id:
            slot = conn.execute(
                "SELECT slot_id, medicine_id FROM rack_locations WHERE slot_id = ?",
                (payload.slot_id.strip(),),
            ).fetchone()
            if not slot:
                raise HTTPException(status_code=400, detail=f"Rack slot '{payload.slot_id}' does not exist.")
            if slot["medicine_id"] is not None and slot["medicine_id"] != medicine_id:
                raise HTTPException(status_code=409, detail=f"Rack slot '{payload.slot_id}' is occupied.")

        if payload.barcode_value:
            dup = conn.execute(
                "SELECT id FROM barcode_records WHERE barcode_value = ? AND medicine_id != ?",
                (payload.barcode_value.strip(), medicine_id),
            ).fetchone()
            if dup:
                raise HTTPException(status_code=409, detail="Barcode already assigned to another medicine.")

        conn.execute(
            """
            UPDATE medicines
            SET name=?, brand=?, generic_name=?, category=?, dosage_form=?, strength=?,
                description=?, manufacturer=?, unit_price=?, requires_prescription=?, updated_at=datetime('now')
            WHERE id=?
            """,
            (
                payload.name.strip(), payload.brand.strip(), payload.generic_name.strip(),
                payload.category.strip(), payload.dosage_form.strip(), payload.strength.strip(),
                payload.description.strip(), payload.manufacturer.strip(), payload.unit_price,
                1 if payload.requires_prescription else 0, medicine_id,
            ),
        )
        conn.execute(
            """
            UPDATE inventory
            SET batch_number=?, reorder_level=?, mfg_date=?, expiry_date=?, supplier_name=?, updated_at=datetime('now')
            WHERE medicine_id=?
            """,
            (payload.batch_number.strip(), payload.reorder_level, payload.mfg_date, payload.expiry_date, payload.supplier_name.strip(), medicine_id),
        )
        if payload.slot_id:
            conn.execute("UPDATE rack_locations SET medicine_id = NULL WHERE medicine_id = ?", (medicine_id,))
            conn.execute("UPDATE rack_locations SET medicine_id = ? WHERE slot_id = ?", (medicine_id, payload.slot_id.strip()))
        if payload.barcode_value:
            conn.execute(
                "UPDATE barcode_records SET barcode_value = ? WHERE medicine_id = ?",
                (payload.barcode_value.strip(), medicine_id),
            )

    updated = next((m for m in fetch_full_medicines() if m["id"] == medicine_id), None)
    return {"medicine": updated}


@router.delete("/medicines/{medicine_id}")
def delete_medicine(medicine_id: int):
    with db_session() as conn:
        count = conn.execute("SELECT COUNT(*) FROM sale_items WHERE medicine_id = ?", (medicine_id,)).fetchone()[0]
        if count > 0:
            raise HTTPException(
                status_code=409,
                detail="Cannot delete a medicine present in historical sales invoices. Adjust stock to 0 instead.",
            )
        cur = conn.execute("DELETE FROM medicines WHERE id = ?", (medicine_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Medicine not found.")
    return {"deleted": True, "id": medicine_id}


@router.get("/racks")
def list_racks():
    meds_by_id = {m["id"]: m for m in fetch_full_medicines()}
    with db_session() as conn:
        rows = conn.execute(
            "SELECT id, rack_number, row_label, col_number, slot_id, section_label, medicine_id FROM rack_locations ORDER BY rack_number, row_label, col_number"
        ).fetchall()

    grouped = {}
    for row in rows:
        item = dict(row)
        rnum = item["rack_number"]
        group = grouped.setdefault(
            rnum,
            {"rack_number": rnum, "section_label": item["section_label"], "occupied": 0, "total": 0, "slots": []},
        )
        med = meds_by_id.get(item["medicine_id"]) if item["medicine_id"] else None
        group["total"] += 1
        if med:
            group["occupied"] += 1
        group["slots"].append({**item, "medicine": med})

    return {"racks": list(grouped.values())}


@router.get("/racks/available-slots")
def available_slots():
    with db_session() as conn:
        rows = [
            dict(r)
            for r in conn.execute(
                "SELECT slot_id, rack_number, row_label, col_number, section_label FROM rack_locations WHERE medicine_id IS NULL ORDER BY slot_id ASC"
            ).fetchall()
        ]
    return {"slots": rows}
