import os
import secrets
import warnings
from datetime import datetime, timedelta, timezone
from typing import Optional
import bcrypt
import jwt

_APP_ENV = (os.getenv("ENVIRONMENT") or os.getenv("APP_ENV") or os.getenv("ENV") or "development").strip().lower()
_ENV_SECRET_KEY = (os.getenv("JWT_SECRET_KEY") or os.getenv("SECRET_KEY") or "").strip()

if not _ENV_SECRET_KEY:
    if _APP_ENV in ("production", "prod", "staging"):
        raise RuntimeError(
            "JWT_SECRET_KEY or SECRET_KEY environment variable must be set when running in production/staging."
        )
    warnings.warn(
        "JWT_SECRET_KEY/SECRET_KEY is not set; generating an ephemeral secret key for this development process. "
        "Tokens will reset on restart.",
        RuntimeWarning,
    )
    SECRET_KEY = secrets.token_urlsafe(32)
else:
    SECRET_KEY = _ENV_SECRET_KEY
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", str(60 * 24)))  # 24 hours

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.PyJWTError:
        return None
