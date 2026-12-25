import os
from pathlib import Path
from typing import Any, Dict
from urllib.parse import parse_qs, urlparse
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Base directories
BASE_DIR = Path(__file__).resolve().parent.parent
UPLOADS_DIR = BASE_DIR / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

# Load backend/.env if present without overriding explicit process env vars (e.g. pytest, prod)
load_dotenv(BASE_DIR / ".env", override=False)


def normalize_database_url(raw_url: str) -> str:
    """Normalize DATABASE_URL for SQLAlchemy 2.x using psycopg2 (converts postgres:// and plain postgresql://)."""
    url = (raw_url or "").strip()
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg2://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg2://", 1)
    return url


def is_sqlite_url(database_url: str) -> bool:
    return (database_url or "").startswith("sqlite")


def build_engine_kwargs(database_url: str) -> Dict[str, Any]:
    """
    Build SQLAlchemy engine kwargs tuned for SQLite (local dev/tests) or
    PostgreSQL / Supabase (pooled SSL connections).
    """
    if is_sqlite_url(database_url):
        return {"connect_args": {"check_same_thread": False}}

    connect_args: Dict[str, Any] = {}
    parsed = urlparse(database_url)
    query_params = parse_qs(parsed.query)
    host = (parsed.hostname or "").lower()

    # Enforce SSL for remote Postgres hosts (e.g., Supabase) unless sslmode is already set in URI.
    env_sslmode = os.getenv("DB_SSLMODE", "").strip()
    if "sslmode" not in query_params:
        if env_sslmode:
            connect_args["sslmode"] = env_sslmode
        elif host and host not in ("localhost", "127.0.0.1", "::1"):
            connect_args["sslmode"] = "require"

    return {
        "connect_args": connect_args,
        "pool_pre_ping": True,
        "pool_recycle": int(os.getenv("DB_POOL_RECYCLE", "300")),
        "pool_size": int(os.getenv("DB_POOL_SIZE", "5")),
        "max_overflow": int(os.getenv("DB_MAX_OVERFLOW", "10")),
        "pool_timeout": int(os.getenv("DB_POOL_TIMEOUT", "30")),
    }


DATABASE_URL = normalize_database_url(
    os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR}/skillproof.db")
)

is_sqlite = is_sqlite_url(DATABASE_URL)
engine = create_engine(DATABASE_URL, **build_engine_kwargs(DATABASE_URL))

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def ensure_sqlite_columns():
    if not is_sqlite:
        return
    import sqlite3
    sqlite_prefix = "sqlite:///"
    if DATABASE_URL.startswith(sqlite_prefix):
        raw_path = DATABASE_URL[len(sqlite_prefix):]
        db_path = Path(raw_path)
    else:
        db_path = BASE_DIR / "skillproof.db"

    if not db_path.exists():
        return
    conn = sqlite3.connect(str(db_path))
    cur = conn.cursor()
    cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='worker_profiles'")
    if cur.fetchone():
        cur.execute("PRAGMA table_info(worker_profiles)")
        cols = [r[1] for r in cur.fetchall()]
        for col, col_type in [('latitude', 'REAL'), ('longitude', 'REAL'), ('hourly_rate', 'TEXT'), ('availability_status', 'TEXT'), ('verification_status', 'TEXT DEFAULT "unsubmitted"')]:
            if col not in cols:
                cur.execute(f"ALTER TABLE worker_profiles ADD COLUMN {col} {col_type}")
        conn.commit()
    conn.close()

if is_sqlite:
    try:
        ensure_sqlite_columns()
    except Exception as e:
        print(f"Warning: SQLite column migration check: {e}")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

