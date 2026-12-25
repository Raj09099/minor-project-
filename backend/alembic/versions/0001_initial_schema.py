"""Initial SKILLLEDGER schema (matches app/models.py).

Revision ID: 0001_initial_schema
Revises: None
Create Date: 2026-12-22
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=50), nullable=False),
        sa.Column("account_status", sa.String(length=50), nullable=False, server_default="active"),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_users_id", "users", ["id"])
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "worker_profiles",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("headline", sa.String(length=255), server_default=""),
        sa.Column("bio", sa.Text(), server_default=""),
        sa.Column("location", sa.String(length=150), server_default=""),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("hourly_rate", sa.String(length=50), server_default="₹500 - ₹750 / hr"),
        sa.Column("availability_status", sa.String(length=50), server_default="available_now"),
        sa.Column("contact_email", sa.String(length=255), server_default=""),
        sa.Column("contact_phone", sa.String(length=50), server_default=""),
        sa.Column("education", sa.Text(), server_default=""),
        sa.Column("profile_visibility", sa.String(length=50), nullable=False, server_default="public"),
        sa.Column("profile_photo", sa.String(length=255), server_default=""),
        sa.Column("verification_status", sa.String(length=50), nullable=False, server_default="unsubmitted"),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_worker_profiles_id", "worker_profiles", ["id"])

    op.create_table(
        "skills",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("worker_id", sa.Integer(), sa.ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False),
        sa.Column("skill_name", sa.String(length=100), nullable=False),
        sa.Column("category", sa.String(length=100), nullable=False),
        sa.Column("description", sa.Text(), server_default=""),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_skills_id", "skills", ["id"])

    op.create_table(
        "evidence",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("worker_id", sa.Integer(), sa.ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False),
        sa.Column("skill_id", sa.Integer(), sa.ForeignKey("skills.id", ondelete="CASCADE"), nullable=False),
        sa.Column("file_path", sa.String(length=500), nullable=False),
        sa.Column("file_name", sa.String(length=255), nullable=False),
        sa.Column("file_type", sa.String(length=100), nullable=False),
        sa.Column("file_size", sa.Integer(), server_default="0"),
        sa.Column("description", sa.Text(), server_default=""),
        sa.Column("status", sa.String(length=50), nullable=False, server_default="pending"),
        sa.Column("submitted_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_evidence_id", "evidence", ["id"])

    op.create_table(
        "verification_reviews",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("evidence_id", sa.Integer(), sa.ForeignKey("evidence.id", ondelete="CASCADE"), nullable=False),
        sa.Column("verifier_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("decision", sa.String(length=50), nullable=False),
        sa.Column("remarks", sa.Text(), server_default=""),
        sa.Column("reviewed_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_verification_reviews_id", "verification_reviews", ["id"])

    op.create_table(
        "experience",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("worker_id", sa.Integer(), sa.ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False),
        sa.Column("job_title", sa.String(length=150), nullable=False),
        sa.Column("organization", sa.String(length=150), nullable=False),
        sa.Column("start_date", sa.String(length=50), nullable=False),
        sa.Column("end_date", sa.String(length=50), nullable=True),
        sa.Column("is_current", sa.Boolean(), server_default=sa.false()),
        sa.Column("description", sa.Text(), server_default=""),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_experience_id", "experience", ["id"])

    op.create_table(
        "saved_profiles",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("employer_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("worker_id", sa.Integer(), sa.ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False),
        sa.Column("notes", sa.Text(), server_default=""),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("employer_id", "worker_id", name="uq_employer_worker_save"),
    )
    op.create_index("ix_saved_profiles_id", "saved_profiles", ["id"])

    op.create_table(
        "job_orders",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("customer_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("worker_id", sa.Integer(), sa.ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("trade", sa.String(length=100), server_default="General"),
        sa.Column("customer_address", sa.String(length=255), server_default=""),
        sa.Column("customer_phone", sa.String(length=50), server_default=""),
        sa.Column("scheduled_date", sa.String(length=100), server_default=""),
        sa.Column("status", sa.String(length=50), nullable=False, server_default="assigned"),
        sa.Column("worker_notes", sa.Text(), server_default=""),
        sa.Column("completion_notes", sa.Text(), server_default=""),
        sa.Column("completed_at", sa.DateTime(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_job_orders_id", "job_orders", ["id"])

    op.create_table(
        "job_photos",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("job_id", sa.Integer(), sa.ForeignKey("job_orders.id", ondelete="CASCADE"), nullable=False),
        sa.Column("photo_url", sa.String(length=500), nullable=False),
        sa.Column("caption", sa.String(length=255), server_default=""),
        sa.Column("uploaded_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_job_photos_id", "job_photos", ["id"])


def downgrade() -> None:
    op.drop_index("ix_job_photos_id", table_name="job_photos")
    op.drop_table("job_photos")

    op.drop_index("ix_job_orders_id", table_name="job_orders")
    op.drop_table("job_orders")

    op.drop_index("ix_saved_profiles_id", table_name="saved_profiles")
    op.drop_table("saved_profiles")

    op.drop_index("ix_experience_id", table_name="experience")
    op.drop_table("experience")

    op.drop_index("ix_verification_reviews_id", table_name="verification_reviews")
    op.drop_table("verification_reviews")

    op.drop_index("ix_evidence_id", table_name="evidence")
    op.drop_table("evidence")

    op.drop_index("ix_skills_id", table_name="skills")
    op.drop_table("skills")

    op.drop_index("ix_worker_profiles_id", table_name="worker_profiles")
    op.drop_table("worker_profiles")

    op.drop_index("ix_users_email", table_name="users")
    op.drop_index("ix_users_id", table_name="users")
    op.drop_table("users")
