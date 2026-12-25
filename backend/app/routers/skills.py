from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User, WorkerProfile, Skill
from ..schemas import SkillCreate, SkillUpdate, SkillOut
from ..dependencies import get_current_user, require_worker, calculate_skill_status

router = APIRouter(prefix="/api/skills", tags=["Skills"])

def format_skill_out(skill: Skill) -> SkillOut:
    st = calculate_skill_status(skill)
    v_count = sum(1 for e in skill.evidence_items if e.status == "verified")
    return SkillOut(
        id=skill.id,
        worker_id=skill.worker_id,
        skill_name=skill.skill_name,
        category=skill.category,
        description=skill.description or "",
        created_at=skill.created_at,
        status=st,
        verified_evidence_count=v_count,
        total_evidence_count=len(skill.evidence_items),
    )


@router.get("", response_model=List[SkillOut])
def list_skills(
    worker_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    is_verifier = current_user.role == "verifier" and current_user.account_status != "pending_approval"
    is_employer = current_user.role in ("employer", "customer")

    query = db.query(Skill)
    if worker_id:
        profile = db.query(WorkerProfile).filter(WorkerProfile.id == worker_id).first()
        if not profile:
            raise HTTPException(status_code=404, detail="Worker profile not found.")
        is_owner = profile.user_id == current_user.id
        visibility = profile.profile_visibility or "public"
        if visibility == "private" and not (is_owner or is_verifier):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This worker profile is private.")
        if visibility == "employers_only" and not (is_owner or is_verifier or is_employer):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This profile is visible to registered employers only.",
            )
        query = query.filter(Skill.worker_id == worker_id)
    elif current_user.role == "worker":
        profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
        if not profile:
            return []
        query = query.filter(Skill.worker_id == profile.id)
    elif is_employer:
        query = query.join(WorkerProfile, Skill.worker_id == WorkerProfile.id).filter(
            WorkerProfile.profile_visibility.in_(["public", "employers_only"])
        )
    elif not is_verifier:
        query = query.join(WorkerProfile, Skill.worker_id == WorkerProfile.id).filter(
            WorkerProfile.profile_visibility == "public"
        )

    skills = query.order_by(Skill.created_at.desc()).all()
    return [format_skill_out(s) for s in skills]


@router.post("", response_model=SkillOut, status_code=status.HTTP_201_CREATED)
def create_skill(
    payload: SkillCreate,
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        profile = WorkerProfile(user_id=current_user.id, headline="")
        db.add(profile)
        db.commit()
        db.refresh(profile)

    skill = Skill(
        worker_id=profile.id,
        skill_name=payload.skill_name.strip(),
        category=payload.category.strip(),
        description=payload.description.strip() if payload.description else "",
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)

    return format_skill_out(skill)


@router.put("/{skill_id}", response_model=SkillOut)
def update_skill(
    skill_id: int,
    payload: SkillUpdate,
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    skill = db.query(Skill).filter(Skill.id == skill_id, Skill.worker_id == profile.id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found or access denied.")

    skill.skill_name = payload.skill_name.strip()
    skill.category = payload.category.strip()
    skill.description = payload.description.strip() if payload.description else ""

    db.commit()
    db.refresh(skill)
    return format_skill_out(skill)


@router.delete("/{skill_id}", status_code=status.HTTP_200_OK)
def delete_skill(
    skill_id: int,
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    skill = db.query(Skill).filter(Skill.id == skill_id, Skill.worker_id == profile.id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found or access denied.")

    db.delete(skill)
    db.commit()
    return {"success": True, "message": "Skill deleted successfully."}
