"""
FastAPI Application Setup for MediFind AI.
Mounts all modular route groups under /api.
"""

import sys
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import DB_PATH, init_db
from seed_data import seed_database
from routes import dashboard, inventory, medicines, sales

app = FastAPI(
    title="MediFind AI API",
    description="Intelligent Medicine Locator and Medical Store Management System for a Single Pharmacy",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()
    seed_database()


@app.get("/api/health")
def health_check():
    return {"status": "ok", "database": DB_PATH.name}


app.include_router(dashboard.router, prefix="/api/dashboard", tags=["Dashboard"])
app.include_router(medicines.router, prefix="/api", tags=["Medicines & Racks"])
app.include_router(inventory.router, prefix="/api/inventory", tags=["Inventory & Expiry"])
app.include_router(sales.router, prefix="/api/sales", tags=["Sales & Billing"])
