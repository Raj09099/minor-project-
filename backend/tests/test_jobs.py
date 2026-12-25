import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db
from app.auth import hash_password
from app.models import User, WorkerProfile

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
test_engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture(scope="function")
def jobs_client():
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()

    employer = User(
        full_name="Test Customer",
        email="customer.jobs@example.com",
        password_hash=hash_password("password123"),
        role="employer",
        account_status="active",
    )
    worker_user = User(
        full_name="Marcus Vance",
        email="worker.jobs@example.com",
        password_hash=hash_password("password123"),
        role="worker",
        account_status="active",
    )
    verifier = User(
        full_name="Dr. Arthur Campbell",
        email="verifier.jobs@example.com",
        password_hash=hash_password("password123"),
        role="verifier",
        account_status="active",
    )
    db.add_all([employer, worker_user, verifier])
    db.commit()
    db.refresh(worker_user)

    profile = WorkerProfile(
        user_id=worker_user.id,
        headline="Master Electrician",
        location="Pune, India",
        verification_status="verified",
    )
    db.add(profile)
    db.commit()

    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()
        db.close()
        Base.metadata.drop_all(bind=test_engine)


def test_full_job_lifecycle_and_verification(jobs_client):
    client = jobs_client
    # 1. Login as customer
    cust_res = client.post("/api/auth/login", json={
        "email": "customer.jobs@example.com",
        "password": "password123"
    })
    assert cust_res.status_code == 200
    cust_token = cust_res.json()["access_token"]
    cust_headers = {"Authorization": f"Bearer {cust_token}"}

    # 2. Login as worker (Marcus Vance)
    worker_res = client.post("/api/auth/login", json={
        "email": "worker.jobs@example.com",
        "password": "password123"
    })
    assert worker_res.status_code == 200
    worker_token = worker_res.json()["access_token"]
    worker_headers = {"Authorization": f"Bearer {worker_token}"}

    # 3. Check worker's profile
    w_prof_res = client.get("/api/workers/me", headers=worker_headers)
    assert w_prof_res.status_code == 200
    worker_profile = w_prof_res.json()
    worker_id = worker_profile["id"]
    initial_completed_count = worker_profile.get("completed_works_count", 0)

    # 4. Customer gives work to Worker
    job_create_res = client.post("/api/jobs", headers=cust_headers, json={
        "worker_id": worker_id,
        "title": "Install Ceiling Fan and Dimmer Switch",
        "description": "Replace living room standard light fixture with new 52-inch smart ceiling fan and wall dimmer switch.",
        "trade": "Electrical Work",
        "customer_address": "500 West Ave, Austin, TX",
        "customer_phone": "+1 (512) 555-9011",
        "scheduled_date": "Next Monday 11:00 AM"
    })
    assert job_create_res.status_code == 201
    job_data = job_create_res.json()
    job_id = job_data["id"]
    assert job_data["status"] == "assigned"
    assert job_data["worker_name"] == "Marcus Vance"

    # 5. Worker checks their works list
    w_jobs_res = client.get("/api/jobs/worker", headers=worker_headers)
    assert w_jobs_res.status_code == 200
    w_jobs = w_jobs_res.json()
    assert any(j["id"] == job_id for j in w_jobs)

    # 6. Worker submits photos of work done
    photo_res = client.post(f"/api/jobs/{job_id}/photos", headers=worker_headers, json={
        "photo_url": "https://images.unsplash.com/photo-1540518614846-7ede433c4ef0?auto=format&fit=crop&w=600&q=80",
        "caption": "Installed 52-inch fan balanced and operational",
        "notes": "Fan mounted securely to joist fan-rated box, dimmer switch wired and tested."
    })
    assert photo_res.status_code == 200
    updated_job = photo_res.json()
    assert updated_job["status"] == "photos_submitted"
    assert len(updated_job["photos"]) >= 1

    # 7. Customer checks their given works and sees photo submitted
    cust_jobs_res = client.get("/api/jobs/customer", headers=cust_headers)
    assert cust_jobs_res.status_code == 200
    cust_jobs = cust_jobs_res.json()
    found_job = next(j for j in cust_jobs if j["id"] == job_id)
    assert found_job["status"] == "photos_submitted"
    assert len(found_job["photos"]) >= 1

    # 8. Customer marks the work as complete!
    complete_res = client.put(f"/api/jobs/{job_id}/complete", headers=cust_headers, json={
        "completion_notes": "Fan runs silently and dimmer works flawlessly. Wonderful service!"
    })
    assert complete_res.status_code == 200
    completed_job = complete_res.json()
    assert completed_job["status"] == "completed"
    assert completed_job["completed_at"] is not None
    assert "flawlessly" in completed_job["completion_notes"]

    # 9. Verify worker dashboard metrics now reflect the completed work
    w_prof_after = client.get("/api/workers/me", headers=worker_headers).json()
    assert w_prof_after["completed_works_count"] == initial_completed_count + 1

    # 10. Test Worker profile verification submission
    sub_verif_res = client.post("/api/workers/me/submit-verification", headers=worker_headers)
    assert sub_verif_res.status_code == 200
    assert sub_verif_res.json()["verification_status"] == "pending"

    # 11. Verifier checks pending workers and approves
    verif_res = client.post("/api/auth/login", json={
        "email": "verifier.jobs@example.com",
        "password": "password123"
    })
    verif_token = verif_res.json()["access_token"]
    verif_headers = {"Authorization": f"Bearer {verif_token}"}

    pending_workers_res = client.get("/api/verification/pending-workers", headers=verif_headers)
    assert pending_workers_res.status_code == 200
    assert any(p["id"] == worker_id for p in pending_workers_res.json())

    approve_res = client.put(f"/api/verification/workers/{worker_id}/status", headers=verif_headers, json={
        "status": "verified",
        "remarks": "Profile credentials and license verified with state board."
    })
    assert approve_res.status_code == 200
    assert approve_res.json()["verification_status"] == "verified"
