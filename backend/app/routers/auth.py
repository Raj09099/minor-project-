from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User, WorkerProfile
from ..schemas import UserRegister, UserLogin, UserOut, Token
from ..auth import hash_password, verify_password, create_access_token
from ..dependencies import get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    # Check if email is already taken
    existing_user = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists.",
        )
    
    role = payload.role.lower()
    # Security requirement: Verifiers cannot gain instantaneous verifier privileges simply by selecting role
    # Verifier accounts must be approved/provisioned by authorized administrator
    account_status = "pending_approval" if role == "verifier" else "active"

    user = User(
        full_name=payload.full_name.strip(),
        email=payload.email.lower().strip(),
        password_hash=hash_password(payload.password),
        role=role,
        account_status=account_status,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # If worker, initialize profile
    if role == "worker":
        profile = WorkerProfile(
            user_id=user.id,
            headline="",
            bio="",
            location="",
            contact_email=user.email,
            contact_phone="",
            education="",
            profile_visibility="public",
            profile_photo="",
        )
        db.add(profile)
        db.commit()

    message = "Registration successful. You can now log in."
    if role == "verifier":
        message = "Verifier registration submitted. Your account is pending administrator approval before access is granted."

    return {
        "success": True,
        "message": message,
        "user": UserOut.model_validate(user),
    }


@router.post("/login", response_model=Token)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    
    if user.account_status == "suspended":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been suspended. Please contact support.",
        )
    
    if user.role == "verifier" and user.account_status == "pending_approval":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your verifier account is awaiting administrator approval. For demonstration, please use the pre-approved verifier account.",
        )
    
    # Create JWT
    token_data = {
        "sub": str(user.id),
        "email": user.email,
        "role": user.role,
        "name": user.full_name,
    }
    access_token = create_access_token(data=token_data)

    return Token(
        access_token=access_token,
        token_type="bearer",
        user=UserOut.model_validate(user),
    )


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


@router.post("/logout")
def logout(current_user: User = Depends(get_current_user)):
    return {"success": True, "message": "Successfully logged out."}


@router.delete("/me", status_code=status.HTTP_200_OK)
def delete_my_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db.delete(current_user)
    db.commit()
    return {"success": True, "message": "Your account and all associated profile data have been permanently deleted."}
