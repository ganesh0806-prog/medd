"""
Sales & Billing Routes.
Automatically deducts stock, logs stock movements, prevents overselling,
and strictly blocks selling expired medicines.
"""

from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException
from database import db_session
from routes.medicines import fetch_full_medicines
from schemas import SaleCreateRequest

router = APIRouter()


@router.get("")
def list_sales():
    with db_session() as conn:
        sales = [
            dict(r)
            for r in conn.execute(
                """
                SELECT id, invoice_number, customer_name, customer_phone, payment_method,
                       subtotal, discount_amount, tax_amount, total_amount, sold_at
                FROM sales ORDER BY sold_at DESC, id DESC
                """
            ).fetchall()
        ]
        for s in sales:
            s["items"] = [
                dict(it)
                for it in conn.execute(
                    "SELECT id, medicine_id, medicine_name, slot_id, quantity, unit_price, line_total FROM sale_items WHERE sale_id = ?",
                    (s["id"],),
                ).fetchall()
            ]
    return {"sales": sales}


@router.post("", status_code=201)
def create_sale(payload: SaleCreateRequest):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Add at least one medicine to generate a bill.")

    meds_by_id = {m["id"]: m for m in fetch_full_medicines()}
    qty_map = {}
    for item in payload.items:
        qty_map[item.medicine_id] = qty_map.get(item.medicine_id, 0) + item.quantity

    validated = []
    for med_id, qty in qty_map.items():
        med = meds_by_id.get(med_id)
        if not med:
            raise HTTPException(status_code=404, detail=f"Medicine ID {med_id} not found.")
        if med["expiry_status"] == "expired":
            raise HTTPException(
                status_code=400,
                detail=f"Sale blocked: '{med['name']}' (Batch {med['batch_number']}) expired on {med['expiry_date']}.",
            )
        if qty > med["quantity"]:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for '{med['name']}'. Available: {med['quantity']}, requested: {qty}.",
            )
        validated.append((med, qty, round(med["unit_price"] * qty, 2)))

    subtotal = round(sum(line_total for _, _, line_total in validated), 2)
    discount_amount = round(subtotal * (payload.discount_percent / 100.0), 2)
    tax_amount = round((subtotal - discount_amount) * 0.05, 2)
    total_amount = round(subtotal - discount_amount + tax_amount, 2)
    sold_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    with db_session() as conn:
        count = conn.execute("SELECT COUNT(*) FROM sales").fetchone()[0]
        invoice_number = f"INV-{datetime.now(timezone.utc).year}-{1001 + count}"
        cursor = conn.execute(
            """
            INSERT INTO sales (
                invoice_number, customer_name, customer_phone, payment_method,
                subtotal, discount_amount, tax_amount, total_amount, sold_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                invoice_number,
                payload.customer_name.strip() or "Walk-in Customer",
                payload.customer_phone.strip() if payload.customer_phone else None,
                payload.payment_method,
                subtotal,
                discount_amount,
                tax_amount,
                total_amount,
                sold_at,
            ),
        )
        sale_id = cursor.lastrowid
        items_out = []
        for med, qty, line_total in validated:
            new_qty = med["quantity"] - qty
            conn.execute(
                """
                INSERT INTO sale_items (sale_id, medicine_id, medicine_name, slot_id, quantity, unit_price, line_total)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (sale_id, med["id"], med["name"], med["slot_id"], qty, med["unit_price"], line_total),
            )
            conn.execute(
                "UPDATE inventory SET quantity = ?, updated_at = datetime('now') WHERE medicine_id = ?",
                (new_qty, med["id"]),
            )
            conn.execute(
                """
                INSERT INTO stock_movements (medicine_id, movement_type, quantity_change, previous_qty, new_qty, reference_note, created_at)
                VALUES (?, 'SALE', ?, ?, ?, ?, ?)
                """,
                (med["id"], -qty, med["quantity"], new_qty, f"Sold under {invoice_number}", sold_at),
            )
            items_out.append(
                {
                    "medicine_id": med["id"],
                    "medicine_name": med["name"],
                    "slot_id": med["slot_id"],
                    "quantity": qty,
                    "unit_price": med["unit_price"],
                    "line_total": line_total,
                }
            )

    return {
        "sale": {
            "id": sale_id,
            "invoice_number": invoice_number,
            "customer_name": payload.customer_name.strip() or "Walk-in Customer",
            "customer_phone": payload.customer_phone,
            "payment_method": payload.payment_method,
            "subtotal": subtotal,
            "discount_amount": discount_amount,
            "tax_amount": tax_amount,
            "total_amount": total_amount,
            "sold_at": sold_at,
            "items": items_out,
        }
    }
