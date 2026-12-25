import os
import uuid
from typing import List, Optional
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Body
from sqlalchemy.orm import Session

from ..database import get_db, UPLOADS_DIR
from ..models import User, WorkerProfile, JobOrder, JobPhoto, utc_now
from ..schemas import JobOrderCreate, JobOrderOut, JobPhotoOut, JobPhotoUpload, JobCompleteRequest
from ..dependencies import get_current_user, require_worker, require_customer
from ..services.supabase_client import (
    build_supabase_storage_ref,
    get_supabase_config,
    get_supabase_storage_client,
    is_supabase_storage_configured,
    resolve_storage_url,
)

router = APIRouter(prefix="/api/jobs", tags=["Jobs & Work Orders"])

JOBS_UPLOAD_DIR = UPLOADS_DIR / "jobs"
JOBS_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_PHOTO_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_PHOTO_SIZE = 10 * 1024 * 1024  # 10 MB


def format_job_order_out(job: JobOrder) -> JobOrderOut:
    photos_out = [
        JobPhotoOut(
            id=p.id,
            job_id=p.job_id,
            photo_url=resolve_storage_url(p.photo_url),
            caption=p.caption or "",
            uploaded_at=p.uploaded_at
        )
        for p in (job.photos or [])
    ]

    worker_name = job.worker.user.full_name if (job.worker and job.worker.user) else "Worker"
    worker_headline = job.worker.headline if job.worker else ""
    worker_trade = job.trade or (job.worker.headline if job.worker else "Skilled Specialist")
    worker_phone = job.worker.contact_phone if job.worker else ""
    worker_photo = job.worker.profile_photo if job.worker else ""

    customer_name = job.customer.full_name if job.customer else "Customer"
    customer_email = job.customer.email if job.customer else ""

    return JobOrderOut(
        id=job.id,
        customer_id=job.customer_id,
        customer_name=customer_name,
        customer_email=customer_email,
        customer_phone=job.customer_phone or "",
        customer_address=job.customer_address or "",
        worker_id=job.worker_id,
        worker_name=worker_name,
        worker_headline=worker_headline,
        worker_trade=worker_trade,
        worker_phone=worker_phone,
        worker_photo=worker_photo,
        title=job.title,
        description=job.description,
        trade=job.trade or "General",
        scheduled_date=job.scheduled_date or "",
        status=job.status,
        worker_notes=job.worker_notes or "",
        completion_notes=job.completion_notes or "",
        completed_at=job.completed_at,
        created_at=job.created_at,
        photos=photos_out,
    )


@router.post("", response_model=JobOrderOut, status_code=status.HTTP_201_CREATED)
def create_job_order(
    payload: JobOrderCreate,
    current_user: User = Depends(require_customer),
    db: Session = Depends(get_db)
):
    """Customer assigns / gives work to a skilled worker."""
    worker = db.query(WorkerProfile).filter(WorkerProfile.id == payload.worker_id).first()
    if not worker:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    job = JobOrder(
        customer_id=current_user.id,
        worker_id=payload.worker_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        trade=payload.trade.strip() if payload.trade else "General",
        customer_address=payload.customer_address.strip() if payload.customer_address else "",
        customer_phone=payload.customer_phone.strip() if payload.customer_phone else "",
        scheduled_date=payload.scheduled_date.strip() if payload.scheduled_date else "Flexible",
        status="assigned",
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    return format_job_order_out(job)


@router.get("/customer", response_model=List[JobOrderOut])
def get_customer_jobs(
    current_user: User = Depends(require_customer),
    db: Session = Depends(get_db)
):
    """Customer views all works given to workers."""
    jobs = (
        db.query(JobOrder)
        .filter(JobOrder.customer_id == current_user.id)
        .order_by(JobOrder.created_at.desc())
        .all()
    )
    return [format_job_order_out(j) for j in jobs]


@router.get("/worker", response_model=List[JobOrderOut])
def get_worker_jobs(
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    """Worker views all works received from customers."""
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        return []

    jobs = (
        db.query(JobOrder)
        .filter(JobOrder.worker_id == profile.id)
        .order_by(JobOrder.created_at.desc())
        .all()
    )
    return [format_job_order_out(j) for j in jobs]


@router.get("/{job_id}", response_model=JobOrderOut)
def get_job_by_id(
    job_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """View job details. Accessible to either the customer or the assigned worker."""
    job = db.query(JobOrder).filter(JobOrder.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Work order not found.")

    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    is_worker = profile and job.worker_id == profile.id
    is_customer = job.customer_id == current_user.id

    if not (is_worker or is_customer or current_user.role == "verifier"):
        raise HTTPException(status_code=403, detail="You do not have access to view this work order.")

    return format_job_order_out(job)


@router.post("/{job_id}/photos", response_model=JobOrderOut)
def submit_work_photos_json(
    job_id: int,
    payload: JobPhotoUpload,
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    """Worker submits photos of the work done (via URL or uploaded link)."""
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    job = db.query(JobOrder).filter(JobOrder.id == job_id, JobOrder.worker_id == profile.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Work order not found or not assigned to you.")

    photo = JobPhoto(
        job_id=job.id,
        photo_url=payload.photo_url.strip(),
        caption=payload.caption.strip() if payload.caption else "Work Completed Proof",
    )
    db.add(photo)

    if payload.notes:
        job.worker_notes = payload.notes.strip()

    # Advance status to photos_submitted if currently assigned
    if job.status == "assigned":
        job.status = "photos_submitted"

    db.commit()
    db.refresh(job)
    return format_job_order_out(job)


@router.post("/{job_id}/upload-photo", response_model=JobOrderOut)
async def upload_work_photo_file(
    job_id: int,
    file: UploadFile = File(...),
    caption: Optional[str] = Form("Work Completed Proof"),
    notes: Optional[str] = Form(""),
    current_user: User = Depends(require_worker),
    db: Session = Depends(get_db)
):
    """Worker uploads a photo file directly from their device."""
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    job = db.query(JobOrder).filter(JobOrder.id == job_id, JobOrder.worker_id == profile.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Work order not found or not assigned to you.")

    # Validate image file extension
    original_name = file.filename or ""
    file_ext = Path(original_name).suffix.lower()
    if file_ext not in ALLOWED_PHOTO_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File extension '{file_ext or '(none)'}' not allowed. Allowed types: {', '.join(sorted(ALLOWED_PHOTO_EXTENSIONS))}",
        )

    # Read and validate file size
    contents = await file.read()
    if len(contents) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(contents) > MAX_PHOTO_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File size exceeds maximum allowed limit of 10MB.",
        )

    # Safe unique filename using only validated extension
    unique_name = f"job_{job_id}_{uuid.uuid4().hex}{file_ext}"
    if is_supabase_storage_configured():
        cfg = get_supabase_config()
        object_path = f"jobs/{unique_name}"
        content_type = file.content_type or "image/jpeg"
        get_supabase_storage_client().upload_bytes(
            cfg.jobs_bucket, object_path, contents, content_type=content_type
        )
        photo_url = build_supabase_storage_ref(cfg.jobs_bucket, object_path)
    else:
        JOBS_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        dest_path = (JOBS_UPLOAD_DIR / unique_name).resolve()
        if dest_path.parent != JOBS_UPLOAD_DIR.resolve():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid upload destination path.",
            )

        with open(dest_path, "wb") as f:
            f.write(contents)

        photo_url = f"/uploads/jobs/{unique_name}"
    photo = JobPhoto(
        job_id=job.id,
        photo_url=photo_url,
        caption=caption or "Work Completed Proof",
    )
    db.add(photo)

    if notes:
        job.worker_notes = notes.strip()

    if job.status == "assigned":
        job.status = "photos_submitted"

    db.commit()
    db.refresh(job)
    return format_job_order_out(job)


@router.put("/{job_id}/complete", response_model=JobOrderOut)
def mark_job_as_complete(
    job_id: int,
    payload: JobCompleteRequest = Body(default=JobCompleteRequest()),
    current_user: User = Depends(require_customer),
    db: Session = Depends(get_db)
):
    """Customer marks the work as complete after reviewing the work and submitted photos."""
    job = db.query(JobOrder).filter(JobOrder.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Work order not found.")

    if job.customer_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the customer who gave this work order can mark it as complete."
        )

    job.status = "completed"
    job.completed_at = utc_now()
    if payload.completion_notes:
        job.completion_notes = payload.completion_notes.strip()

    db.commit()
    db.refresh(job)
    return format_job_order_out(job)
