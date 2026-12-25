import io
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.database import Base, get_db
from app.auth import hash_password
from app.models import User, WorkerProfile, Skill, Evidence, VerificationReview, SavedProfile
from app.routers import evidence as evidence_router

from sqlalchemy.pool import StaticPool

# Use an in-memory SQLite database with StaticPool for test isolation
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
test_engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

@pytest.fixture(scope="function")
def db_session():
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=test_engine)

@pytest.fixture(scope="function")
def client(db_session, tmp_path, monkeypatch):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_SECRET_KEY", raising=False)
    monkeypatch.setattr(evidence_router, "UPLOADS_DIR", tmp_path)
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


# Helper to create authenticated tokens
def get_auth_token(client, email, password):
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    return res.json().get("access_token")


# 1. User Registration & Login Tests
def test_user_registration_worker(client):
    res = client.post("/api/auth/register", json={
        "full_name": "Test Worker",
        "email": "worker.test@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker"
    })
    assert res.status_code == 201
    data = res.json()
    assert data["success"] is True
    assert data["user"]["role"] == "worker"
    assert data["user"]["account_status"] == "active"


def test_user_registration_verifier_pending_approval(client):
    # Public verifier registration must require admin approval before login
    res = client.post("/api/auth/register", json={
        "full_name": "Applicant Verifier",
        "email": "verifier.test@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "verifier"
    })
    assert res.status_code == 201
    data = res.json()
    assert data["user"]["role"] == "verifier"
    assert data["user"]["account_status"] == "pending_approval"

    login_res = client.post("/api/auth/login", json={
        "email": "verifier.test@example.com",
        "password": "Password123!"
    })
    assert login_res.status_code == 403
    assert "awaiting administrator approval" in login_res.json()["detail"]


def test_login_incorrect_credentials(client):
    # Register user first
    client.post("/api/auth/register", json={
        "full_name": "Test User",
        "email": "login.test@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker"
    })
    # Incorrect password
    res = client.post("/api/auth/login", json={
        "email": "login.test@example.com",
        "password": "WrongPassword!"
    })
    assert res.status_code == 401
    assert "Invalid email or password" in res.json()["detail"]


def test_login_pending_verifier_blocked(client, db_session):
    pending_verifier = User(
        full_name="Pending Verifier",
        email="pending.v@example.com",
        password_hash=hash_password("Password123!"),
        role="verifier",
        account_status="pending_approval",
    )
    db_session.add(pending_verifier)
    db_session.commit()

    res = client.post("/api/auth/login", json={
        "email": "pending.v@example.com",
        "password": "Password123!"
    })
    assert res.status_code == 403
    assert "awaiting administrator approval" in res.json()["detail"]


# 2. Worker Profile & Skill CRUD
def test_worker_profile_and_skills(client, db_session):
    client.post("/api/auth/register", json={
        "full_name": "Bob Builder",
        "email": "bob@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker"
    })
    token = get_auth_token(client, "bob@example.com", "Password123!")
    headers = {"Authorization": f"Bearer {token}"}

    # Get worker profile
    res = client.get("/api/workers/me", headers=headers)
    assert res.status_code == 200
    assert res.json()["full_name"] == "Bob Builder"

    # Update profile
    res = client.put("/api/workers/me", json={
        "headline": "Master Carpenter",
        "bio": "15 years of fine woodworking and framing.",
        "location": "Seattle, WA"
    }, headers=headers)
    assert res.status_code == 200
    assert res.json()["headline"] == "Master Carpenter"

    # Create skill
    res = client.post("/api/skills", json={
        "skill_name": "Cabinet Making",
        "category": "Carpentry",
        "description": "Custom hardwood cabinetry and dovetail joints."
    }, headers=headers)
    assert res.status_code == 201
    skill_id = res.json()["id"]
    assert res.json()["skill_name"] == "Cabinet Making"
    assert res.json()["status"] == "unreviewed"

    # Edit skill
    res = client.put(f"/api/skills/{skill_id}", json={
        "skill_name": "Custom Cabinet Making",
        "category": "Carpentry",
        "description": "Fine finish woodworking."
    }, headers=headers)
    assert res.status_code == 200
    assert res.json()["skill_name"] == "Custom Cabinet Making"

    # Delete skill
    res = client.delete(f"/api/skills/{skill_id}", headers=headers)
    assert res.status_code == 200
    assert res.json()["success"] is True


# 3. Evidence Upload & Validation
def test_evidence_upload_and_validation(client, db_session):
    client.post("/api/auth/register", json={
        "full_name": "Alice Plumber",
        "email": "alice@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker"
    })
    token = get_auth_token(client, "alice@example.com", "Password123!")
    headers = {"Authorization": f"Bearer {token}"}

    # Add skill
    s_res = client.post("/api/skills", json={
        "skill_name": "Pipe Fitting",
        "category": "Plumbing",
        "description": "Copper and PEX plumbing."
    }, headers=headers)
    skill_id = s_res.json()["id"]

    # Upload evidence file
    file_content = b"Official Plumbing Inspector License Certificate #PL-77192"
    file = io.BytesIO(file_content)
    upload_res = client.post(
        "/api/evidence",
        data={"skill_id": skill_id, "description": "Master plumbing signoff."},
        files={"file": ("certificate.pdf", file, "application/pdf")},
        headers=headers
    )
    assert upload_res.status_code == 201
    ev_data = upload_res.json()
    assert ev_data["status"] == "pending"
    assert ev_data["skill_id"] == skill_id

    # Test invalid extension
    bad_file = io.BytesIO(b"executable or bad script")
    bad_upload = client.post(
        "/api/evidence",
        data={"skill_id": skill_id, "description": "test"},
        files={"file": ("bad.exe", bad_file, "application/x-dosexec")},
        headers=headers
    )
    assert bad_upload.status_code == 400
    assert "not allowed" in bad_upload.json()["detail"]


# 4. Unauthorized Access Attempts
def test_unauthorized_access(client, db_session):
    # Register worker
    client.post("/api/auth/register", json={
        "full_name": "Worker Only",
        "email": "worker.only@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker"
    })
    token = get_auth_token(client, "worker.only@example.com", "Password123!")
    headers = {"Authorization": f"Bearer {token}"}

    # Worker attempts to access verifier endpoints
    res = client.get("/api/verification/pending", headers=headers)
    assert res.status_code == 403

    # Worker attempts to access employer endpoints
    res = client.get("/api/employers/saved-profiles", headers=headers)
    assert res.status_code == 403


# 5. Full Verification Workflow
def test_verification_workflow(client, db_session):
    # 1. Create worker
    client.post("/api/auth/register", json={
        "full_name": "Sam Welder",
        "email": "sam@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker"
    })
    w_token = get_auth_token(client, "sam@example.com", "Password123!")
    w_headers = {"Authorization": f"Bearer {w_token}"}

    # Add skill
    s_res = client.post("/api/skills", json={
        "skill_name": "TIG Welding",
        "category": "Welding",
        "description": "Stainless steel welding."
    }, headers=w_headers)
    skill_id = s_res.json()["id"]

    # Upload evidence
    file = io.BytesIO(b"Weld inspection test pass record")
    ev_res = client.post(
        "/api/evidence",
        data={"skill_id": skill_id, "description": "Laboratory bend test report."},
        files={"file": ("bend_test.pdf", file, "application/pdf")},
        headers=w_headers
    )
    evidence_id = ev_res.json()["id"]

    # 2. Setup active verifier in DB
    verifier_user = User(
        full_name="Chief Inspector",
        email="chief.verifier@example.com",
        password_hash=hash_password("Password123!"),
        role="verifier",
        account_status="active"
    )
    db_session.add(verifier_user)
    db_session.commit()

    v_token = get_auth_token(client, "chief.verifier@example.com", "Password123!")
    v_headers = {"Authorization": f"Bearer {v_token}"}

    # Verifier gets pending submissions
    pending = client.get("/api/verification/pending", headers=v_headers).json()
    assert len(pending) >= 1
    assert any(p["id"] == evidence_id for p in pending)

    # Verifier reviews and verifies evidence
    review_res = client.post(
        f"/api/verification/{evidence_id}/review",
        json={"decision": "verified", "remarks": "Certified bend test verified with AWS standards."},
        headers=v_headers
    )
    assert review_res.status_code == 200
    assert review_res.json()["status"] == "verified"

    # Check that worker's skill is now dynamically verified!
    skills_res = client.get("/api/skills", headers=w_headers).json()
    welding_skill = next(s for s in skills_res if s["id"] == skill_id)
    assert welding_skill["status"] == "verified"
    assert welding_skill["verified_evidence_count"] == 1


# 6. Employer Search, Filtering & Shortlist
def test_employer_search_and_shortlist(client, db_session):
    # Setup employer
    client.post("/api/auth/register", json={
        "full_name": "Tech Recruiter",
        "email": "recruiter@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "employer"
    })
    e_token = get_auth_token(client, "recruiter@example.com", "Password123!")
    e_headers = {"Authorization": f"Bearer {e_token}"}

    # Setup worker in Seattle with Carpentry
    client.post("/api/auth/register", json={
        "full_name": "Charlie Carpenter",
        "email": "charlie@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker"
    })
    c_token = get_auth_token(client, "charlie@example.com", "Password123!")
    client.put("/api/workers/me", json={
        "headline": "Custom Framer & Finish Carpenter",
        "location": "Seattle, WA"
    }, headers={"Authorization": f"Bearer {c_token}"})
    client.post("/api/skills", json={
        "skill_name": "Framing",
        "category": "Carpentry"
    }, headers={"Authorization": f"Bearer {c_token}"})

    # Employer searches for "Carpenter"
    search_res = client.get("/api/employers/workers?q=Carpenter", headers=e_headers)
    assert search_res.status_code == 200
    results = search_res.json()
    assert len(results) >= 1
    worker_card = results[0]
    worker_id = worker_card["id"]

    # Shortlist/save worker profile
    save_res = client.post("/api/employers/saved-profiles", json={
        "worker_id": worker_id,
        "notes": "Great candidate for upcoming framing contract."
    }, headers=e_headers)
    assert save_res.status_code == 201

    # Get saved profiles
    saved_list = client.get("/api/employers/saved-profiles", headers=e_headers).json()
    assert len(saved_list) == 1
    assert saved_list[0]["worker_id"] == worker_id

    # Remove from shortlist
    del_res = client.delete(f"/api/employers/saved-profiles/{worker_id}", headers=e_headers)
    assert del_res.status_code == 200

    # Ensure list is empty
    saved_after = client.get("/api/employers/saved-profiles", headers=e_headers).json()
    assert len(saved_after) == 0


# 7. Nearest Trade Worker Search (Plumber, Electrician, Geolocation Proximity)
def test_nearest_trade_worker_search(client, db_session):
    # Register a Plumber in Austin, TX
    client.post("/api/auth/register", json={
        "full_name": "Paul Plumber",
        "email": "paul.plumber@test.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker"
    })
    p_token = get_auth_token(client, "paul.plumber@test.com", "Password123!")
    p_headers = {"Authorization": f"Bearer {p_token}"}
    client.put("/api/workers/me", json={
        "headline": "Licensed Master Plumber & Emergency Leak Specialist",
        "location": "Austin, TX"
    }, headers=p_headers)
    client.post("/api/skills", json={
        "skill_name": "Emergency Leak Repair",
        "category": "Plumbing"
    }, headers=p_headers)

    # Register an Electrician in Austin, TX
    client.post("/api/auth/register", json={
        "full_name": "Edward Electrician",
        "email": "edward.electric@test.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker"
    })
    e_token = get_auth_token(client, "edward.electric@test.com", "Password123!")
    e_headers = {"Authorization": f"Bearer {e_token}"}
    client.put("/api/workers/me", json={
        "headline": "Residential Master Electrician",
        "location": "Austin, TX"
    }, headers=e_headers)
    client.post("/api/skills", json={
        "skill_name": "EV Charger Installation",
        "category": "Electrical Work"
    }, headers=e_headers)

    # 1. Unauthenticated public search for plumber
    plumb_res = client.get("/api/employers/workers?trade=plumber")
    assert plumb_res.status_code == 200
    plumb_data = plumb_res.json()
    assert any("plumb" in w["headline"].lower() for w in plumb_data)

    # 2. Public search for electrician
    elec_res = client.get("/api/employers/workers?trade=electrician")
    assert elec_res.status_code == 200
    elec_data = elec_res.json()
    assert any("electric" in w["headline"].lower() for w in elec_data)

    # 3. Geolocation search with user coordinates
    geo_res = client.get("/api/employers/workers?trade=plumber&lat=30.2672&lng=-97.7431")
    assert geo_res.status_code == 200
    geo_data = geo_res.json()
    assert len(geo_data) >= 1


# 8. Job Photo Upload Hardening & Visibility Enforcement
def test_job_photo_upload_validation(client, db_session, tmp_path, monkeypatch):
    from app.routers import jobs as jobs_router

    monkeypatch.setattr(jobs_router, "JOBS_UPLOAD_DIR", tmp_path / "jobs")

    client.post("/api/auth/register", json={
        "full_name": "Photo Customer",
        "email": "photo.cust@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "customer"
    })
    client.post("/api/auth/register", json={
        "full_name": "Photo Worker",
        "email": "photo.worker@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker"
    })
    c_headers = {"Authorization": f"Bearer {get_auth_token(client, 'photo.cust@example.com', 'Password123!')}"}
    w_headers = {"Authorization": f"Bearer {get_auth_token(client, 'photo.worker@example.com', 'Password123!')}"}

    worker_id = client.get("/api/workers/me", headers=w_headers).json()["id"]
    job_id = client.post("/api/jobs", headers=c_headers, json={
        "worker_id": worker_id,
        "title": "Fix Outlet",
        "description": "Replace damaged wall socket."
    }).json()["id"]

    # Reject disallowed extensions
    bad_ext = client.post(
        f"/api/jobs/{job_id}/upload-photo",
        headers=w_headers,
        files={"file": ("xss.svg", io.BytesIO(b"<svg></svg>"), "image/svg+xml")},
    )
    assert bad_ext.status_code == 400
    assert "not allowed" in bad_ext.json()["detail"]

    # Reject empty file
    empty_file = client.post(
        f"/api/jobs/{job_id}/upload-photo",
        headers=w_headers,
        files={"file": ("empty.png", io.BytesIO(b""), "image/png")},
    )
    assert empty_file.status_code == 400
    assert "empty" in empty_file.json()["detail"].lower()

    # Reject oversized file (> 10 MB)
    oversized_file = client.post(
        f"/api/jobs/{job_id}/upload-photo",
        headers=w_headers,
        files={"file": ("huge.png", io.BytesIO(b"x" * (10 * 1024 * 1024 + 1)), "image/png")},
    )
    assert oversized_file.status_code == 400
    assert "10mb" in oversized_file.json()["detail"].lower()

    # Accept valid image file
    ok_res = client.post(
        f"/api/jobs/{job_id}/upload-photo",
        headers=w_headers,
        files={"file": ("../../good.PNG", io.BytesIO(b"\x89PNG\r\n\x1a\nfake"), "image/png")},
        data={"caption": "Fixed socket"},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["status"] == "photos_submitted"
    assert ok_res.json()["photos"][0]["photo_url"].startswith(f"/uploads/jobs/job_{job_id}_")
    assert ok_res.json()["photos"][0]["photo_url"].endswith(".png")


def test_profile_visibility_enforcement(client, db_session):
    client.post("/api/auth/register", json={
        "full_name": "Vis Employer",
        "email": "vis.emp@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "employer"
    })
    e_headers = {"Authorization": f"Bearer {get_auth_token(client, 'vis.emp@example.com', 'Password123!')}"}

    client.post("/api/auth/register", json={
        "full_name": "Private Worker",
        "email": "vis.priv@example.com",
        "password": "Password123!",
        "confirm_password": "Password123!",
        "role": "worker"
    })
    p_headers = {"Authorization": f"Bearer {get_auth_token(client, 'vis.priv@example.com', 'Password123!')}"}
    client.put("/api/workers/me", json={"profile_visibility": "private", "headline": "Hidden Plumber"}, headers=p_headers)
    priv_id = client.get("/api/workers/me", headers=p_headers).json()["id"]
    priv_skill_id = client.post("/api/skills", json={"skill_name": "Hidden Skill", "category": "Plumbing"}, headers=p_headers).json()["id"]
    priv_ev_id = client.post(
        "/api/evidence",
        data={"skill_id": priv_skill_id, "description": "private cert"},
        files={"file": ("priv.pdf", io.BytesIO(b"%PDF-1.4 test"), "application/pdf")},
        headers=p_headers,
    ).json()["id"]

    # Private profile blocked for unauth and employer across profile, skills, and evidence
    assert client.get(f"/api/workers/{priv_id}").status_code == 403
    assert client.get(f"/api/workers/{priv_id}", headers=e_headers).status_code == 403
    assert client.get(f"/api/workers/{priv_id}", headers=p_headers).status_code == 200
    assert client.get(f"/api/skills?worker_id={priv_id}", headers=e_headers).status_code == 403
    assert client.get(f"/api/evidence/{priv_ev_id}", headers=e_headers).status_code == 403
    assert all(w["id"] != priv_id for w in client.get("/api/employers/workers", headers=e_headers).json())

    # Employers-only profile blocked for unauth, visible to employer, default verification_status is unsubmitted
    client.put("/api/workers/me", json={"profile_visibility": "employers_only"}, headers=p_headers)
    assert client.get(f"/api/workers/{priv_id}").status_code == 403
    assert all(w["id"] != priv_id for w in client.get("/api/employers/workers").json())
    emp_view = client.get(f"/api/workers/{priv_id}", headers=e_headers)
    assert emp_view.status_code == 200
    assert emp_view.json()["verification_status"] == "unsubmitted"
    emp_cards = client.get("/api/employers/workers", headers=e_headers).json()
    matched_card = next(w for w in emp_cards if w["id"] == priv_id)
    assert matched_card["verification_status"] == "unsubmitted"


