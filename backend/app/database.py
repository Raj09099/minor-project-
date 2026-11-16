import os
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# Base directories
BASE_DIR = Path(__file__).resolve().parent.parent
UPLOADS_DIR = BASE_DIR / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR}/skillproof.db")
# Fix Heroku / Render / Railway postgres:// scheme for SQLAlchemy 2.0+
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

is_sqlite = DATABASE_URL.startswith("sqlite")
connect_args = {"check_same_thread": False} if is_sqlite else {}
engine_kwargs = {"connect_args": connect_args}
if not is_sqlite:
    engine_kwargs["pool_pre_ping"] = True
    engine_kwargs["pool_recycle"] = 300

engine = create_engine(DATABASE_URL, **engine_kwargs)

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
        for col, col_type in [('latitude', 'REAL'), ('longitude', 'REAL'), ('hourly_rate', 'TEXT'), ('availability_status', 'TEXT'), ('verification_status', 'TEXT DEFAULT "verified"')]:
            if col not in cols:
                cur.execute(f"ALTER TABLE worker_profiles ADD COLUMN {col} {col_type}")
        conn.commit()
    conn.close()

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

