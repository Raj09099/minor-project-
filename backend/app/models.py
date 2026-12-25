from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Text, DateTime, ForeignKey, Boolean, UniqueConstraint, Float
)
from sqlalchemy.orm import relationship
from .database import Base


def utc_now() -> datetime:
    """Return current UTC timestamp (naive) for SQLAlchemy DateTime columns."""
    return datetime.now(timezone.utc).replace(tzinfo=None)

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False)  # "worker", "verifier", "employer"
    account_status = Column(String(50), default="active", nullable=False)  # "active", "pending_approval", "suspended"
    created_at = Column(DateTime, default=utc_now, nullable=False)

    # Relationships
    worker_profile = relationship("WorkerProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    verification_reviews = relationship("VerificationReview", back_populates="verifier")
    saved_profiles = relationship("SavedProfile", back_populates="employer", cascade="all, delete-orphan")


class WorkerProfile(Base):
    __tablename__ = "worker_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    headline = Column(String(255), default="")
    bio = Column(Text, default="")
    location = Column(String(150), default="")
    latitude = Column(Float, nullable=True, default=None)
    longitude = Column(Float, nullable=True, default=None)
    hourly_rate = Column(String(50), default="₹500 - ₹750 / hr")
    availability_status = Column(String(50), default="available_now")  # "available_now", "available_next_week", "busy"
    contact_email = Column(String(255), default="")
    contact_phone = Column(String(50), default="")
    education = Column(Text, default="")
    profile_visibility = Column(String(50), default="public", nullable=False)  # "public", "employers_only", "private"
    profile_photo = Column(String(255), default="")
    verification_status = Column(String(50), default="unsubmitted", nullable=False)  # "unsubmitted", "pending", "verified", "rejected"
    created_at = Column(DateTime, default=utc_now, nullable=False)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now, nullable=False)

    # Relationships
    user = relationship("User", back_populates="worker_profile")
    skills = relationship("Skill", back_populates="worker", cascade="all, delete-orphan")
    evidence_submissions = relationship("Evidence", back_populates="worker", cascade="all, delete-orphan")
    experiences = relationship("Experience", back_populates="worker", cascade="all, delete-orphan")
    saved_by_employers = relationship("SavedProfile", back_populates="worker", cascade="all, delete-orphan")
    job_orders = relationship("JobOrder", back_populates="worker", cascade="all, delete-orphan", order_by="desc(JobOrder.created_at)")


class Skill(Base):
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    worker_id = Column(Integer, ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False)
    skill_name = Column(String(100), nullable=False)
    category = Column(String(100), nullable=False)  # e.g., "Electrical Work", "Plumbing", "Welding", etc.
    description = Column(Text, default="")
    created_at = Column(DateTime, default=utc_now, nullable=False)

    # Relationships
    worker = relationship("WorkerProfile", back_populates="skills")
    evidence_items = relationship("Evidence", back_populates="skill", cascade="all, delete-orphan")


class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(Integer, primary_key=True, index=True)
    worker_id = Column(Integer, ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id", ondelete="CASCADE"), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_type = Column(String(100), nullable=False)
    file_size = Column(Integer, default=0)
    description = Column(Text, default="")
    status = Column(String(50), default="pending", nullable=False)  # "pending", "under_review", "verified", "rejected", "info_requested"
    submitted_at = Column(DateTime, default=utc_now, nullable=False)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now, nullable=False)

    # Relationships
    worker = relationship("WorkerProfile", back_populates="evidence_submissions")
    skill = relationship("Skill", back_populates="evidence_items")
    reviews = relationship("VerificationReview", back_populates="evidence", cascade="all, delete-orphan", order_by="desc(VerificationReview.reviewed_at)")


class VerificationReview(Base):
    __tablename__ = "verification_reviews"

    id = Column(Integer, primary_key=True, index=True)
    evidence_id = Column(Integer, ForeignKey("evidence.id", ondelete="CASCADE"), nullable=False)
    verifier_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    decision = Column(String(50), nullable=False)  # "verified", "rejected", "info_requested"
    remarks = Column(Text, default="")
    reviewed_at = Column(DateTime, default=utc_now, nullable=False)

    # Relationships
    evidence = relationship("Evidence", back_populates="reviews")
    verifier = relationship("User", back_populates="verification_reviews")


class Experience(Base):
    __tablename__ = "experience"

    id = Column(Integer, primary_key=True, index=True)
    worker_id = Column(Integer, ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False)
    job_title = Column(String(150), nullable=False)
    organization = Column(String(150), nullable=False)
    start_date = Column(String(50), nullable=False)
    end_date = Column(String(50), nullable=True)
    is_current = Column(Boolean, default=False)
    description = Column(Text, default="")
    created_at = Column(DateTime, default=utc_now, nullable=False)

    # Relationships
    worker = relationship("WorkerProfile", back_populates="experiences")


class SavedProfile(Base):
    __tablename__ = "saved_profiles"

    id = Column(Integer, primary_key=True, index=True)
    employer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    worker_id = Column(Integer, ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False)
    notes = Column(Text, default="")
    created_at = Column(DateTime, default=utc_now, nullable=False)

    __table_args__ = (
        UniqueConstraint("employer_id", "worker_id", name="uq_employer_worker_save"),
    )

    # Relationships
    employer = relationship("User", back_populates="saved_profiles")
    worker = relationship("WorkerProfile", back_populates="saved_by_employers")


class JobOrder(Base):
    __tablename__ = "job_orders"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    worker_id = Column(Integer, ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    trade = Column(String(100), default="General")
    customer_address = Column(String(255), default="")
    customer_phone = Column(String(50), default="")
    scheduled_date = Column(String(100), default="")
    status = Column(String(50), default="assigned", nullable=False)  # "assigned", "photos_submitted", "completed", "cancelled"
    worker_notes = Column(Text, default="")
    completion_notes = Column(Text, default="")
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utc_now, nullable=False)

    # Relationships
    customer = relationship("User", foreign_keys=[customer_id])
    worker = relationship("WorkerProfile", foreign_keys=[worker_id], back_populates="job_orders")
    photos = relationship("JobPhoto", back_populates="job", cascade="all, delete-orphan", order_by="desc(JobPhoto.uploaded_at)")


class JobPhoto(Base):
    __tablename__ = "job_photos"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("job_orders.id", ondelete="CASCADE"), nullable=False)
    photo_url = Column(String(500), nullable=False)
    caption = Column(String(255), default="")
    uploaded_at = Column(DateTime, default=utc_now, nullable=False)

    # Relationships
    job = relationship("JobOrder", back_populates="photos")

