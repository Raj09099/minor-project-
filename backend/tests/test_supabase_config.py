import pytest

from app import database
from app.services.supabase_client import (
    SupabaseNotConfiguredError,
    SupabaseStorageClient,
    get_supabase_config,
    get_supabase_storage_client,
    require_supabase_config,
)


def test_normalize_database_url():
    assert database.normalize_database_url("postgres://user:pass@db.host:5432/postgres") == (
        "postgresql+psycopg2://user:pass@db.host:5432/postgres"
    )
    assert database.normalize_database_url("postgresql://user:pass@db.host:5432/postgres") == (
        "postgresql+psycopg2://user:pass@db.host:5432/postgres"
    )
    assert database.normalize_database_url("postgresql+psycopg2://user:pass@db.host:5432/postgres") == (
        "postgresql+psycopg2://user:pass@db.host:5432/postgres"
    )
    assert database.normalize_database_url("sqlite:///./skillproof.db") == "sqlite:///./skillproof.db"


def test_build_engine_kwargs_sqlite():
    kwargs = database.build_engine_kwargs("sqlite:///./skillproof.db")
    assert kwargs == {"connect_args": {"check_same_thread": False}}
    assert "pool_size" not in kwargs


def test_build_engine_kwargs_supabase_postgres_default_ssl():
    url = "postgresql://postgres.ref:pw@aws-0-ap-south-1.pooler.supabase.com:5432/postgres"
    kwargs = database.build_engine_kwargs(url)
    assert kwargs["pool_pre_ping"] is True
    assert kwargs["pool_size"] == 5
    assert kwargs["max_overflow"] == 10
    assert kwargs["pool_timeout"] == 30
    assert kwargs["pool_recycle"] == 300
    assert kwargs["connect_args"] == {"sslmode": "require"}
    assert "check_same_thread" not in kwargs["connect_args"]


def test_build_engine_kwargs_postgres_respects_existing_sslmode():
    url = "postgresql://postgres.ref:pw@aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=verify-full"
    kwargs = database.build_engine_kwargs(url)
    assert kwargs["connect_args"] == {}
    assert kwargs["pool_pre_ping"] is True


def test_ensure_sqlite_columns_skips_for_postgres(monkeypatch):
    monkeypatch.setattr(database, "is_sqlite", False)
    # Should return immediately without touching sqlite3
    assert database.ensure_sqlite_columns() is None


def test_supabase_client_guards_missing_secrets(monkeypatch):
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_SECRET_KEY", raising=False)

    cfg = get_supabase_config()
    assert cfg.is_configured is False
    assert cfg.evidence_bucket == "evidence"
    assert cfg.jobs_bucket == "job-photos"

    with pytest.raises(SupabaseNotConfiguredError, match="SUPABASE_URL"):
        require_supabase_config()

    with pytest.raises(SupabaseNotConfiguredError, match="SUPABASE_SECRET_KEY"):
        get_supabase_storage_client()

    stub = SupabaseStorageClient()
    with pytest.raises(SupabaseNotConfiguredError):
        stub.get_public_url("evidence", "sample.pdf")


def test_supabase_public_url_when_configured(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://example-ref.supabase.co/")
    monkeypatch.setenv("SUPABASE_SECRET_KEY", "sb_secret_test_placeholder")

    client = get_supabase_storage_client()
    assert client.get_public_url("evidence", "worker_1/cert.pdf") == (
        "https://example-ref.supabase.co/storage/v1/object/public/evidence/worker_1/cert.pdf"
    )
