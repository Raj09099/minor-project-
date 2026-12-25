from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User, WorkerProfile, Skill, Evidence, Experience, JobOrder
from ..schemas import WorkerProfileOut, WorkerProfileUpdate, SkillOut, ExperienceOut
from ..dependencies import get_current_user, get_optional_current_user, require_worker, calculate_skill_status

router = APIRouter(prefix="/api/workers", tags=["Workers"])

def compute_profile_completion(profile: WorkerProfile, skills_count: int, exp_count: int) -> int:
    score = 0
    total_parts = 7
    if profile.headline and len(profile.headline.strip()) > 5:
        score += 1
    if profile.bio and len(profile.bio.strip()) > 10:
        score += 1
    if profile.location and len(profile.location.strip()) > 2:
        score += 1
    if profile.contact_email or profile.contact_phone:
        score += 1
    if profile.education and len(profile.education.strip()) > 5:
        score += 1
    if skills_count > 0:
        score += 1
    if exp_count > 0:
        score += 1
    return int((score / total_parts) * 100)


def build_worker_profile_out(profile: WorkerProfile) -> WorkerProfileOut:
    skills_out = []
    verified_skills_count = 0
    total_evidence_count = 0
    pending_evidence_count = 0

    for s in profile.skills:
        st = calculate_skill_status(s)
        v_count = sum(1 for e in s.evidence_items if e.status == "verified")
        t_count = len(s.evidence_items)
        if st == "verified":
            verified_skills_count += 1
        total_evidence_count += t_count
        pending_evidence_count += sum(1 for e in s.evidence_items if e.status in ["pending", "under_review"])

        skills_out.append(
            SkillOut(
                id=s.id,
                worker_id=s.worker_id,
                skill_name=s.skill_name,
                category=s.category,
                description=s.description or "",
                created_at=s.created_at,
                status=st,
                verified_evidence_count=v_count,
                total_evidence_count=t_count,
            )
        )

    experiences_out = [
        ExperienceOut(
            id=exp.id,
            worker_id=exp.worker_id,
            job_title=exp.job_title,
            organization=exp.organization,
            start_date=exp.start_date,
            end_date=exp.end_date,
            is_current=exp.is_current,
            description=exp.description or "",
            created_at=exp.created_at,
        )
        for exp in profile.experiences
    ]

    completion = compute_profile_completion(profile, len(profile.skills), len(profile.experiences))

    completed_works = sum(1 for j in profile.job_orders if j.status == "completed") if hasattr(profile, "job_orders") and profile.job_orders else 0
    active_works = sum(1 for j in profile.job_orders if j.status in ["assigned", "photos_submitted"]) if hasattr(profile, "job_orders") and profile.job_orders else 0

    return WorkerProfileOut(
        id=profile.id,
        user_id=profile.user_id,
        full_name=profile.user.full_name if profile.user else "Worker",
        headline=profile.headline or "",
        bio=profile.bio or "",
        location=profile.location or "",
        latitude=profile.latitude,
        longitude=profile.longitude,
        hourly_rate=profile.hourly_rate or "₹500 - ₹750 / hr",
        availability_status=profile.availability_status or "available_now",
        verification_status=getattr(profile, "verification_status", "unsubmitted") or "unsubmitted",
        completed_works_count=completed_works,
        active_works_count=active_works,
        contact_email=profile.contact_email or (profile.user.email if profile.user else ""),
        contact_phone=profile.contact_phone or "",
        education=profile.education or "",
        profile_visibility=profile.profile_visibility or "public",
        profile_photo=profile.profile_photo or "",
        created_at=profile.created_at,
        updated_at=profile.updated_at,
        skills=skills_out,
        experiences=experiences_out,
        verified_skills_count=verified_skills_count,
        total_skills_count=len(profile.skills),
        pending_evidence_count=pending_evidence_count,
        profile_completion_percentage=completion,
    )


@router.get("/me", response_model=WorkerProfileOut)
def get_my_worker_profile(
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        profile = WorkerProfile(
            user_id=current_user.id,
            headline="",
            bio="",
            location="",
            contact_email=current_user.email,
            contact_phone="",
            education="",
            profile_visibility="public",
            profile_photo="",
            verification_status="unsubmitted",
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)

    return build_worker_profile_out(profile)


@router.post("/me/submit-verification", response_model=WorkerProfileOut)
def submit_my_profile_for_verification(
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")
    
    profile.verification_status = "pending"
    db.commit()
    db.refresh(profile)
    return build_worker_profile_out(profile)


@router.put("/me", response_model=WorkerProfileOut)
def update_my_worker_profile(
    payload: WorkerProfileUpdate,
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    if payload.headline is not None:
        profile.headline = payload.headline.strip()
    if payload.bio is not None:
        profile.bio = payload.bio.strip()
    if payload.location is not None:
        profile.location = payload.location.strip()
    if payload.hourly_rate is not None:
        profile.hourly_rate = payload.hourly_rate.strip()
    if payload.availability_status is not None:
        profile.availability_status = payload.availability_status.strip()
    if payload.latitude is not None:
        profile.latitude = payload.latitude
    if payload.longitude is not None:
        profile.longitude = payload.longitude
    if payload.contact_email is not None:
        profile.contact_email = payload.contact_email.strip()
    if payload.contact_phone is not None:
        profile.contact_phone = payload.contact_phone.strip()
    if payload.education is not None:
        profile.education = payload.education.strip()
    if payload.profile_visibility is not None:
        profile.profile_visibility = payload.profile_visibility
    if payload.profile_photo is not None:
        profile.profile_photo = payload.profile_photo

    db.commit()
    db.refresh(profile)
    return build_worker_profile_out(profile)


@router.get("/{worker_id}", response_model=WorkerProfileOut)
def get_worker_public_profile(
    worker_id: int,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.id == worker_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    is_owner = current_user is not None and current_user.id == profile.user_id
    is_verifier = (
        current_user is not None
        and current_user.role == "verifier"
        and current_user.account_status != "pending_approval"
    )
    is_employer = current_user is not None and current_user.role in ("employer", "customer")

    visibility = profile.profile_visibility or "public"
    if visibility == "private" and not (is_owner or is_verifier):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This worker profile is private.")
    if visibility == "employers_only" and not (is_owner or is_verifier or is_employer):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This profile is visible to registered employers only.",
        )

    out = build_worker_profile_out(profile)
    if visibility == "private" and not (is_owner or is_verifier):
        out.contact_email = ""
        out.contact_phone = ""

    return out
