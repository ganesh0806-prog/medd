"""
MediFind AI - Main Python Application Entry Point.
Run this file with: python app.py
It initializes the SQLite database inside backend/medifind.db, seeds initial
pharmacy records if empty, trains the TF-IDF model if missing, and starts
the FastAPI server with Uvicorn.
"""

import os
import sys
from pathlib import Path
import uvicorn

ROOT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = ROOT_DIR / "backend"

# Ensure backend modules can be imported cleanly
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import init_db
from seed_data import seed_database
from services.train_model import ensure_model_trained


def main() -> None:
    """Initialize database, AI model, and launch the FastAPI application."""
    print("Starting MediFind AI backend...")
    init_db()
    seed_database()
    ensure_model_trained()

    port = int(os.environ.get("PORT", "8000"))
    print(f"MediFind AI API running at http://localhost:{port}")
    print(f"Interactive Swagger docs: http://localhost:{port}/docs")

    uvicorn.run("backend.main:app", host="0.0.0.0", port=port, reload=True)


if __name__ == "__main__":
    main()
