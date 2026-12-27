"""
Dashboard Analytics Routes (100% SQLite database-driven).
"""

from datetime import datetime, timedelta, timezone
from fastapi import APIRouter
from database import db_session
from routes.medicines import fetch_full_medicines

router = APIRouter()


@router.get("/summary")
def dashboard_summary():
    meds = fetch_full_medicines()
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    with db_session() as conn:
        rack_row = conn.execute(
            "SELECT COUNT(*) as total_slots, COUNT(medicine_id) as occupied_slots FROM rack_locations"
        ).fetchone()
        today_row = conn.execute(
            "SELECT COUNT(*) as invoice_count, COALESCE(SUM(total_amount), 0) as revenue FROM sales WHERE substr(sold_at, 1, 10) = ?",
            (today,),
        ).fetchone()
        total_row = conn.execute(
            "SELECT COUNT(*) as invoice_count, COALESCE(SUM(total_amount), 0) as revenue FROM sales"
        ).fetchone()
        daily_rows = conn.execute(
            """
            SELECT substr(sold_at, 1, 10) as day, COUNT(*) as invoices, ROUND(SUM(total_amount), 2) as revenue
            FROM sales GROUP BY substr(sold_at, 1, 10) ORDER BY day ASC
            """
        ).fetchall()
        recent_sales = [
            dict(r)
            for r in conn.execute(
                """
                SELECT s.id, s.invoice_number, s.customer_name, s.payment_method,
                       s.total_amount, s.sold_at, COUNT(si.id) as item_count
                FROM sales s
                LEFT JOIN sale_items si ON si.sale_id = s.id
                GROUP BY s.id ORDER BY s.sold_at DESC LIMIT 6
                """
            ).fetchall()
        ]
        rack_occupancy = [
            dict(r)
            for r in conn.execute(
                """
                SELECT rack_number, section_label, COUNT(*) as total_slots, COUNT(medicine_id) as occupied_slots
                FROM rack_locations GROUP BY rack_number ORDER BY rack_number ASC
                """
            ).fetchall()
        ]

    daily_map = {r["day"]: dict(r) for r in daily_rows}
    sales_trend = []
    for offset in range(-9, 1):
        dt = datetime.now(timezone.utc) + timedelta(days=offset)
        iso = dt.strftime("%Y-%m-%d")
        row = daily_map.get(iso)
        sales_trend.append(
            {
                "date": iso,
                "label": dt.strftime("%b %d"),
                "revenue": float(row["revenue"]) if row else 0.0,
                "invoices": int(row["invoices"]) if row else 0,
            }
        )

    cat_map = {}
    for m in meds:
        c = cat_map.setdefault(m["category"], {"category": m["category"], "medicines": 0, "units": 0})
        c["medicines"] += 1
        c["units"] += m["quantity"]

    attention = sorted(
        [m for m in meds if m["expiry_status"] != "valid" or m["stock_status"] != "in_stock"],
        key=lambda x: x["days_to_expiry"],
    )[:8]

    return {
        "metrics": {
            "total_medicines": len(meds),
            "total_units": sum(m["quantity"] for m in meds),
            "inventory_value": round(sum(m["quantity"] * m["unit_price"] for m in meds), 2),
            "low_stock_count": sum(1 for m in meds if m["stock_status"] == "low_stock"),
            "out_of_stock_count": sum(1 for m in meds if m["stock_status"] == "out_of_stock"),
            "expiring_soon_count": sum(1 for m in meds if m["expiry_status"] == "expiring_soon"),
            "expired_count": sum(1 for m in meds if m["expiry_status"] == "expired"),
            "total_slots": rack_row["total_slots"],
            "occupied_slots": rack_row["occupied_slots"],
            "today_revenue": round(float(today_row["revenue"]), 2),
            "today_invoices": today_row["invoice_count"],
            "total_revenue": round(float(total_row["revenue"]), 2),
            "total_invoices": total_row["invoice_count"],
        },
        "sales_trend": sales_trend,
        "category_breakdown": sorted(cat_map.values(), key=lambda x: x["units"], reverse=True),
        "rack_occupancy": rack_occupancy,
        "recent_sales": recent_sales,
        "attention_items": attention,
    }
