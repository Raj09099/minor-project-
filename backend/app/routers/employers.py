import math
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func

from ..database import get_db
from ..models import User, WorkerProfile, Skill, Experience, SavedProfile
from ..schemas import EmployerWorkerCard, EmployerSkillSummary, SavedProfileCreate, SavedProfileOut
from ..dependencies import require_employer, calculate_skill_status, get_optional_current_user

router = APIRouter(prefix="/api/employers", tags=["Employers"])

def calculate_haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    # Earth radius in kilometers
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 1)

def calculate_years_experience(experiences: List[Experience]) -> int:
    if not experiences:
        return 0
    total = len(experiences)
    return max(1, total * 2)

def build_worker_card(
    profile: WorkerProfile,
    employer_id: Optional[int],
    db: Session,
    user_lat: Optional[float] = None,
    user_lng: Optional[float] = None
) -> EmployerWorkerCard:
    skills_summaries = []
    verified_count = 0
    for s in profile.skills:
        st = calculate_skill_status(s)
        if st == "verified":
            verified_count += 1
        skills_summaries.append(
            EmployerSkillSummary(
                id=s.id,
                skill_name=s.skill_name,
                category=s.category,
                status=st,
            )
        )

    is_saved = False
    if employer_id:
        saved_entry = db.query(SavedProfile).filter(
            SavedProfile.employer_id == employer_id,
            SavedProfile.worker_id == profile.id
        ).first()
        is_saved = saved_entry is not None

    recent_job = None
    if profile.experiences:
        recent_job = f"{profile.experiences[0].job_title} at {profile.experiences[0].organization}"

    # Calculate distance if user coords provided and worker coords present
    dist_km = None
    if user_lat is not None and user_lng is not None and profile.latitude is not None and profile.longitude is not None:
        dist_km = calculate_haversine_distance(user_lat, user_lng, profile.latitude, profile.longitude)

    return EmployerWorkerCard(
        id=profile.id,
        user_id=profile.user_id,
        full_name=profile.user.full_name if profile.user else "Skilled Worker",
        headline=profile.headline or "Skilled Specialist",
        location=profile.location or "Location Unspecified",
        latitude=profile.latitude,
        longitude=profile.longitude,
        distance_km=dist_km,
        hourly_rate=profile.hourly_rate or "₹500 - ₹750 / hr",
        availability_status=profile.availability_status or "available_now",
        verification_status=getattr(profile, "verification_status", "unsubmitted") or "unsubmitted",
        profile_photo=profile.profile_photo or "",
        bio_preview=(profile.bio[:130] + "...") if profile.bio and len(profile.bio) > 130 else (profile.bio or ""),
        total_skills=len(profile.skills),
        verified_skills_count=verified_count,
        skills=skills_summaries,
        years_experience_est=calculate_years_experience(profile.experiences),
        recent_job=recent_job,
        contact_phone=profile.contact_phone if profile.profile_visibility != "private" else "",
        contact_email=profile.contact_email if profile.profile_visibility != "private" else "",
        is_saved=is_saved,
    )


@router.get("/stats")
def get_employer_stats(
    current_user: User = Depends(require_employer),
    db: Session = Depends(get_db)
):
    visible_profiles = db.query(WorkerProfile).filter(
        WorkerProfile.profile_visibility.in_(["public", "employers_only"])
    )
    total_workers = visible_profiles.count()
    saved_count = db.query(SavedProfile).filter(SavedProfile.employer_id == current_user.id).count()

    all_profiles = visible_profiles.all()
    verified_workers_count = 0
    for p in all_profiles:
        for s in p.skills:
            if calculate_skill_status(s) == "verified":
                verified_workers_count += 1
                break

    categories_query = (
        db.query(Skill.category, func.count(Skill.id).label("count"))
        .group_by(Skill.category)
        .order_by(func.count(Skill.id).desc())
        .limit(8)
        .all()
    )
    popular_categories = [{"category": row[0], "count": row[1]} for row in categories_query]

    return {
        "total_available_workers": total_workers,
        "verified_workers_count": verified_workers_count,
        "saved_profiles_count": saved_count,
        "popular_categories": popular_categories,
    }


@router.get("/workers", response_model=List[EmployerWorkerCard])
def search_workers(
    q: Optional[str] = None,
    category: Optional[str] = None,
    trade: Optional[str] = None,
    location: Optional[str] = None,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    max_distance_km: Optional[float] = None,
    sort_by: Optional[str] = None,
    verified_only: bool = False,
    min_exp: Optional[int] = None,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(WorkerProfile).join(User, WorkerProfile.user_id == User.id)

    # Respect visibility based on caller role
    if current_user and current_user.role == "verifier" and current_user.account_status != "pending_approval":
        pass
    elif current_user and current_user.role in ["employer", "customer"]:
        query = query.filter(WorkerProfile.profile_visibility.in_(["public", "employers_only"]))
    else:
        query = query.filter(WorkerProfile.profile_visibility == "public")

    if location and isinstance(location, str) and location.strip():
        query = query.filter(WorkerProfile.location.ilike(f"%{location.strip()}%"))

    # Trade specific smart matching (e.g. plumber, electrician)
    if trade and isinstance(trade, str) and trade.strip() and trade.lower() != "all" and trade.lower() != "all trades":
        t = trade.strip().lower()
        if "plumb" in t:
            query = query.filter(
                or_(
                    WorkerProfile.headline.ilike("%plumb%"),
                    WorkerProfile.bio.ilike("%plumb%"),
                    WorkerProfile.skills.any(Skill.category.ilike("%plumb%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%plumb%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%pipefitting%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%drain%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%leak%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%water heater%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%fixture%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%sewer%")),
                )
            )
        elif "electr" in t:
            query = query.filter(
                or_(
                    WorkerProfile.headline.ilike("%electric%"),
                    WorkerProfile.bio.ilike("%electric%"),
                    WorkerProfile.skills.any(Skill.category.ilike("%electric%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%electric%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%wiring%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%circuit%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%breaker%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%ev charger%")),
                )
            )
        elif "carpent" in t:
            query = query.filter(
                or_(
                    WorkerProfile.headline.ilike("%carpent%"),
                    WorkerProfile.bio.ilike("%carpent%"),
                    WorkerProfile.skills.any(Skill.category.ilike("%carpent%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%wood%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%cabinet%")),
                )
            )
        elif "weld" in t:
            query = query.filter(
                or_(
                    WorkerProfile.headline.ilike("%weld%"),
                    WorkerProfile.skills.any(Skill.category.ilike("%weld%")),
                )
            )
        elif "mechanic" in t or "auto" in t:
            query = query.filter(
                or_(
                    WorkerProfile.headline.ilike("%mechanic%"),
                    WorkerProfile.bio.ilike("%mechanic%"),
                    WorkerProfile.skills.any(Skill.category.ilike("%mechanic%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%engine%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%auto%")),
                )
            )
        elif "hvac" in t or "ac" in t or "cool" in t:
            query = query.filter(
                or_(
                    WorkerProfile.headline.ilike("%hvac%"),
                    WorkerProfile.headline.ilike("%ac %"),
                    WorkerProfile.bio.ilike("%hvac%"),
                    WorkerProfile.skills.any(Skill.category.ilike("%hvac%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%cooling%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%refrigerat%")),
                )
            )
        elif "paint" in t:
            query = query.filter(
                or_(
                    WorkerProfile.headline.ilike("%paint%"),
                    WorkerProfile.skills.any(Skill.category.ilike("%paint%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike("%paint%")),
                )
            )
        else:
            query = query.filter(
                or_(
                    WorkerProfile.headline.ilike(f"%{t}%"),
                    WorkerProfile.bio.ilike(f"%{t}%"),
                    WorkerProfile.skills.any(Skill.category.ilike(f"%{t}%")),
                    WorkerProfile.skills.any(Skill.skill_name.ilike(f"%{t}%")),
                )
            )

    if q and q.strip():
        keyword = f"%{q.strip()}%"
        # Search in worker user full_name, headline, bio, skill_name, or skill category
        query = query.filter(
            or_(
                User.full_name.ilike(keyword),
                WorkerProfile.headline.ilike(keyword),
                WorkerProfile.bio.ilike(keyword),
                WorkerProfile.skills.any(Skill.skill_name.ilike(keyword)),
                WorkerProfile.skills.any(Skill.category.ilike(keyword)),
            )
        )

    if category and category.strip() and category.lower() != "all" and category.lower() != "all categories":
        query = query.filter(WorkerProfile.skills.any(Skill.category.ilike(f"%{category.strip()}%")))

    profiles = query.all()
    results = []

    employer_id = current_user.id if current_user and hasattr(current_user, "role") and current_user.role in ["employer", "customer"] else None

    for p in profiles:
        card = build_worker_card(p, employer_id, db, user_lat=lat, user_lng=lng)

        # Apply verified_only filter in application logic
        if verified_only and card.verified_skills_count == 0:
            continue

        if min_exp and card.years_experience_est < min_exp:
            continue

        if max_distance_km and card.distance_km is not None and card.distance_km > max_distance_km:
            continue

        results.append(card)

    # Sort results
    if sort_by == "distance" and lat is not None and lng is not None:
        results.sort(key=lambda c: (c.distance_km is None, c.distance_km if c.distance_km is not None else 999999))
    elif sort_by == "experience":
        results.sort(key=lambda c: c.years_experience_est, reverse=True)
    elif sort_by == "verified":
        results.sort(key=lambda c: c.verified_skills_count, reverse=True)
    else:
        # Default sort: if coordinates provided, prioritize nearest; otherwise verified count
        if lat is not None and lng is not None:
            results.sort(key=lambda c: (c.distance_km is None, c.distance_km if c.distance_km is not None else 999999))
        else:
            results.sort(key=lambda c: c.verified_skills_count, reverse=True)

    return results


@router.post("/saved-profiles", status_code=status.HTTP_201_CREATED)
def save_worker_profile(
    payload: SavedProfileCreate,
    current_user: User = Depends(require_employer),
    db: Session = Depends(get_db)
):
    worker = db.query(WorkerProfile).filter(WorkerProfile.id == payload.worker_id).first()
    if not worker:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    existing = db.query(SavedProfile).filter(
        SavedProfile.employer_id == current_user.id,
        SavedProfile.worker_id == payload.worker_id
    ).first()

    if existing:
        return {"success": True, "message": "Profile is already saved.", "id": existing.id}

    saved = SavedProfile(
        employer_id=current_user.id,
        worker_id=payload.worker_id,
        notes=payload.notes or "",
    )
    db.add(saved)
    db.commit()
    db.refresh(saved)

    return {"success": True, "message": "Worker profile saved to shortlist.", "id": saved.id}


@router.get("/saved-profiles", response_model=List[SavedProfileOut])
def get_saved_profiles(
    current_user: User = Depends(require_employer),
    db: Session = Depends(get_db)
):
    saved_items = (
        db.query(SavedProfile)
        .filter(SavedProfile.employer_id == current_user.id)
        .order_by(SavedProfile.created_at.desc())
        .all()
    )

    out = []
    for s in saved_items:
        card = build_worker_card(s.worker, current_user.id, db) if s.worker else None
        out.append(
            SavedProfileOut(
                id=s.id,
                employer_id=s.employer_id,
                worker_id=s.worker_id,
                notes=s.notes or "",
                created_at=s.created_at,
                worker=card,
            )
        )
    return out


@router.delete("/saved-profiles/{worker_id}", status_code=status.HTTP_200_OK)
def remove_saved_profile(
    worker_id: int,
    current_user: User = Depends(require_employer),
    db: Session = Depends(get_db)
):
    saved = db.query(SavedProfile).filter(
        SavedProfile.employer_id == current_user.id,
        SavedProfile.worker_id == worker_id
    ).first()

    if not saved:
        raise HTTPException(status_code=404, detail="Saved profile entry not found.")

    db.delete(saved)
    db.commit()
    return {"success": True, "message": "Profile removed from saved shortlist."}
