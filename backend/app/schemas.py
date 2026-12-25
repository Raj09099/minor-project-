from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

# --- Auth & User Schemas ---

class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6)
    confirm_password: str = Field(..., min_length=6)
    role: str = Field(..., description="worker, verifier, or employer")

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v, values):
        if "password" in values.data and v != values.data["password"]:
            raise ValueError("Passwords do not match")
        return v

    @field_validator("role")
    @classmethod
    def validate_role(cls, v):
        allowed = ["worker", "verifier", "employer", "customer"]
        if v.lower() not in allowed:
            raise ValueError(f"Role must be one of: {', '.join(allowed)}")
        return v.lower()


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    account_status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Experience Schemas ---

class ExperienceBase(BaseModel):
    job_title: str
    organization: str
    start_date: str
    end_date: Optional[str] = None
    is_current: bool = False
    description: Optional[str] = ""


class ExperienceCreate(ExperienceBase):
    pass


class ExperienceUpdate(ExperienceBase):
    pass


class ExperienceOut(ExperienceBase):
    id: int
    worker_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Verification Review Schemas ---

class VerificationReviewCreate(BaseModel):
    decision: str = Field(..., description="verified, rejected, info_requested")
    remarks: Optional[str] = ""

    @field_validator("decision")
    @classmethod
    def validate_decision(cls, v):
        allowed = ["verified", "rejected", "info_requested"]
        if v.lower() not in allowed:
            raise ValueError(f"Decision must be one of: {', '.join(allowed)}")
        return v.lower()


class VerificationReviewOut(BaseModel):
    id: int
    evidence_id: int
    verifier_id: int
    decision: str
    remarks: Optional[str]
    reviewed_at: datetime
    verifier_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# --- Evidence Schemas ---

class EvidenceOut(BaseModel):
    id: int
    worker_id: int
    skill_id: int
    skill_name: Optional[str] = None
    skill_category: Optional[str] = None
    file_path: str
    signed_url: Optional[str] = None
    file_name: str
    file_type: str
    file_size: int
    description: str
    status: str
    submitted_at: datetime
    updated_at: datetime
    worker_name: Optional[str] = None
    worker_headline: Optional[str] = None
    reviews: List[VerificationReviewOut] = []

    model_config = ConfigDict(from_attributes=True)


# --- Skill Schemas ---

class SkillBase(BaseModel):
    skill_name: str
    category: str
    description: Optional[str] = ""


class SkillCreate(SkillBase):
    pass


class SkillUpdate(SkillBase):
    pass


class SkillOut(SkillBase):
    id: int
    worker_id: int
    created_at: datetime
    status: str = "unreviewed"  # "verified", "pending", "rejected", "info_requested", "unreviewed"
    verified_evidence_count: int = 0
    total_evidence_count: int = 0

    model_config = ConfigDict(from_attributes=True)


# --- Worker Profile Schemas ---

class WorkerProfileUpdate(BaseModel):
    headline: Optional[str] = ""
    bio: Optional[str] = ""
    location: Optional[str] = ""
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    hourly_rate: Optional[str] = "₹500 - ₹750 / hr"
    availability_status: Optional[str] = "available_now"
    contact_email: Optional[str] = ""
    contact_phone: Optional[str] = ""
    education: Optional[str] = ""
    profile_visibility: Optional[str] = "public"
    profile_photo: Optional[str] = ""


class WorkerProfileOut(BaseModel):
    id: int
    user_id: int
    full_name: str
    headline: str
    bio: str
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    hourly_rate: Optional[str] = "₹500 - ₹750 / hr"
    availability_status: Optional[str] = "available_now"
    contact_email: Optional[str] = ""
    contact_phone: Optional[str] = ""
    education: str
    profile_visibility: str
    profile_photo: str
    created_at: datetime
    updated_at: datetime
    verification_status: str = "unsubmitted"  # "unsubmitted", "pending", "verified", "rejected"
    completed_works_count: int = 0
    active_works_count: int = 0
    skills: List[SkillOut] = []
    experiences: List[ExperienceOut] = []
    verified_skills_count: int = 0
    total_skills_count: int = 0
    pending_evidence_count: int = 0
    profile_completion_percentage: int = 0

    model_config = ConfigDict(from_attributes=True)


# --- Employer / Customer Worker Card & Directory Schemas ---

class EmployerSkillSummary(BaseModel):
    id: int
    skill_name: str
    category: str
    status: str


class EmployerWorkerCard(BaseModel):
    id: int
    user_id: int
    full_name: str
    headline: str
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    distance_km: Optional[float] = None
    hourly_rate: Optional[str] = "₹500 - ₹750 / hr"
    availability_status: Optional[str] = "available_now"
    verification_status: str = "verified"
    profile_photo: str
    bio_preview: str
    total_skills: int
    verified_skills_count: int
    skills: List[EmployerSkillSummary] = []
    years_experience_est: int = 0
    recent_job: Optional[str] = None
    contact_phone: Optional[str] = ""
    contact_email: Optional[str] = ""
    is_saved: bool = False

    model_config = ConfigDict(from_attributes=True)


class SavedProfileCreate(BaseModel):
    worker_id: int
    notes: Optional[str] = ""


class SavedProfileOut(BaseModel):
    id: int
    employer_id: int
    worker_id: int
    notes: Optional[str] = ""
    created_at: datetime
    worker: Optional[EmployerWorkerCard] = None

    model_config = ConfigDict(from_attributes=True)


# --- Job / Work Order Schemas ---

class JobPhotoOut(BaseModel):
    id: int
    job_id: int
    photo_url: str
    caption: Optional[str] = ""
    uploaded_at: datetime

    model_config = ConfigDict(from_attributes=True)


class JobOrderCreate(BaseModel):
    worker_id: int
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=5)
    trade: Optional[str] = "General"
    customer_address: Optional[str] = ""
    customer_phone: Optional[str] = ""
    scheduled_date: Optional[str] = ""


class JobPhotoUpload(BaseModel):
    photo_url: str
    caption: Optional[str] = ""
    notes: Optional[str] = ""


class JobCompleteRequest(BaseModel):
    completion_notes: Optional[str] = ""


class JobOrderOut(BaseModel):
    id: int
    customer_id: int
    customer_name: str
    customer_email: str
    customer_phone: Optional[str] = ""
    customer_address: Optional[str] = ""
    worker_id: int
    worker_name: str
    worker_headline: Optional[str] = ""
    worker_trade: Optional[str] = ""
    worker_phone: Optional[str] = ""
    worker_photo: Optional[str] = ""
    title: str
    description: str
    trade: str
    scheduled_date: Optional[str] = ""
    status: str  # "assigned", "photos_submitted", "completed", "cancelled"
    worker_notes: Optional[str] = ""
    completion_notes: Optional[str] = ""
    completed_at: Optional[datetime] = None
    created_at: datetime
    photos: List[JobPhotoOut] = []

    model_config = ConfigDict(from_attributes=True)


class WorkerVerificationStatusUpdate(BaseModel):
    status: str = Field(..., description="verified, rejected, pending")
    remarks: Optional[str] = ""

