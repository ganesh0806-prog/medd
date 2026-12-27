"""
Inventory Stock Adjustment, Movements Log, and Expiry/Low-Stock Alert Routes.
"""

from fastapi import APIRouter, HTTPException, Query
from database import db_session
from routes.medicines import fetch_full_medicines
from schemas import StockAdjustRequest

router = APIRouter()


@router.post("/adjust")
def adjust_stock(payload: StockAdjustRequest):
    if payload.quantity_delta == 0:
        raise HTTPException(status_code=400, detail="Quantity adjustment cannot be zero.")
    if payload.movement_type not in ("RESTOCK", "ADJUSTMENT", "EXPIRED_REMOVAL"):
        raise HTTPException(status_code=400, detail="Invalid movement type.")

    with db_session() as conn:
        inv = conn.execute(
            "SELECT quantity, batch_number, expiry_date FROM inventory WHERE medicine_id = ?",
            (payload.medicine_id,),
        ).fetchone()
        if not inv:
            raise HTTPException(status_code=404, detail="Inventory record not found.")

        new_qty = inv["quantity"] + payload.quantity_delta
        if new_qty < 0:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot reduce stock below 0 (current stock: {inv['quantity']}).",
            )

        conn.execute(
            """
            UPDATE inventory
            SET quantity = ?, batch_number = ?, expiry_date = ?, updated_at = datetime('now')
            WHERE medicine_id = ?
            """,
            (
                new_qty,
                (payload.new_batch_number or "").strip() or inv["batch_number"],
                payload.new_expiry_date or inv["expiry_date"],
                payload.medicine_id,
            ),
        )
        conn.execute(
            """
            INSERT INTO stock_movements (medicine_id, movement_type, quantity_change, previous_qty, new_qty, reference_note)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                payload.medicine_id,
                payload.movement_type,
                payload.quantity_delta,
                inv["quantity"],
                new_qty,
                (payload.reference_note or f"{payload.movement_type} updated by staff").strip(),
            ),
        )

    updated = next((m for m in fetch_full_medicines() if m["id"] == payload.medicine_id), None)
    return {"medicine": updated}


@router.get("/movements")
def stock_movements(limit: int = Query(30, ge=1, le=100)):
    with db_session() as conn:
        rows = [
            dict(r)
            for r in conn.execute(
                """
                SELECT sm.id, sm.medicine_id, m.name as medicine_name, r.slot_id,
                       sm.movement_type, sm.quantity_change, sm.previous_qty, sm.new_qty,
                       sm.reference_note, sm.created_at
                FROM stock_movements sm
                JOIN medicines m ON m.id = sm.medicine_id
                LEFT JOIN rack_locations r ON r.medicine_id = m.id
                ORDER BY sm.created_at DESC, sm.id DESC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()
        ]
    return {"movements": rows}


@router.get("/alerts")
def inventory_alerts():
    meds = fetch_full_medicines()
    return {
        "expired": sorted([m for m in meds if m["expiry_status"] == "expired"], key=lambda x: x["days_to_expiry"]),
        "expiring_soon": sorted([m for m in meds if m["expiry_status"] == "expiring_soon"], key=lambda x: x["days_to_expiry"]),
        "low_stock": sorted([m for m in meds if m["stock_status"] == "low_stock"], key=lambda x: x["quantity"]),
        "out_of_stock": [m for m in meds if m["stock_status"] == "out_of_stock"],
    }
