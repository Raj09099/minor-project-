from typing import List, Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from .database import get_db
from .models import User, WorkerProfile, Skill, Evidence
from .auth import decode_access_token

security = HTTPBearer(auto_error=False)

def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = credentials.credentials
    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if user.account_status == "suspended":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account has been suspended.",
        )
    
    return user


def get_optional_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
) -> Optional[User]:
    if not credentials:
        return None
    try:
        token = credentials.credentials
        payload = decode_access_token(token)
        if not payload or "sub" not in payload:
            return None
        user_id = payload.get("sub")
        user = db.query(User).filter(User.id == int(user_id)).first()
        if user and user.account_status != "suspended":
            return user
    except Exception:
        return None
    return None


def get_current_active_user(user: User = Depends(get_current_user)) -> User:
    return user


def require_roles(allowed_roles: List[str]):
    def role_checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Requires one of roles: {', '.join(allowed_roles)}.",
            )
        return user
    return role_checker


def require_worker(user: User = Depends(require_roles(["worker"]))) -> User:
    return user


def require_verifier(user: User = Depends(require_roles(["verifier"]))) -> User:
    if user.account_status == "pending_approval":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your verifier account is awaiting administrator provisioning and approval.",
        )
    return user


def require_employer(user: User = Depends(require_roles(["employer", "customer"]))) -> User:
    return user


require_customer = require_employer


def calculate_skill_status(skill: Skill) -> str:
    """
    Derives verification status from associated evidence items according to business rules:
    - If at least one evidence submission is 'verified', skill is 'verified'.
    - If there is a submission 'under_review' or 'pending', status is 'pending'.
    - If there is an 'info_requested', status is 'info_requested'.
    - If there is a 'rejected' submission and nothing verified, status is 'rejected'.
    - Otherwise 'unreviewed'.
    """
    if not skill.evidence_items:
        return "unreviewed"
    
    statuses = [e.status for e in skill.evidence_items]
    if "verified" in statuses:
        return "verified"
    if "under_review" in statuses or "pending" in statuses:
        return "pending"
    if "info_requested" in statuses:
        return "info_requested"
    if "rejected" in statuses:
        return "rejected"
    return "unreviewed"
