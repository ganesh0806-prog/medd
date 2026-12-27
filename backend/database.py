"""
SQLite Database Configuration for MediFind AI.
Stores the database file strictly inside backend/medifind.db.
"""

import sqlite3
from pathlib import Path
from contextlib import contextmanager

BACKEND_DIR = Path(__file__).resolve().parent
DB_PATH = BACKEND_DIR / "medifind.db"


def get_connection() -> sqlite3.Connection:
    """Create a SQLite connection with dictionary-like row access and foreign keys."""
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def db_session():
    """Context manager yielding a connection with automatic commit/rollback."""
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create all 7 required pharmacy tables if they do not already exist."""
    from models import SCHEMA_SQL

    with db_session() as conn:
        conn.executescript(SCHEMA_SQL)
