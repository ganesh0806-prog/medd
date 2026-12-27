"""
SQLite Table Schema for MediFind AI.
Contains all 7 structured relational tables:
1. medicines
2. rack_locations
3. inventory
4. barcode_records
5. sales
6. sale_items
7. stock_movements
"""

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS medicines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    brand TEXT NOT NULL,
    generic_name TEXT NOT NULL,
    category TEXT NOT NULL,
    dosage_form TEXT NOT NULL,
    strength TEXT NOT NULL,
    description TEXT NOT NULL,
    manufacturer TEXT NOT NULL,
    unit_price REAL NOT NULL,
    requires_prescription INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS rack_locations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rack_number TEXT NOT NULL,
    row_label TEXT NOT NULL,
    col_number TEXT NOT NULL,
    slot_id TEXT NOT NULL UNIQUE,
    section_label TEXT NOT NULL,
    medicine_id INTEGER UNIQUE,
    FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    medicine_id INTEGER NOT NULL UNIQUE,
    batch_number TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK(quantity >= 0),
    reorder_level INTEGER NOT NULL DEFAULT 20,
    mfg_date TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    supplier_name TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS barcode_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    medicine_id INTEGER NOT NULL UNIQUE,
    barcode_value TEXT NOT NULL UNIQUE,
    format TEXT NOT NULL DEFAULT 'EAN13',
    assigned_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_number TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL DEFAULT 'Walk-in Customer',
    customer_phone TEXT,
    payment_method TEXT NOT NULL DEFAULT 'Cash',
    subtotal REAL NOT NULL,
    discount_amount REAL NOT NULL DEFAULT 0,
    tax_amount REAL NOT NULL DEFAULT 0,
    total_amount REAL NOT NULL,
    sold_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    medicine_id INTEGER NOT NULL,
    medicine_name TEXT NOT NULL,
    slot_id TEXT,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    unit_price REAL NOT NULL,
    line_total REAL NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
    FOREIGN KEY (medicine_id) REFERENCES medicines(id)
);

CREATE TABLE IF NOT EXISTS stock_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    medicine_id INTEGER NOT NULL,
    movement_type TEXT NOT NULL CHECK(movement_type IN ('INITIAL', 'RESTOCK', 'SALE', 'ADJUSTMENT', 'EXPIRED_REMOVAL')),
    quantity_change INTEGER NOT NULL,
    previous_qty INTEGER NOT NULL,
    new_qty INTEGER NOT NULL,
    reference_note TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE
);
"""
