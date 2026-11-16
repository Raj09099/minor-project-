import os
import uuid
from datetime import datetime, timedelta
from sqlalchemy.orm import Session

from .database import engine, Base, SessionLocal, UPLOADS_DIR
from .models import User, WorkerProfile, Skill, Evidence, VerificationReview, Experience, SavedProfile, JobOrder, JobPhoto
from .auth import hash_password

def create_sample_file(filename: str, content: str) -> str:
    path = UPLOADS_DIR / filename
    if not path.exists():
        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
    return f"/uploads/{filename}"

def seed_sample_jobs(db: Session):
    # Ensure verification_status is verified for existing workers
    for wp in db.query(WorkerProfile).all():
        if not wp.verification_status:
            wp.verification_status = "verified"
    db.commit()

    if db.query(JobOrder).first():
        return

    employer = db.query(User).filter(User.role.in_(["employer", "customer"])).first()
    if not employer:
        return

    david = db.query(WorkerProfile).join(User).filter(User.full_name.ilike("%David Miller%")).first()
    marcus = db.query(WorkerProfile).join(User).filter(User.full_name.ilike("%Marcus Vance%")).first()
    thomas = db.query(WorkerProfile).join(User).filter(User.full_name.ilike("%Thomas Cole%")).first()

    if david:
        job1 = JobOrder(
            customer_id=employer.id,
            worker_id=david.id,
            title="Fix Leaking Kitchen Main Pipe & P-Trap Assembly",
            description="Persistent leak beneath double basin kitchen sink. Required PVC slip-joint replacement and dynamic flow test under full pressure.",
            trade="Plumbing",
            customer_address="1420 Congress Ave, Austin, TX",
            customer_phone="+1 (512) 555-8821",
            scheduled_date="Yesterday at 10:00 AM",
            status="completed",
            worker_notes="Installed heavy-duty PVC P-trap, replaced rubber washer, and tested under 45 PSI dynamic water pressure with zero leaks.",
            completion_notes="Superb job! Leak is completely resolved and under-sink cabinet was left clean and dry.",
            completed_at=datetime.utcnow() - timedelta(hours=4),
            created_at=datetime.utcnow() - timedelta(days=2),
        )
        db.add(job1)
        db.commit()
        db.refresh(job1)

        p1 = JobPhoto(
            job_id=job1.id,
            photo_url="https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=600&q=80",
            caption="Completed PVC P-Trap and Drainage Pipe Assembly",
            uploaded_at=datetime.utcnow() - timedelta(hours=5),
        )
        p2 = JobPhoto(
            job_id=job1.id,
            photo_url="https://images.unsplash.com/photo-1542013936693-884638332954?auto=format&fit=crop&w=600&q=80",
            caption="Flow Testing Under Sink With Water Running",
            uploaded_at=datetime.utcnow() - timedelta(hours=5),
        )
        db.add_all([p1, p2])
        db.commit()

    if marcus:
        job2 = JobOrder(
            customer_id=employer.id,
            worker_id=marcus.id,
            title="Install Dedicated 240V Outlet for Garage EV Charger",
            description="Run 50-amp branch circuit from main breaker panel to detached garage for Level 2 EV charging station.",
            trade="Electrical Work",
            customer_address="2804 Barton Springs Rd, Austin, TX",
            customer_phone="+1 (512) 555-8821",
            scheduled_date="Today at 9:00 AM",
            status="photos_submitted",
            worker_notes="Ran 6/3 Romex through conduit, installed NEMA 14-50 receptacle, and labeled dedicated 50A breaker on panel. Ready for inspection and sign-off.",
            created_at=datetime.utcnow() - timedelta(days=1),
        )
        db.add(job2)
        db.commit()
        db.refresh(job2)

        p3 = JobPhoto(
            job_id=job2.id,
            photo_url="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=600&q=80",
            caption="Mounted NEMA 14-50 Receptacle and Metal Conduit",
            uploaded_at=datetime.utcnow() - timedelta(hours=2),
        )
        db.add(p3)
        db.commit()

    if thomas:
        job3 = JobOrder(
            customer_id=employer.id,
            worker_id=thomas.id,
            title="Custom Built-in Floating Bookshelves in Office",
            description="Measure, cut, and mount 3 floating oak bookshelves with concealed structural steel brackets.",
            trade="Carpentry & Joinery",
            customer_address="410 E 6th St, Austin, TX",
            customer_phone="+1 (512) 555-8821",
            scheduled_date="Tomorrow at 2:00 PM",
            status="assigned",
            created_at=datetime.utcnow() - timedelta(hours=6),
        )
        db.add(job3)
        db.commit()

    print("Sample jobs seeded successfully.")

def seed_database():
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()

    # Check if already seeded
    if db.query(User).filter(User.email == "worker@skillproof.demo").first():
        print("Database already contains seed data. Checking job orders...")
        seed_sample_jobs(db)
        db.close()
        return

    print("Seeding database with realistic demo accounts and profiles...")

    # Sample demo files
    f1 = create_sample_file(
        "sample_commercial_wiring_cert.txt",
        "SKILLPROOF EVIDENCE RECORD #EV-1001\nWorker: Marcus Vance\nSkill: Commercial Wiring\nIssued by: State Electrical Licensing Board\nLicense ID: ELEC-99201-TX\nVerified inspection report for 480V 3-phase switchboard installation at Riverfront Tower."
    )
    f2 = create_sample_file(
        "sample_troubleshooting_report.txt",
        "SKILLPROOF EVIDENCE RECORD #EV-1002\nWorker: Marcus Vance\nSkill: Electrical Troubleshooting\nCase: Industrial motor ground fault diagnostics & restoration.\nThermal imaging scan and oscilloscope readings verified with zero safety citations."
    )
    f3 = create_sample_file(
        "sample_solar_pv_submission.txt",
        "SKILLPROOF EVIDENCE RECORD #EV-1003 (PENDING REVIEW)\nWorker: Marcus Vance\nSkill: Solar PV Installation\nDescription: 12kW Grid-tied residential solar array string inverter wiring diagram and permit inspection sign-off."
    )
    f4 = create_sample_file(
        "sample_tig_welding_macro_etch.txt",
        "SKILLPROOF EVIDENCE RECORD #EV-1004\nWorker: Elena Rodriguez\nSkill: TIG Welding\nAWS D1.1 Bend test and macro-etch weld cross-section inspection report. Penetration: 100% full root fusion."
    )
    f5 = create_sample_file(
        "sample_structural_steel_cert.txt",
        "SKILLPROOF EVIDENCE RECORD #EV-1005\nWorker: Elena Rodriguez\nSkill: Structural Steel Fabrication\nCertified column-to-beam moment connection welds for high-rise commercial frame."
    )
    f6 = create_sample_file(
        "sample_react_app_architecture.txt",
        "SKILLPROOF EVIDENCE RECORD #EV-1006\nWorker: Devon Reed\nSkill: React & Frontend Architecture\nProduction dashboard repository with 98% test coverage, custom state hooks, and Lighthouse performance rating 99."
    )

    # 1. Verifier User
    verifier = User(
        full_name="Dr. Arthur Campbell",
        email="verifier@skillproof.demo",
        password_hash=hash_password("password123"),
        role="verifier",
        account_status="active",
        created_at=datetime.utcnow() - timedelta(days=60),
    )
    db.add(verifier)
    db.commit()
    db.refresh(verifier)

    # 2. Employer User
    employer = User(
        full_name="Apex Talent & Industrial",
        email="employer@skillproof.demo",
        password_hash=hash_password("password123"),
        role="employer",
        account_status="active",
        created_at=datetime.utcnow() - timedelta(days=45),
    )
    db.add(employer)
    db.commit()
    db.refresh(employer)

    # 3. Worker User 1 - Marcus Vance (Demo Worker)
    worker1_user = User(
        full_name="Marcus Vance",
        email="worker@skillproof.demo",
        password_hash=hash_password("password123"),
        role="worker",
        account_status="active",
        created_at=datetime.utcnow() - timedelta(days=30),
    )
    db.add(worker1_user)
    db.commit()
    db.refresh(worker1_user)

    w1_profile = WorkerProfile(
        user_id=worker1_user.id,
        headline="Licensed Master Electrician | Commercial & Industrial Systems",
        bio="Over 8 years of field experience in 480V 3-phase power distribution, conduit bending, MCC panels, and emergency generator transfers. Dedicated to stringent safety codes, OSHA 30 compliant.",
        location="Austin, TX",
        contact_email="marcus.vance@workerdemo.com",
        contact_phone="+1 (512) 555-0144",
        education="A.A.S. in Electrical Technology — Austin Community College (2018)",
        profile_visibility="public",
        profile_photo="https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&auto=format&fit=crop&q=80",
        created_at=datetime.utcnow() - timedelta(days=30),
    )
    db.add(w1_profile)
    db.commit()
    db.refresh(w1_profile)

    # Worker 1 Skills
    s1 = Skill(worker_id=w1_profile.id, skill_name="Commercial Wiring", category="Electrical Work", description="Three-phase 480V/208V power distribution, transformer hookups, breaker sizing.")
    s2 = Skill(worker_id=w1_profile.id, skill_name="Electrical Troubleshooting", category="Electrical Work", description="Root-cause diagnostic using digital multimeters, insulation resistance meggers, and thermal imagery.")
    s3 = Skill(worker_id=w1_profile.id, skill_name="Solar PV Installation", category="Electrical Work", description="Grid-tied string inverter arrays, rapid shutdown compliance, and roof junction wiring.")
    s4 = Skill(worker_id=w1_profile.id, skill_name="Blueprint Reading", category="Other Skills", description="Interpreting complex architectural blueprints, single-line diagrams, and conduit schedule run sheets.")
    db.add_all([s1, s2, s3, s4])
    db.commit()
    db.refresh(s1); db.refresh(s2); db.refresh(s3); db.refresh(s4)

    # Worker 1 Evidence
    ev1 = Evidence(
        worker_id=w1_profile.id,
        skill_id=s1.id,
        file_path=f1,
        file_name="Commercial_Wiring_License_Signoff.txt",
        file_type="text/plain",
        file_size=340,
        description="Official State Inspector sign-off and single-line diagram for 800A main service switchboard replacement at Riverfront Tower.",
        status="verified",
        submitted_at=datetime.utcnow() - timedelta(days=20),
    )
    ev2 = Evidence(
        worker_id=w1_profile.id,
        skill_id=s2.id,
        file_path=f2,
        file_name="Industrial_Troubleshooting_Report.txt",
        file_type="text/plain",
        file_size=295,
        description="Diagnostic report resolving intermittent phase-loss fault on 150HP conveyor induction drive.",
        status="verified",
        submitted_at=datetime.utcnow() - timedelta(days=15),
    )
    ev3 = Evidence(
        worker_id=w1_profile.id,
        skill_id=s3.id,
        file_path=f3,
        file_name="Residential_Solar_Array_Permit.txt",
        file_type="text/plain",
        file_size=280,
        description="Completed 12kW residential solar array installation with rapid shutdown compliance test report.",
        status="pending",
        submitted_at=datetime.utcnow() - timedelta(days=2),
    )
    db.add_all([ev1, ev2, ev3])
    db.commit()
    db.refresh(ev1); db.refresh(ev2); db.refresh(ev3)

    # Verification Reviews for Marcus
    rev1 = VerificationReview(
        evidence_id=ev1.id,
        verifier_id=verifier.id,
        decision="verified",
        remarks="Verified against Texas licensing board registry #ELEC-99201. Inspector sign-off is authentic and work meets all safety requirements.",
        reviewed_at=datetime.utcnow() - timedelta(days=18),
    )
    rev2 = VerificationReview(
        evidence_id=ev2.id,
        verifier_id=verifier.id,
        decision="verified",
        remarks="Excellent documentation of megger testing and oscilloscope waveforms. Diagnostic approach is verified accurate.",
        reviewed_at=datetime.utcnow() - timedelta(days=13),
    )
    db.add_all([rev1, rev2])

    # Experiences for Marcus
    exp1 = Experience(
        worker_id=w1_profile.id,
        job_title="Lead Commercial Electrician",
        organization="Capital City Electrical Services",
        start_date="2021-03",
        end_date=None,
        is_current=True,
        description="Directing electrical installation teams on 50k+ sq.ft commercial projects. Responsible for quality assurance, NEC compliance, and apprentice safety training."
    )
    exp2 = Experience(
        worker_id=w1_profile.id,
        job_title="Journeyman Electrician",
        organization="Vance & Sons Contracting",
        start_date="2018-06",
        end_date="2021-02",
        is_current=False,
        description="Installed high-voltage switchgear, lighting control circuits, and backup UPS battery banks."
    )
    db.add_all([exp1, exp2])
    db.commit()

    # 4. Worker 2 - Elena Rodriguez (Welder)
    w2_user = User(
        full_name="Elena Rodriguez",
        email="elena.welder@skillproof.demo",
        password_hash=hash_password("password123"),
        role="worker",
        account_status="active",
        created_at=datetime.utcnow() - timedelta(days=25),
    )
    db.add(w2_user)
    db.commit()
    db.refresh(w2_user)

    w2_profile = WorkerProfile(
        user_id=w2_user.id,
        headline="Certified AWS Structural & Pipe Welder (TIG / MIG / Stick)",
        bio="AWS D1.1 certified welder with 6 years experience in precision pressure vessels, structural high-rise framing, and custom aerospace aluminum fabrication.",
        location="Houston, TX",
        contact_email="elena.rodriguez@welderskill.com",
        contact_phone="+1 (713) 555-0819",
        education="Diploma in Precision Metal Fabrication — Texas Institute of Welding (2019)",
        profile_visibility="public",
        profile_photo="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80",
        created_at=datetime.utcnow() - timedelta(days=25),
    )
    db.add(w2_profile)
    db.commit()
    db.refresh(w2_profile)

    w2_s1 = Skill(worker_id=w2_profile.id, skill_name="TIG Welding", category="Welding", description="GTAW on 6061 aluminum and 316 stainless steel with purge chambers.")
    w2_s2 = Skill(worker_id=w2_profile.id, skill_name="Structural Steel Fabrication", category="Welding", description="AWS D1.1 structural column moment welds and flux-core arc welding.")
    w2_s3 = Skill(worker_id=w2_profile.id, skill_name="Pipe Welding 6G", category="Welding", description="6G open-root pipe welding on schedule 80 carbon steel.")
    db.add_all([w2_s1, w2_s2, w2_s3])
    db.commit()
    db.refresh(w2_s1); db.refresh(w2_s2); db.refresh(w2_s3)

    ev_w2_1 = Evidence(
        worker_id=w2_profile.id,
        skill_id=w2_s1.id,
        file_path=f4,
        file_name="TIG_Weld_Bend_Test_Report.txt",
        file_type="text/plain",
        file_size=310,
        description="AWS accredited laboratory bend test certificate showing zero surface cracks on 3/8 inch plate.",
        status="verified",
        submitted_at=datetime.utcnow() - timedelta(days=12),
    )
    ev_w2_2 = Evidence(
        worker_id=w2_profile.id,
        skill_id=w2_s2.id,
        file_path=f5,
        file_name="Structural_Moment_Joint_Inspection.txt",
        file_type="text/plain",
        file_size=290,
        description="Ultrasonic non-destructive testing (NDT) sign-off on 40 beam moment connections.",
        status="verified",
        submitted_at=datetime.utcnow() - timedelta(days=10),
    )
    ev_w2_3 = Evidence(
        worker_id=w2_profile.id,
        skill_id=w2_s3.id,
        file_path=f4,
        file_name="6G_Pipe_Weld_Sample.txt",
        file_type="text/plain",
        file_size=250,
        description="Radiographic X-ray inspection of 6G carbon steel butt weld.",
        status="pending",
        submitted_at=datetime.utcnow() - timedelta(days=1),
    )
    db.add_all([ev_w2_1, ev_w2_2, ev_w2_3])
    db.commit()
    db.refresh(ev_w2_1); db.refresh(ev_w2_2)

    rev_w2_1 = VerificationReview(
        evidence_id=ev_w2_1.id,
        verifier_id=verifier.id,
        decision="verified",
        remarks="Test lab certification verified against accredited AWS testing facility. Bend test results exceed standard thresholds.",
        reviewed_at=datetime.utcnow() - timedelta(days=11),
    )
    db.add(rev_w2_1)

    exp_w2 = Experience(
        worker_id=w2_profile.id,
        job_title="Senior Structural Welder",
        organization="Gulf Coast Steel Fabricators",
        start_date="2020-01",
        end_date=None,
        is_current=True,
        description="Fabricating structural components for industrial petrochemical facilities and high-rise structures."
    )
    db.add(exp_w2)
    db.commit()

    # 5. Worker 3 - Devon Reed (Software Engineer)
    w3_user = User(
        full_name="Devon Reed",
        email="devon.dev@skillproof.demo",
        password_hash=hash_password("password123"),
        role="worker",
        account_status="active",
        created_at=datetime.utcnow() - timedelta(days=20),
    )
    db.add(w3_user)
    db.commit()
    db.refresh(w3_user)

    w3_profile = WorkerProfile(
        user_id=w3_user.id,
        headline="Full-Stack Web Engineer | React, Node.js & Python APIs",
        bio="4 years building reliable enterprise web applications with responsive user interfaces, RESTful microservices, and automated testing suites.",
        location="Denver, CO",
        contact_email="devon.reed@codetalent.dev",
        education="B.S. in Computer Science — Colorado State University (2020)",
        profile_visibility="public",
        profile_photo="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80",
        created_at=datetime.utcnow() - timedelta(days=20),
    )
    db.add(w3_profile)
    db.commit()
    db.refresh(w3_profile)

    w3_s1 = Skill(worker_id=w3_profile.id, skill_name="React & Web Architecture", category="Computer Skills", description="Modular component libraries, state management, accessibility, performance optimization.")
    w3_s2 = Skill(worker_id=w3_profile.id, skill_name="FastAPI & REST APIs", category="Computer Skills", description="High-throughput asynchronous APIs with OpenAPI documentation and SQLAlchemy ORM.")
    db.add_all([w3_s1, w3_s2])
    db.commit()
    db.refresh(w3_s1); db.refresh(w3_s2)

    ev_w3_1 = Evidence(
        worker_id=w3_profile.id,
        skill_id=w3_s1.id,
        file_path=f6,
        file_name="React_Component_Library_Docs.txt",
        file_type="text/plain",
        file_size=420,
        description="Production component library deployed to npm with 98% unit test coverage and automated Storybook documentation.",
        status="verified",
        submitted_at=datetime.utcnow() - timedelta(days=7),
    )
    db.add(ev_w3_1)
    db.commit()
    db.refresh(ev_w3_1)

    rev_w3_1 = VerificationReview(
        evidence_id=ev_w3_1.id,
        verifier_id=verifier.id,
        decision="verified",
        remarks="Code review performed. Clean state segregation, verified test suite, and compliant accessibility patterns.",
        reviewed_at=datetime.utcnow() - timedelta(days=6),
    )
    db.add(rev_w3_1)

    exp_w3 = Experience(
        worker_id=w3_profile.id,
        job_title="Software Engineer",
        organization="Rocky Mountain Digital Works",
        start_date="2021-06",
        end_date=None,
        is_current=True,
        description="Designed and maintained customer-facing portals and RESTful backend integrations."
    )
    db.add(exp_w3)
    db.commit()

    # 6. Worker 4 - Sarah Jenkins (Automotive Specialist)
    w4_user = User(
        full_name="Sarah Jenkins",
        email="sarah.mechanic@skillproof.demo",
        password_hash=hash_password("password123"),
        role="worker",
        account_status="active",
        created_at=datetime.utcnow() - timedelta(days=15),
    )
    db.add(w4_user)
    db.commit()
    db.refresh(w4_user)

    w4_profile = WorkerProfile(
        user_id=w4_user.id,
        headline="Master ASE Automotive Diagnostic Technician",
        bio="10+ years specializing in computerized CAN-bus engine diagnostics, electronic braking systems (ABS/ESC), and hybrid vehicle powertrain maintenance.",
        location="Chicago, IL",
        contact_email="sarah.jenkins@autodiag.demo",
        education="ASE Master Automobile Technician (A1-A8) Certified",
        profile_visibility="public",
        profile_photo="https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&auto=format&fit=crop&q=80",
        created_at=datetime.utcnow() - timedelta(days=15),
    )
    db.add(w4_profile)
    db.commit()
    db.refresh(w4_profile)

    w4_s1 = Skill(worker_id=w4_profile.id, skill_name="Engine Diagnostics", category="Mechanical Repair", description="OBD-II live telemetry diagnosis, waveform analysis, timing belt calibration.")
    w4_s2 = Skill(worker_id=w4_profile.id, skill_name="Brake System Overhaul", category="Mechanical Repair", description="Hydraulic brake line rebuilding, caliper resurfacing, electronic parking brake programming.")
    db.add_all([w4_s1, w4_s2])
    db.commit()
    db.refresh(w4_s1); db.refresh(w4_s2)

    ev_w4_1 = Evidence(
        worker_id=w4_profile.id,
        skill_id=w4_s1.id,
        file_path=f2,
        file_name="ASE_Master_Technician_Credential.txt",
        file_type="text/plain",
        file_size=290,
        description="Certified credential verification ID #ASE-88192-IL for advanced engine diagnostics.",
        status="verified",
        submitted_at=datetime.utcnow() - timedelta(days=5),
    )
    db.add(ev_w4_1)
    db.commit()
    db.refresh(ev_w4_1)

    rev_w4_1 = VerificationReview(
        evidence_id=ev_w4_1.id,
        verifier_id=verifier.id,
        decision="verified",
        remarks="Credential verified via National Institute for Automotive Service Excellence registry.",
        reviewed_at=datetime.utcnow() - timedelta(days=4),
    )
    db.add(rev_w4_1)

    exp_w4 = Experience(
        worker_id=w4_profile.id,
        job_title="Lead Diagnostic Mechanic",
        organization="Midwest Fleet & Auto Services",
        start_date="2016-04",
        end_date=None,
        is_current=True,
        description="Supervising diagnostic bay for 120-vehicle municipal delivery fleet."
    )
    db.add(exp_w4)
    db.commit()

    # Pre-save Marcus Vance to Employer's Shortlist
    saved = SavedProfile(
        employer_id=employer.id,
        worker_id=w1_profile.id,
        notes="Strong candidate for our upcoming downtown substation project. Verified commercial wiring license on file.",
        created_at=datetime.utcnow() - timedelta(days=5),
    )
    db.add(saved)
    db.commit()

    print("Database seeding completed successfully.")
    seed_trade_workers(db)
    db.close()


def seed_trade_workers(db: Session = None):
    close_when_done = False
    if db is None:
        db = SessionLocal()
        close_when_done = True

    verifier = db.query(User).filter(User.role == "verifier").first()
    if not verifier:
        print("No verifier found to seed trade workers.")
        if close_when_done:
            db.close()
        return

    # Update existing profiles with lat/lng and hourly rates
    mv = db.query(User).filter(User.email == "worker@skillproof.demo").first()
    if mv and mv.worker_profile:
        mv.worker_profile.latitude = 30.2672
        mv.worker_profile.longitude = -97.7431
        mv.worker_profile.hourly_rate = "₹650 - ₹900 / hr"
        mv.worker_profile.availability_status = "available_now"
        db.commit()

    el = db.query(User).filter(User.email == "elena.welder@skillproof.demo").first()
    if el and el.worker_profile:
        el.worker_profile.latitude = 29.7604
        el.worker_profile.longitude = -95.3698
        el.worker_profile.hourly_rate = "₹600 - ₹850 / hr"
        el.worker_profile.availability_status = "available_now"
        db.commit()

    dr = db.query(User).filter(User.email == "devon.dev@skillproof.demo").first()
    if dr and dr.worker_profile:
        dr.worker_profile.latitude = 39.7392
        dr.worker_profile.longitude = -104.9903
        dr.worker_profile.hourly_rate = "₹800 - ₹1,200 / hr"
        dr.worker_profile.availability_status = "available_now"
        db.commit()

    sj = db.query(User).filter(User.email == "sarah.mechanic@skillproof.demo").first()
    if sj and sj.worker_profile:
        sj.worker_profile.latitude = 41.8781
        sj.worker_profile.longitude = -87.6298
        sj.worker_profile.hourly_rate = "₹550 - ₹750 / hr"
        sj.worker_profile.availability_status = "available_now"
        db.commit()

    # 1. Master Plumber: David Miller
    if not db.query(User).filter(User.email == "david.plumber@skillproof.demo").first():
        f_plumb1 = create_sample_file(
            "sample_master_plumber_license.txt",
            "SKILLPROOF EVIDENCE RECORD #EV-2001\nWorker: David Miller\nSkill: Emergency Leak Detection & Pipefitting\nCredential: Texas State Master Plumber License #MP-44821\nVerified by State Licensing Board with 0 code infractions."
        )
        f_plumb2 = create_sample_file(
            "sample_commercial_boiler_cert.txt",
            "SKILLPROOF EVIDENCE RECORD #EV-2002\nWorker: David Miller\nSkill: Water Heater & Boiler Installation\nInspection: 200 PSI hydrostatic pressure test and backflow prevention test sign-off."
        )

        u_david = User(
            full_name="David Miller",
            email="david.plumber@skillproof.demo",
            password_hash=hash_password("password123"),
            role="worker",
            account_status="active",
            created_at=datetime.utcnow() - timedelta(days=28),
        )
        db.add(u_david)
        db.commit()
        db.refresh(u_david)

        p_david = WorkerProfile(
            user_id=u_david.id,
            headline="Master Licensed Plumber | Commercial & Emergency Residential Repairs",
            bio="12+ years of professional field experience diagnosing pressurized pipe leaks, water heater retrofits, PEX and copper repiping, and sewer camera scoping. Available for 24/7 emergency dispatch.",
            location="Austin, TX",
            latitude=30.2747,
            longitude=-97.7404,
            hourly_rate="₹450 - ₹650 / hr",
            availability_status="available_now",
            contact_email="david.miller@plumbpro.demo",
            contact_phone="+1 (512) 555-0199",
            education="Master Plumber License #MP-44821 — Texas State Board of Plumbing Examiners",
            profile_visibility="public",
            profile_photo="https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&auto=format&fit=crop&q=80",
            created_at=datetime.utcnow() - timedelta(days=28),
        )
        db.add(p_david)
        db.commit()
        db.refresh(p_david)

        s_d1 = Skill(worker_id=p_david.id, skill_name="Emergency Leak Detection & Repair", category="Plumbing", description="Acoustic leak detection, copper pipe brazing, and PEX manifold replacement.")
        s_d2 = Skill(worker_id=p_david.id, skill_name="Water Heater & Boiler Installation", category="Plumbing", description="Tankless gas and electric water heaters, expansion tank sizing, and pressure relief.")
        s_d3 = Skill(worker_id=p_david.id, skill_name="Drain Clearing & Hydro-Jetting", category="Plumbing", description="High-pressure hydro-jetting, sewer lateral camera scoping, and drain root cutting.")
        db.add_all([s_d1, s_d2, s_d3])
        db.commit()
        db.refresh(s_d1); db.refresh(s_d2); db.refresh(s_d3)

        ev_d1 = Evidence(
            worker_id=p_david.id,
            skill_id=s_d1.id,
            file_path=f_plumb1,
            file_name="Master_Plumbing_License_State_Board.txt",
            file_type="text/plain",
            file_size=320,
            description="Verified Texas State Master Plumber license documentation with municipal code compliance sign-off.",
            status="verified",
            submitted_at=datetime.utcnow() - timedelta(days=25),
        )
        ev_d2 = Evidence(
            worker_id=p_david.id,
            skill_id=s_d2.id,
            file_path=f_plumb2,
            file_name="Commercial_Boiler_Pressure_Test.txt",
            file_type="text/plain",
            file_size=305,
            description="Hydrostatic pressure test results and backflow preventer inspection certification.",
            status="verified",
            submitted_at=datetime.utcnow() - timedelta(days=20),
        )
        db.add_all([ev_d1, ev_d2])
        db.commit()

        r_d1 = VerificationReview(
            evidence_id=ev_d1.id,
            verifier_id=verifier.id,
            decision="verified",
            remarks="Master plumber license verified active with State Board registry. Clear safety record.",
            reviewed_at=datetime.utcnow() - timedelta(days=23),
        )
        r_d2 = VerificationReview(
            evidence_id=ev_d2.id,
            verifier_id=verifier.id,
            decision="verified",
            remarks="Hydrostatic pressure test sign-off authentic and compliant with ASME standards.",
            reviewed_at=datetime.utcnow() - timedelta(days=19),
        )
        db.add_all([r_d1, r_d2])

        exp_d = Experience(
            worker_id=p_david.id,
            job_title="Lead Master Plumber",
            organization="Capital Plumbing & Pipe Specialists",
            start_date="2018-02",
            end_date=None,
            is_current=True,
            description="Managing residential and commercial plumbing jobs, gas line testing, and emergency service calls across Central Texas."
        )
        db.add(exp_d)
        db.commit()
        print("Seeded Master Plumber: David Miller")

    # 2. Residential Plumber: Robert Ramirez (Round Rock, TX)
    if not db.query(User).filter(User.email == "robert.plumber@skillproof.demo").first():
        f_plumb3 = create_sample_file(
            "sample_journeyman_plumbing_cert.txt",
            "SKILLPROOF EVIDENCE RECORD #EV-2003\nWorker: Robert Ramirez\nSkill: Sanitary Drainage & Fixture Replacement\nTexas Journeyman Plumber License #JP-88204."
        )

        u_robert = User(
            full_name="Robert Ramirez",
            email="robert.plumber@skillproof.demo",
            password_hash=hash_password("password123"),
            role="worker",
            account_status="active",
            created_at=datetime.utcnow() - timedelta(days=22),
        )
        db.add(u_robert)
        db.commit()
        db.refresh(u_robert)

        p_robert = WorkerProfile(
            user_id=u_robert.id,
            headline="Licensed Journeyman Plumber | Kitchen, Bath & Fixture Remodel",
            bio="7 years specializing in residential bathroom remodels, toilet and faucet repair, garbage disposals, and gas water heaters.",
            location="Round Rock, TX",
            latitude=30.5083,
            longitude=-97.6789,
            hourly_rate="₹400 - ₹600 / hr",
            availability_status="available_now",
            contact_email="robert.ramirez@roundrockplumbing.demo",
            contact_phone="+1 (512) 555-0182",
            education="Journeyman Plumbing Certificate — Capital Area Apprenticeship Program",
            profile_visibility="public",
            profile_photo="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80",
            created_at=datetime.utcnow() - timedelta(days=22),
        )
        db.add(p_robert)
        db.commit()
        db.refresh(p_robert)

        s_r1 = Skill(worker_id=p_robert.id, skill_name="Sanitary Drainage & Fixtures", category="Plumbing", description="Rough-in plumbing for sinks, shower valves, bathtubs, and toilets.")
        s_r2 = Skill(worker_id=p_robert.id, skill_name="Gas Line Testing & Piping", category="Plumbing", description="Gas pipe pressure tests, range hookups, and exterior BBQ line runs.")
        db.add_all([s_r1, s_r2])
        db.commit()
        db.refresh(s_r1); db.refresh(s_r2)

        ev_r1 = Evidence(
            worker_id=p_robert.id,
            skill_id=s_r1.id,
            file_path=f_plumb3,
            file_name="Journeyman_Plumbing_Cert.txt",
            file_type="text/plain",
            file_size=280,
            description="Journeyman certification with documentation of 8,000 verified on-the-job training hours.",
            status="verified",
            submitted_at=datetime.utcnow() - timedelta(days=18),
        )
        db.add(ev_r1)
        db.commit()

        r_r1 = VerificationReview(
            evidence_id=ev_r1.id,
            verifier_id=verifier.id,
            decision="verified",
            remarks="Journeyman credentials verified with Texas State Board.",
            reviewed_at=datetime.utcnow() - timedelta(days=16),
        )
        db.add(r_r1)

        exp_r = Experience(
            worker_id=p_robert.id,
            job_title="Journeyman Plumber",
            organization="Round Rock Home Services",
            start_date="2019-06",
            end_date=None,
            is_current=True,
            description="Handling home plumbing remodels, fixtures, leak stops, and fixture modernizations."
        )
        db.add(exp_r)
        db.commit()
        print("Seeded Journeyman Plumber: Robert Ramirez")

    # 3. Residential Electrician & EV: Rajesh Patel (Austin, TX)
    if not db.query(User).filter(User.email == "rajesh.electrician@skillproof.demo").first():
        f_elec1 = create_sample_file(
            "sample_ev_charger_cert.txt",
            "SKILLPROOF EVIDENCE RECORD #EV-2004\nWorker: Rajesh Patel\nSkill: EV Charger & 200A Panel Upgrades\nTesla Certified Wall Connector Installer ID #TCI-49102."
        )

        u_rajesh = User(
            full_name="Rajesh Patel",
            email="rajesh.electrician@skillproof.demo",
            password_hash=hash_password("password123"),
            role="worker",
            account_status="active",
            created_at=datetime.utcnow() - timedelta(days=24),
        )
        db.add(u_rajesh)
        db.commit()
        db.refresh(u_rajesh)

        p_rajesh = WorkerProfile(
            user_id=u_rajesh.id,
            headline="Licensed Residential Electrician | EV Chargers & 200A Panel Upgrades",
            bio="Specializing in home electrical modernizations, 200A main service panel upgrades, Level 2 electric vehicle charging installations, and whole-home surge protection.",
            location="Austin, TX",
            latitude=30.2850,
            longitude=-97.7280,
            hourly_rate="₹500 - ₹750 / hr",
            availability_status="available_now",
            contact_email="rajesh.patel@electricpro.demo",
            contact_phone="+1 (512) 555-0231",
            education="Journeyman Electrician License #JE-77192 — Texas Dept of Licensing",
            profile_visibility="public",
            profile_photo="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&auto=format&fit=crop&q=80",
            created_at=datetime.utcnow() - timedelta(days=24),
        )
        db.add(p_rajesh)
        db.commit()
        db.refresh(p_rajesh)

        s_raj1 = Skill(worker_id=p_rajesh.id, skill_name="EV Charger Station Installation", category="Electrical Work", description="Tesla and universal Level 2 240V/50A charger circuit dedicated line installation.")
        s_raj2 = Skill(worker_id=p_rajesh.id, skill_name="Breaker Panel Upgrades (200A)", category="Electrical Work", description="Upgrading legacy 100A fuse boxes to 200A circuit breaker panels with whole-home surge suppressors.")
        db.add_all([s_raj1, s_raj2])
        db.commit()
        db.refresh(s_raj1); db.refresh(s_raj2)

        ev_raj1 = Evidence(
            worker_id=p_rajesh.id,
            skill_id=s_raj1.id,
            file_path=f_elec1,
            file_name="EV_Charger_Installer_Credential.txt",
            file_type="text/plain",
            file_size=295,
            description="Certified Electric Vehicle Supply Equipment (EVSE) installation permit and safety inspection sign-off.",
            status="verified",
            submitted_at=datetime.utcnow() - timedelta(days=19),
        )
        db.add(ev_raj1)
        db.commit()

        r_raj1 = VerificationReview(
            evidence_id=ev_raj1.id,
            verifier_id=verifier.id,
            decision="verified",
            remarks="EVSE installation certification verified with manufacturer registry and NEC compliance verified.",
            reviewed_at=datetime.utcnow() - timedelta(days=17),
        )
        db.add(r_raj1)

        exp_raj = Experience(
            worker_id=p_rajesh.id,
            job_title="Lead Residential Electrician",
            organization="Austin Clean Energy & Electrical",
            start_date="2020-01",
            end_date=None,
            is_current=True,
            description="Installed over 350 EV charging stations and 120 main panel upgrades throughout the Austin metropolitan area."
        )
        db.add(exp_raj)
        db.commit()
        print("Seeded Electrician: Rajesh Patel")

    # 4. Master Carpenter: Thomas Cole (Cedar Park, TX)
    if not db.query(User).filter(User.email == "thomas.carpenter@skillproof.demo").first():
        f_carp1 = create_sample_file(
            "sample_carpentry_portfolio_signoff.txt",
            "SKILLPROOF EVIDENCE RECORD #EV-2005\nWorker: Thomas Cole\nSkill: Custom Cabinetry & Architectural Finish Carpentry\nMaster Woodcraft Association Verification #MWA-10992."
        )

        u_thomas = User(
            full_name="Thomas Cole",
            email="thomas.carpenter@skillproof.demo",
            password_hash=hash_password("password123"),
            role="worker",
            account_status="active",
            created_at=datetime.utcnow() - timedelta(days=26),
        )
        db.add(u_thomas)
        db.commit()
        db.refresh(u_thomas)

        p_thomas = WorkerProfile(
            user_id=u_thomas.id,
            headline="Master Carpenter | Custom Cabinetry, Framing & Finish Woodwork",
            bio="10+ years designing and crafting custom kitchen cabinetry, built-in library shelves, crown moldings, hardwood decks, and door casing.",
            location="Cedar Park, TX",
            latitude=30.5052,
            longitude=-97.8203,
            hourly_rate="₹450 - ₹700 / hr",
            availability_status="available_now",
            contact_email="thomas.cole@woodcraft.demo",
            contact_phone="+1 (512) 555-0314",
            education="Guild Certificate in Fine Woodworking & Architectural Joinery",
            profile_visibility="public",
            profile_photo="https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop&q=80",
            created_at=datetime.utcnow() - timedelta(days=26),
        )
        db.add(p_thomas)
        db.commit()
        db.refresh(p_thomas)

        s_tc1 = Skill(worker_id=p_thomas.id, skill_name="Custom Cabinetry & Joinery", category="Carpentry", description="Precision mortise and tenon joinery, soft-close hardware fitting, and solid hardwood face frames.")
        s_tc2 = Skill(worker_id=p_thomas.id, skill_name="Interior Finish Trim & Moldings", category="Carpentry", description="Coped crown molding, baseboards, wainscoting, and door jamb installations.")
        db.add_all([s_tc1, s_tc2])
        db.commit()
        db.refresh(s_tc1); db.refresh(s_tc2)

        ev_tc1 = Evidence(
            worker_id=p_thomas.id,
            skill_id=s_tc1.id,
            file_path=f_carp1,
            file_name="Master_Cabinetry_Portfolio_Inspection.txt",
            file_type="text/plain",
            file_size=315,
            description="Verified master woodworking portfolio and customer architectural inspection sign-offs.",
            status="verified",
            submitted_at=datetime.utcnow() - timedelta(days=21),
        )
        db.add(ev_tc1)
        db.commit()

        r_tc1 = VerificationReview(
            evidence_id=ev_tc1.id,
            verifier_id=verifier.id,
            decision="verified",
            remarks="Craftsmanship documentation verified. Precision tolerance within 1/32 inch architectural standards.",
            reviewed_at=datetime.utcnow() - timedelta(days=19),
        )
        db.add(r_tc1)

        exp_tc = Experience(
            worker_id=p_thomas.id,
            job_title="Master Finish Carpenter",
            organization="Hill Country Fine Woodworking",
            start_date="2017-04",
            end_date=None,
            is_current=True,
            description="Building luxury custom cabinetry, architectural millwork, and bespoke hardwood interiors."
        )
        db.add(exp_tc)
        db.commit()
        print("Seeded Carpenter: Thomas Cole")

    # 5. HVAC / AC Technician: Carlos Mendez (Austin, TX)
    if not db.query(User).filter(User.email == "carlos.hvac@skillproof.demo").first():
        f_hvac1 = create_sample_file(
            "sample_epa_608_universal_cert.txt",
            "SKILLPROOF EVIDENCE RECORD #EV-2006\nWorker: Carlos Mendez\nSkill: AC Diagnostics & Refrigerant Recovery\nEPA Section 608 Universal Certification ID #EPA-994102."
        )

        u_carlos = User(
            full_name="Carlos Mendez",
            email="carlos.hvac@skillproof.demo",
            password_hash=hash_password("password123"),
            role="worker",
            account_status="active",
            created_at=datetime.utcnow() - timedelta(days=25),
        )
        db.add(u_carlos)
        db.commit()
        db.refresh(u_carlos)

        p_carlos = WorkerProfile(
            user_id=u_carlos.id,
            headline="Certified HVAC & Heat Pump Diagnostic Technician | EPA Universal",
            bio="8+ years troubleshooting central air conditioners, mini-splits, heat pumps, and blower motors. Fast diagnosis of capacitor failures, Freon leaks, and thermostat wiring.",
            location="Austin, TX",
            latitude=30.2500,
            longitude=-97.7550,
            hourly_rate="₹450 - ₹650 / hr",
            availability_status="available_now",
            contact_email="carlos.mendez@coolair.demo",
            contact_phone="+1 (512) 555-0388",
            education="A.A.S. in Heating & Air Conditioning Technology — Texas Technical Institute",
            profile_visibility="public",
            profile_photo="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80",
            created_at=datetime.utcnow() - timedelta(days=25),
        )
        db.add(p_carlos)
        db.commit()
        db.refresh(p_carlos)

        s_cm1 = Skill(worker_id=p_carlos.id, skill_name="AC Compressor & Refrigerant Diagnostics", category="HVAC & Cooling", description="Diagnosing R-410A and R-22 refrigeration circuits, subcooling/superheat measurement, and capacitor replacement.")
        s_cm2 = Skill(worker_id=p_carlos.id, skill_name="Mini-Split & Heat Pump Installation", category="HVAC & Cooling", description="Inverter mini-split flare fittings, vacuum evacuation below 500 microns, and smart thermostat integration.")
        db.add_all([s_cm1, s_cm2])
        db.commit()
        db.refresh(s_cm1); db.refresh(s_cm2)

        ev_cm1 = Evidence(
            worker_id=p_carlos.id,
            skill_id=s_cm1.id,
            file_path=f_hvac1,
            file_name="EPA_608_Universal_License.txt",
            file_type="text/plain",
            file_size=330,
            description="Official EPA Section 608 Universal HVAC certification for Type I, II, and III equipment.",
            status="verified",
            submitted_at=datetime.utcnow() - timedelta(days=20),
        )
        db.add(ev_cm1)
        db.commit()

        r_cm1 = VerificationReview(
            evidence_id=ev_cm1.id,
            verifier_id=verifier.id,
            decision="verified",
            remarks="EPA Section 608 Universal certification verified active with federal registry.",
            reviewed_at=datetime.utcnow() - timedelta(days=18),
        )
        db.add(r_cm1)

        exp_cm = Experience(
            worker_id=p_carlos.id,
            job_title="Lead HVAC Technician",
            organization="Lone Star Air & Heating Solutions",
            start_date="2018-05",
            end_date=None,
            is_current=True,
            description="Leading field service team for high-efficiency air conditioning repairs and seasonal tune-ups."
        )
        db.add(exp_cm)
        db.commit()
        print("Seeded HVAC Technician: Carlos Mendez")

    db.commit()
    print("Trade workers seeding completed.")
    if close_when_done:
        db.close()


if __name__ == "__main__":
    seed_database()

