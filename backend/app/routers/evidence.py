import os
import uuid
import re
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session

from ..database import get_db, UPLOADS_DIR
from ..models import User, WorkerProfile, Skill, Evidence, VerificationReview
from ..schemas import EvidenceOut, VerificationReviewOut
from ..dependencies import get_current_user, require_worker
from ..services.supabase_client import (
    build_supabase_storage_ref,
    get_supabase_config,
    get_supabase_storage_client,
    is_supabase_storage_configured,
    parse_supabase_storage_ref,
    resolve_storage_url,
)

router = APIRouter(prefix="/api/evidence", tags=["Evidence"])

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".doc", ".docx"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

def sanitize_filename(filename: str) -> str:
    cleaned = re.sub(r'[^a-zA-Z0-9_.-]', '_', filename)
    return cleaned[:100]

def format_evidence_out(evidence: Evidence) -> EvidenceOut:
    reviews_out = [
        VerificationReviewOut(
            id=r.id,
            evidence_id=r.evidence_id,
            verifier_id=r.verifier_id,
            decision=r.decision,
            remarks=r.remarks,
            reviewed_at=r.reviewed_at,
            verifier_name=r.verifier.full_name if r.verifier else "Verifier",
        )
        for r in evidence.reviews
    ]
    
    worker_user = evidence.worker.user if evidence.worker else None

    return EvidenceOut(
        id=evidence.id,
        worker_id=evidence.worker_id,
        skill_id=evidence.skill_id,
        skill_name=evidence.skill.skill_name if evidence.skill else "",
        skill_category=evidence.skill.category if evidence.skill else "",
        file_path=evidence.file_path,
        signed_url=(
            resolve_storage_url(evidence.file_path)
            if parse_supabase_storage_ref(evidence.file_path)
            else None
        ),
        file_name=evidence.file_name,
        file_type=evidence.file_type,
        file_size=evidence.file_size,
        description=evidence.description or "",
        status=evidence.status,
        submitted_at=evidence.submitted_at,
        updated_at=evidence.updated_at,
        worker_name=worker_user.full_name if worker_user else "Worker",
        worker_headline=evidence.worker.headline if evidence.worker else "",
        reviews=reviews_out,
    )


@router.post("", response_model=EvidenceOut, status_code=status.HTTP_201_CREATED)
async def upload_evidence(
    skill_id: int = Form(...),
    description: str = Form(""),
    file: UploadFile = File(...),
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    skill = db.query(Skill).filter(Skill.id == skill_id, Skill.worker_id == profile.id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found or access denied.")

    # Validate file extension
    original_name = file.filename or "evidence_file"
    ext = os.path.splitext(original_name)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File extension '{ext}' not allowed. Allowed types: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    # Read and validate file size
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File size exceeds maximum allowed limit of 10MB.",
        )
    if len(contents) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    # Secure unique filename
    safe_name = sanitize_filename(original_name)
    unique_filename = f"{uuid.uuid4().hex}_{safe_name}"
    content_type = file.content_type or "application/octet-stream"

    if is_supabase_storage_configured():
        cfg = get_supabase_config()
        object_path = f"evidence/{unique_filename}"
        get_supabase_storage_client().upload_bytes(
            cfg.evidence_bucket, object_path, contents, content_type=content_type
        )
        rel_file_path = build_supabase_storage_ref(cfg.evidence_bucket, object_path)
    else:
        target_path = UPLOADS_DIR / unique_filename
        with open(target_path, "wb") as f:
            f.write(contents)
        rel_file_path = f"/uploads/{unique_filename}"

    evidence = Evidence(
        worker_id=profile.id,
        skill_id=skill.id,
        file_path=rel_file_path,
        file_name=original_name,
        file_type=file.content_type or "application/octet-stream",
        file_size=len(contents),
        description=description.strip() if description else "",
        status="pending",
    )
    db.add(evidence)
    db.commit()
    db.refresh(evidence)

    return format_evidence_out(evidence)


@router.get("/me", response_model=List[EvidenceOut])
def get_my_evidence(
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        return []

    evidence_items = (
        db.query(Evidence)
        .filter(Evidence.worker_id == profile.id)
        .order_by(Evidence.submitted_at.desc())
        .all()
    )
    return [format_evidence_out(e) for e in evidence_items]


@router.get("/{evidence_id}", response_model=EvidenceOut)
def get_evidence_detail(
    evidence_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    evidence = db.query(Evidence).filter(Evidence.id == evidence_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence submission not found.")

    # Authorization: Owner worker, active verifier, or employer/customer (respecting profile_visibility)
    is_verifier = current_user.role == "verifier" and current_user.account_status != "pending_approval"
    is_employer = current_user.role in ("employer", "customer")
    if current_user.role == "worker":
        profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
        if not profile or evidence.worker_id != profile.id:
            raise HTTPException(status_code=403, detail="Access denied to this evidence submission.")
    elif not is_verifier:
        worker_profile = evidence.worker
        visibility = (worker_profile.profile_visibility if worker_profile else None) or "public"
        if visibility == "private" or (visibility == "employers_only" and not is_employer):
            raise HTTPException(status_code=403, detail="Access denied to this evidence submission.")

    return format_evidence_out(evidence)


@router.put("/{evidence_id}/resubmit", response_model=EvidenceOut)
async def resubmit_evidence(
    evidence_id: int,
    description: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    evidence = db.query(Evidence).filter(Evidence.id == evidence_id, Evidence.worker_id == profile.id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found or access denied.")

    if description is not None:
        evidence.description = description.strip()

    if file and file.filename:
        original_name = file.filename
        ext = os.path.splitext(original_name)[1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File extension '{ext}' not allowed.",
            )
        contents = await file.read()
        if len(contents) > MAX_FILE_SIZE or len(contents) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File size invalid (empty or exceeds 10MB limit).",
            )
        safe_name = sanitize_filename(original_name)
        unique_filename = f"{uuid.uuid4().hex}_{safe_name}"
        content_type = file.content_type or "application/octet-stream"
        if is_supabase_storage_configured():
            cfg = get_supabase_config()
            object_path = f"evidence/{unique_filename}"
            get_supabase_storage_client().upload_bytes(
                cfg.evidence_bucket, object_path, contents, content_type=content_type
            )
            evidence.file_path = build_supabase_storage_ref(cfg.evidence_bucket, object_path)
        else:
            target_path = UPLOADS_DIR / unique_filename
            with open(target_path, "wb") as f:
                f.write(contents)
            evidence.file_path = f"/uploads/{unique_filename}"
        evidence.file_name = original_name
        evidence.file_type = content_type
        evidence.file_size = len(contents)

    # Change status back to pending for re-evaluation
    evidence.status = "pending"
    db.commit()
    db.refresh(evidence)

    return format_evidence_out(evidence)


@router.delete("/{evidence_id}", status_code=status.HTTP_200_OK)
def delete_evidence(
    evidence_id: int,
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    evidence = db.query(Evidence).filter(Evidence.id == evidence_id, Evidence.worker_id == profile.id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found or access denied.")

    # Remove stored file from Supabase Storage or local disk if present
    parsed_ref = parse_supabase_storage_ref(evidence.file_path)
    if parsed_ref and is_supabase_storage_configured():
        bucket, object_path = parsed_ref
        try:
            get_supabase_storage_client().delete_object(bucket, object_path)
        except Exception:
            pass
    elif evidence.file_path and evidence.file_path.startswith("/uploads/"):
        fname = evidence.file_path[len("/uploads/"):]
        target_path = UPLOADS_DIR / fname
        if target_path.exists():
            try:
                target_path.unlink()
            except Exception:
                pass

    db.delete(evidence)
    db.commit()
    return {"success": True, "message": "Evidence document removed successfully."}
