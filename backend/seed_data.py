"""
Database Seeding Script for MediFind AI.
Populates 5 physical racks (100 slots), 40 medicines from backend/services/medicines.csv,
unique EAN-13 barcodes, opening stock records, and realistic sales invoices.
"""

import csv
from datetime import datetime, timedelta, timezone
from pathlib import Path
from database import db_session

BACKEND_DIR = Path(__file__).resolve().parent
CSV_PATH = BACKEND_DIR / "services" / "medicines.csv"

RACK_SECTIONS = {
    "R1": "Analgesics & Cardiac",
    "R2": "Antibiotics & Allergy",
    "R3": "Digestive Care",
    "R4": "Diabetes & Vitamins",
    "R5": "Eye, Skin & First Aid",
}


def compute_ean13(seed_index: int) -> str:
    """Generate a valid EAN-13 barcode with check digit."""
    body = f"8901234{seed_index:05d}"
    total = sum(int(d) if i % 2 == 0 else int(d) * 3 for i, d in enumerate(body))
    check = (10 - (total % 10)) % 10
    return f"{body}{check}"


def date_offset(days: int) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).strftime("%Y-%m-%d")


def datetime_offset(days: int, hour: int = 10, minute: int = 15) -> str:
    dt = datetime.now(timezone.utc) + timedelta(days=days)
    return dt.replace(hour=hour, minute=minute, second=0, microsecond=0).strftime("%Y-%m-%d %H:%M:%S")


def seed_database() -> None:
    """Seed racks, medicines, inventory, barcodes, and sample sales if DB is empty."""
    with db_session() as conn:
        rack_count = conn.execute("SELECT COUNT(*) FROM rack_locations").fetchone()[0]
        if rack_count == 0:
            for rack in ["R1", "R2", "R3", "R4", "R5"]:
                for row in ["A", "B", "C", "D"]:
                    for col in ["01", "02", "03", "04", "05"]:
                        slot_id = f"{rack}-{row}-{col}"
                        conn.execute(
                            "INSERT INTO rack_locations (rack_number, row_label, col_number, slot_id, section_label) VALUES (?, ?, ?, ?, ?)",
                            (rack, row, col, slot_id, RACK_SECTIONS[rack]),
                        )

        med_count = conn.execute("SELECT COUNT(*) FROM medicines").fetchone()[0]
        if med_count > 0:
            return

        suppliers = [
            "MedLife Distributors Bengaluru",
            "Apollo Supply Chain Hub",
            "Karnataka Pharma Agencies",
            "Deccan Healthcare Wholesale",
        ]

        seeded_meds = []
        with open(CSV_PATH, mode="r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for idx, row in enumerate(reader, start=1):
                slot_id = f"{row['rack_number']}-{row['row_label']}-{row['col_number']}"
                expiry_offset = int(row["expiry_offset_days"])
                mfg_date = date_offset(min(-120, expiry_offset - 540))
                expiry_date = date_offset(expiry_offset)
                qty = int(row["initial_qty"])
                reorder = int(row["reorder_level"])
                price = float(row["unit_price"])
                batch = f"MF26{row['rack_number'].replace('R', '')}{idx + 10:03d}"
                supplier = suppliers[(idx - 1) % len(suppliers)]
                barcode = compute_ean13(idx)

                cursor = conn.execute(
                    """
                    INSERT INTO medicines (
                        name, brand, generic_name, category, dosage_form, strength,
                        description, manufacturer, unit_price, requires_prescription
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        row["name"],
                        row["brand"],
                        row["generic_name"],
                        row["category"],
                        row["dosage_form"],
                        row["strength"],
                        row["description"],
                        row["manufacturer"],
                        price,
                        int(row["requires_prescription"]),
                    ),
                )
                med_id = cursor.lastrowid

                conn.execute(
                    """
                    INSERT INTO inventory (medicine_id, batch_number, quantity, reorder_level, mfg_date, expiry_date, supplier_name)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (med_id, batch, qty, reorder, mfg_date, expiry_date, supplier),
                )
                conn.execute("UPDATE rack_locations SET medicine_id = ? WHERE slot_id = ?", (med_id, slot_id))
                conn.execute(
                    "INSERT INTO barcode_records (medicine_id, barcode_value, format) VALUES (?, ?, 'EAN13')",
                    (med_id, barcode),
                )
                conn.execute(
                    """
                    INSERT INTO stock_movements (medicine_id, movement_type, quantity_change, previous_qty, new_qty, reference_note, created_at)
                    VALUES (?, 'INITIAL', ?, 0, ?, ?, ?)
                    """,
                    (med_id, qty, qty, f"Opening stock loaded · Batch {batch}", datetime_offset(-18, 9, 15)),
                )

                seeded_meds.append(
                    {"id": med_id, "name": row["name"], "price": price, "slot_id": slot_id, "qty": qty, "expiry_days": expiry_offset}
                )

        # Seed sample sales invoices from non-expired stocked medicines
        eligible = [m for m in seeded_meds if m["expiry_days"] > 30 and m["qty"] > 15]
        customers = [
            ("Raghavendra Kulkarni", "9845012341", "UPI"),
            ("Ananya Deshmukh", "9880234512", "Cash"),
            ("Suresh Gowda", "9900456723", "Card"),
            ("Meera Nair", "9741567834", "UPI"),
            ("Walk-in Customer", None, "Cash"),
        ]
        year = datetime.now(timezone.utc).year
        for i, day_offset in enumerate([-9, -8, -7, -6, -5, -4, -3, -2, -1, 0]):
            cust_name, cust_phone, method = customers[i % len(customers)]
            invoice_no = f"INV-{year}-{1001 + i}"
            sold_at = datetime_offset(day_offset, 10 + (i % 7), (i * 11) % 55)
            chosen = [eligible[(i + k * 3) % len(eligible)] for k in range(2 + (i % 2))]
            subtotal = round(sum(m["price"] * (1 + ((i + k) % 2)) for k, m in enumerate(chosen)), 2)
            discount = round(subtotal * 0.05, 2) if i % 4 == 0 else 0.0
            tax = round((subtotal - discount) * 0.05, 2)
            total = round(subtotal - discount + tax, 2)

            sc = conn.execute(
                """
                INSERT INTO sales (invoice_number, customer_name, customer_phone, payment_method, subtotal, discount_amount, tax_amount, total_amount, sold_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (invoice_no, cust_name, cust_phone, method, subtotal, discount, tax, total, sold_at),
            )
            sale_id = sc.lastrowid
            for k, m in enumerate(chosen):
                qty = 1 + ((i + k) % 2)
                line_total = round(m["price"] * qty, 2)
                conn.execute(
                    """
                    INSERT INTO sale_items (sale_id, medicine_id, medicine_name, slot_id, quantity, unit_price, line_total)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (sale_id, m["id"], m["name"], m["slot_id"], qty, m["price"], line_total),
                )
