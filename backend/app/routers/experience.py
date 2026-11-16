from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User, WorkerProfile, Experience
from ..schemas import ExperienceCreate, ExperienceUpdate, ExperienceOut
from ..dependencies import require_worker

router = APIRouter(prefix="/api/experience", tags=["Experience"])

@router.post("", response_model=ExperienceOut, status_code=status.HTTP_201_CREATED)
def add_experience(
    payload: ExperienceCreate,
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        profile = WorkerProfile(user_id=current_user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    exp = Experience(
        worker_id=profile.id,
        job_title=payload.job_title.strip(),
        organization=payload.organization.strip(),
        start_date=payload.start_date.strip(),
        end_date=payload.end_date.strip() if payload.end_date else None,
        is_current=payload.is_current,
        description=payload.description.strip() if payload.description else "",
    )
    db.add(exp)
    db.commit()
    db.refresh(exp)

    return ExperienceOut.model_validate(exp)


@router.put("/{exp_id}", response_model=ExperienceOut)
def update_experience(
    exp_id: int,
    payload: ExperienceUpdate,
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    exp = db.query(Experience).filter(Experience.id == exp_id, Experience.worker_id == profile.id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="Experience record not found or access denied.")

    exp.job_title = payload.job_title.strip()
    exp.organization = payload.organization.strip()
    exp.start_date = payload.start_date.strip()
    exp.end_date = payload.end_date.strip() if payload.end_date else None
    exp.is_current = payload.is_current
    exp.description = payload.description.strip() if payload.description else ""

    db.commit()
    db.refresh(exp)

    return ExperienceOut.model_validate(exp)


@router.delete("/{exp_id}", status_code=status.HTTP_200_OK)
def delete_experience(
    exp_id: int,
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    exp = db.query(Experience).filter(Experience.id == exp_id, Experience.worker_id == profile.id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="Experience record not found or access denied.")

    db.delete(exp)
    db.commit()
    return {"success": True, "message": "Experience record deleted successfully."}
