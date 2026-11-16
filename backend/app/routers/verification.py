from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User, WorkerProfile, Skill, Evidence, VerificationReview
from ..schemas import EvidenceOut, VerificationReviewCreate, VerificationReviewOut, WorkerProfileOut, WorkerVerificationStatusUpdate
from ..dependencies import require_verifier
from .evidence import format_evidence_out
from .workers import build_worker_profile_out

router = APIRouter(prefix="/api/verification", tags=["Verification"])

@router.get("/stats")
def get_verification_stats(
    current_user: User = Depends(require_verifier),
    db: Session = Depends(get_db)
):
    pending_count = db.query(Evidence).filter(Evidence.status.in_(["pending", "under_review"])).count()
    verified_count = db.query(Evidence).filter(Evidence.status == "verified").count()
    rejected_count = db.query(Evidence).filter(Evidence.status == "rejected").count()
    info_requested_count = db.query(Evidence).filter(Evidence.status == "info_requested").count()
    completed_reviews = db.query(VerificationReview).count()

    return {
        "pending_submissions": pending_count,
        "completed_reviews": completed_reviews,
        "verified_submissions": verified_count,
        "rejected_submissions": rejected_count,
        "info_requested_submissions": info_requested_count,
    }


@router.get("/pending", response_model=List[EvidenceOut])
def get_pending_evidence(
    current_user: User = Depends(require_verifier),
    db: Session = Depends(get_db)
):
    items = (
        db.query(Evidence)
        .filter(Evidence.status.in_(["pending", "under_review"]))
        .order_by(Evidence.submitted_at.asc())
        .all()
    )
    return [format_evidence_out(e) for e in items]


@router.get("/all", response_model=List[EvidenceOut])
def get_all_evidence_reviews(
    status_filter: Optional[str] = Query(None),
    current_user: User = Depends(require_verifier),
    db: Session = Depends(get_db)
):
    query = db.query(Evidence)
    if status_filter and status_filter.lower() != "all":
        query = query.filter(Evidence.status == status_filter.lower())
    
    items = query.order_by(Evidence.submitted_at.desc()).all()
    return [format_evidence_out(e) for e in items]


@router.post("/{evidence_id}/review", response_model=EvidenceOut)
def review_evidence(
    evidence_id: int,
    payload: VerificationReviewCreate,
    current_user: User = Depends(require_verifier),
    db: Session = Depends(get_db)
):
    evidence = db.query(Evidence).filter(Evidence.id == evidence_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence submission not found.")

    decision = payload.decision.lower()
    remarks = (payload.remarks or "").strip()

    # Require reason when rejecting evidence or requesting more information
    if decision in ["rejected", "info_requested"] and not remarks:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Remarks/feedback are strictly required when '{decision}' is selected.",
        )

    # Update evidence status
    evidence.status = decision
    evidence.updated_at = datetime.utcnow()

    # Record audit review
    review = VerificationReview(
        evidence_id=evidence.id,
        verifier_id=current_user.id,
        decision=decision,
        remarks=remarks,
        reviewed_at=datetime.utcnow(),
    )
    db.add(review)
    db.commit()
    db.refresh(evidence)

    return format_evidence_out(evidence)


@router.get("/history", response_model=List[VerificationReviewOut])
def get_review_history(
    current_user: User = Depends(require_verifier),
    db: Session = Depends(get_db)
):
    reviews = (
        db.query(VerificationReview)
        .filter(VerificationReview.verifier_id == current_user.id)
        .order_by(VerificationReview.reviewed_at.desc())
        .all()
    )
    return [
        VerificationReviewOut(
            id=r.id,
            evidence_id=r.evidence_id,
            verifier_id=r.verifier_id,
            decision=r.decision,
            remarks=r.remarks,
            reviewed_at=r.reviewed_at,
            verifier_name=current_user.full_name,
        )
        for r in reviews
    ]


@router.get("/workers", response_model=List[WorkerProfileOut])
def get_verifier_workers(
    current_user: User = Depends(require_verifier),
    db: Session = Depends(get_db)
):
    profiles = db.query(WorkerProfile).all()
    return [build_worker_profile_out(p) for p in profiles]


@router.get("/pending-workers", response_model=List[WorkerProfileOut])
def get_pending_workers(
    current_user: User = Depends(require_verifier),
    db: Session = Depends(get_db)
):
    profiles = db.query(WorkerProfile).filter(WorkerProfile.verification_status == "pending").all()
    return [build_worker_profile_out(p) for p in profiles]


@router.put("/workers/{worker_id}/status", response_model=WorkerProfileOut)
def update_worker_verification_status(
    worker_id: int,
    payload: WorkerVerificationStatusUpdate,
    current_user: User = Depends(require_verifier),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.id == worker_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")
    
    st = payload.status.lower()
    if st not in ["verified", "rejected", "pending", "unsubmitted"]:
        raise HTTPException(status_code=400, detail="Invalid verification status.")
    
    profile.verification_status = st
    db.commit()
    db.refresh(profile)
    return build_worker_profile_out(profile)

