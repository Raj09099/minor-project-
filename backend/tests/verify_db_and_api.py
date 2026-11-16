import sys
from pathlib import Path

# Add backend directory to path
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from app.database import engine, SessionLocal, DATABASE_URL
from app.models import User, WorkerProfile, Skill, Evidence, VerificationReview, JobOrder, JobPhoto, Experience
from app.auth import hash_password, verify_password, create_access_token, decode_access_token
from app.seed_data import seed_database

def run_checks():
    print(f"[*] Checking Database Configuration: {DATABASE_URL}")
    db = SessionLocal()

    # 1. Ensure seed data
    seed_database()

    # 2. Check Users
    users = db.query(User).all()
    print(f"[OK] Total Users: {len(users)}")
    roles = {u.role for u in users}
    print(f"     Roles present: {roles}")
    assert "worker" in roles, "Worker role missing!"
    assert "verifier" in roles, "Verifier role missing!"
    assert "employer" in roles or "customer" in roles, "Employer/Customer role missing!"

    # 3. Check Authentication & Hash Verification
    demo_user = db.query(User).filter(User.email == "worker@skillproof.demo").first()
    assert demo_user is not None, "Demo worker account missing!"
    pwd_valid = verify_password("password123", demo_user.password_hash)
    print(f"[OK] Password check for {demo_user.email}: {'MATCH' if pwd_valid else 'MISMATCH'}")
    assert pwd_valid, "Demo user password does not match 'password123'!"

    # 4. Check JWT Tokens
    token = create_access_token({"sub": demo_user.email, "role": demo_user.role, "user_id": demo_user.id})
    payload = decode_access_token(token)
    assert payload is not None and payload["sub"] == demo_user.email, "JWT Token verification failed!"
    print(f"[OK] JWT token generation and decoding passed.")

    # 5. Check Worker Profiles & Skills
    profiles = db.query(WorkerProfile).all()
    print(f"[OK] Worker Profiles: {len(profiles)}")
    for p in profiles[:3]:
        name = p.user.full_name if p.user else "Unknown"
        skill_names = [s.skill_name for s in p.skills]
        print(f"     Worker '{name}': {len(skill_names)} skills ({', '.join(skill_names[:3])}), rate: {p.hourly_rate}")

    # 6. Check Evidence & Reviews
    ev_list = db.query(Evidence).all()
    print(f"[OK] Evidence Submissions: {len(ev_list)}")
    for ev in ev_list[:3]:
        reviews = len(ev.reviews)
        print(f"     Evidence #{ev.id}: {ev.file_name} -> status: {ev.status}, reviews: {reviews}")

    # 7. Check Job Orders & Photos
    jobs = db.query(JobOrder).all()
    print(f"[OK] Job Orders: {len(jobs)}")
    for j in jobs[:3]:
        worker_name = j.worker.user.full_name if j.worker and j.worker.user else "Unassigned"
        print(f"     Job #{j.id}: '{j.title}' | Status: {j.status} | Worker: {worker_name} | Photos: {len(j.photos)}")

    db.close()
    print("\n=======================================================")
    print(">>> ALL DATABASE MODELS, SEED DATA & AUTH CHECKS PASSED <<<")
    print("=======================================================")

if __name__ == "__main__":
    run_checks()
