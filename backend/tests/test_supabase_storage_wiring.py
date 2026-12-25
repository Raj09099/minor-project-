import io
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.routers import evidence as evidence_router
from app.routers import jobs as jobs_router
from app.services.supabase_client import (
    build_supabase_storage_ref,
    parse_supabase_storage_ref,
)

test_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture(scope="function")
def storage_client_ctx(monkeypatch):
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()

    monkeypatch.setenv("SUPABASE_URL", "https://mock-ref.supabase.co")
    monkeypatch.setenv("SUPABASE_SECRET_KEY", "sb_secret_mock_never_expose")
    monkeypatch.setenv("SUPABASE_EVIDENCE_BUCKET", "evidence")
    monkeypatch.setenv("SUPABASE_JOBS_BUCKET", "job-photos")

    mock_storage = MagicMock()
    mock_storage.upload_bytes.return_value = {"Key": "uploaded"}
    mock_storage.create_signed_url.return_value = (
        "https://mock-ref.supabase.co/storage/v1/object/sign/mock/file?token=signed123"
    )
    mock_storage.delete_object.return_value = None

    monkeypatch.setattr(evidence_router, "get_supabase_storage_client", lambda: mock_storage)
    monkeypatch.setattr(jobs_router, "get_supabase_storage_client", lambda: mock_storage)
    # resolve_storage_url calls get_supabase_storage_client inside supabase_client module
    import app.services.supabase_client as sc_mod

    monkeypatch.setattr(sc_mod, "get_supabase_storage_client", lambda: mock_storage)

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            yield client, mock_storage
    finally:
        app.dependency_overrides.clear()
        db.close()
        Base.metadata.drop_all(bind=test_engine)


def test_storage_ref_roundtrip():
    ref = build_supabase_storage_ref("evidence", "evidence/abc_cert.pdf")
    assert ref == "supabase://evidence/evidence/abc_cert.pdf"
    assert parse_supabase_storage_ref(ref) == ("evidence", "evidence/abc_cert.pdf")
    assert parse_supabase_storage_ref("/uploads/local.pdf") is None
    assert parse_supabase_storage_ref("https://example.com/photo.jpg") is None


def test_evidence_upload_signed_url_and_delete_mocked(storage_client_ctx):
    client, mock_storage = storage_client_ctx

    client.post("/api/auth/register", json={
        "full_name": "Cloud Worker",
        "email": "cloud.worker@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker",
    })
    token = client.post("/api/auth/login", json={
        "email": "cloud.worker@example.com",
        "password": "Password123!",
    }).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    skill_id = client.post("/api/skills", json={
        "skill_name": "Wiring",
        "category": "Electrical Work",
    }, headers=headers).json()["id"]

    upload_res = client.post(
        "/api/evidence",
        data={"skill_id": skill_id, "description": "License PDF"},
        files={"file": ("license.pdf", io.BytesIO(b"%PDF-1.4 fake"), "application/pdf")},
        headers=headers,
    )
    assert upload_res.status_code == 201
    ev = upload_res.json()
    assert ev["file_path"].startswith("supabase://evidence/evidence/")
    assert ev["signed_url"].startswith("https://mock-ref.supabase.co/storage/v1/object/sign/")
    assert "sb_secret_mock_never_expose" not in upload_res.text
    mock_storage.upload_bytes.assert_called_once()
    assert mock_storage.upload_bytes.call_args.args[0] == "evidence"

    detail_res = client.get(f"/api/evidence/{ev['id']}", headers=headers)
    assert detail_res.status_code == 200
    assert detail_res.json()["signed_url"].startswith("https://mock-ref.supabase.co/storage/v1/object/sign/")

    del_res = client.delete(f"/api/evidence/{ev['id']}", headers=headers)
    assert del_res.status_code == 200
    mock_storage.delete_object.assert_called_once()
    assert mock_storage.delete_object.call_args.args[0] == "evidence"


def test_job_photo_upload_supabase_mocked(storage_client_ctx):
    client, mock_storage = storage_client_ctx

    client.post("/api/auth/register", json={
        "full_name": "Cloud Customer",
        "email": "cloud.cust@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "customer",
    })
    client.post("/api/auth/register", json={
        "full_name": "Cloud Worker 2",
        "email": "cloud.w2@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker",
    })
    c_headers = {"Authorization": f"Bearer {client.post('/api/auth/login', json={'email': 'cloud.cust@example.com', 'password': 'Password123!'}).json()['access_token']}"}
    w_headers = {"Authorization": f"Bearer {client.post('/api/auth/login', json={'email': 'cloud.w2@example.com', 'password': 'Password123!'}).json()['access_token']}"}

    worker_id = client.get("/api/workers/me", headers=w_headers).json()["id"]
    job_id = client.post("/api/jobs", headers=c_headers, json={
        "worker_id": worker_id,
        "title": "Install Switch",
        "description": "Install smart light switch.",
    }).json()["id"]

    res = client.post(
        f"/api/jobs/{job_id}/upload-photo",
        headers=w_headers,
        files={"file": ("proof.png", io.BytesIO(b"\x89PNG\r\n\x1a\nfake"), "image/png")},
        data={"caption": "Done"},
    )
    assert res.status_code == 200
    assert res.json()["photos"][0]["photo_url"].startswith("https://mock-ref.supabase.co/storage/v1/object/sign/")
    assert "sb_secret_mock_never_expose" not in res.text
    mock_storage.upload_bytes.assert_called_once()
    assert mock_storage.upload_bytes.call_args.args[0] == "job-photos"
