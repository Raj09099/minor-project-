import os
from dataclasses import dataclass
from typing import Optional, Tuple
from urllib.parse import quote

import httpx

SUPABASE_REF_PREFIX = "supabase://"


class SupabaseNotConfiguredError(RuntimeError):
    """Raised when server-side Supabase credentials are missing."""


@dataclass(frozen=True)
class SupabaseConfig:
    url: str
    secret_key: str
    evidence_bucket: str = "evidence"
    jobs_bucket: str = "job-photos"

    @property
    def is_configured(self) -> bool:
        return bool(self.url and self.secret_key)


def get_supabase_config() -> SupabaseConfig:
    """Read Supabase configuration from backend environment variables."""
    return SupabaseConfig(
        url=(os.getenv("SUPABASE_URL") or "").strip().rstrip("/"),
        secret_key=(os.getenv("SUPABASE_SECRET_KEY") or "").strip(),
        evidence_bucket=(os.getenv("SUPABASE_EVIDENCE_BUCKET") or "evidence").strip(),
        jobs_bucket=(os.getenv("SUPABASE_JOBS_BUCKET") or "job-photos").strip(),
    )


def require_supabase_config() -> SupabaseConfig:
    """Return validated Supabase config or raise SupabaseNotConfiguredError."""
    config = get_supabase_config()
    missing = []
    if not config.url:
        missing.append("SUPABASE_URL")
    if not config.secret_key:
        missing.append("SUPABASE_SECRET_KEY")
    if missing:
        raise SupabaseNotConfiguredError(
            f"Supabase is not configured. Missing environment variable(s): {', '.join(missing)}."
        )
    return config


class SupabaseStorageClient:
    """
    Minimal server-side Supabase Storage REST client (lazy, no network on init).
    Uses SUPABASE_URL and SUPABASE_SECRET_KEY from backend environment only.
    """

    def __init__(self, config: Optional[SupabaseConfig] = None, timeout: float = 30.0):
        self._config = config
        self._timeout = timeout

    def _get_config(self) -> SupabaseConfig:
        config = self._config if self._config is not None else require_supabase_config()
        if not config.is_configured:
            raise SupabaseNotConfiguredError(
                "Supabase is not configured. Both SUPABASE_URL and SUPABASE_SECRET_KEY are required."
            )
        return config

    def _headers(self, config: SupabaseConfig, extra: Optional[dict] = None) -> dict:
        headers = {
            "apikey": config.secret_key,
            "Authorization": f"Bearer {config.secret_key}",
        }
        if extra:
            headers.update(extra)
        return headers

    def get_public_url(self, bucket: str, object_path: str) -> str:
        config = self._get_config()
        clean_path = object_path.lstrip("/")
        return f"{config.url}/storage/v1/object/public/{quote(bucket)}/{quote(clean_path, safe='/')}"

    def upload_bytes(
        self,
        bucket: str,
        object_path: str,
        data: bytes,
        content_type: str = "application/octet-stream",
        upsert: bool = False,
    ) -> dict:
        config = self._get_config()
        clean_path = object_path.lstrip("/")
        endpoint = f"{config.url}/storage/v1/object/{quote(bucket)}/{quote(clean_path, safe='/')}"
        headers = self._headers(
            config,
            {
                "Content-Type": content_type,
                "x-upsert": "true" if upsert else "false",
            },
        )
        with httpx.Client(timeout=self._timeout) as client:
            response = client.post(endpoint, content=data, headers=headers)
            response.raise_for_status()
            return response.json()

    def create_signed_url(self, bucket: str, object_path: str, expires_in: int = 3600) -> str:
        config = self._get_config()
        clean_path = object_path.lstrip("/")
        endpoint = f"{config.url}/storage/v1/object/sign/{quote(bucket)}/{quote(clean_path, safe='/')}"
        with httpx.Client(timeout=self._timeout) as client:
            response = client.post(endpoint, json={"expiresIn": expires_in}, headers=self._headers(config))
            response.raise_for_status()
            signed_path = response.json().get("signedURL", "")
            return f"{config.url}/storage/v1{signed_path}" if signed_path else ""

    def delete_object(self, bucket: str, object_path: str) -> None:
        config = self._get_config()
        clean_path = object_path.lstrip("/")
        endpoint = f"{config.url}/storage/v1/object/{quote(bucket)}/{quote(clean_path, safe='/')}"
        with httpx.Client(timeout=self._timeout) as client:
            response = client.delete(endpoint, headers=self._headers(config))
            response.raise_for_status()


def get_supabase_storage_client() -> SupabaseStorageClient:
    """Instantiate a server-side SupabaseStorageClient using env configuration."""
    return SupabaseStorageClient(config=require_supabase_config())


def is_supabase_storage_configured() -> bool:
    """Return True when both SUPABASE_URL and SUPABASE_SECRET_KEY are configured."""
    return get_supabase_config().is_configured


def build_supabase_storage_ref(bucket: str, object_path: str) -> str:
    """Encode a Supabase Storage object location as a provider-agnostic URI."""
    clean_bucket = bucket.strip().strip("/")
    clean_path = object_path.strip().lstrip("/")
    return f"{SUPABASE_REF_PREFIX}{clean_bucket}/{clean_path}"


def parse_supabase_storage_ref(file_path: str) -> Optional[Tuple[str, str]]:
    """Parse 'supabase://<bucket>/<object_path>' into (bucket, object_path), or None."""
    if not file_path or not file_path.startswith(SUPABASE_REF_PREFIX):
        return None
    remainder = file_path[len(SUPABASE_REF_PREFIX):]
    if "/" not in remainder:
        return None
    bucket, object_path = remainder.split("/", 1)
    if not bucket or not object_path:
        return None
    return bucket, object_path


def resolve_storage_url(file_path: str, expires_in: int = 3600) -> str:
    """
    Resolve a stored file path for client access:
    - 'supabase://<bucket>/<path>' -> short-lived signed URL when configured
    - local '/uploads/...' or external 'https://...' -> returned unchanged
    """
    parsed = parse_supabase_storage_ref(file_path)
    if not parsed:
        return file_path
    if not is_supabase_storage_configured():
        return file_path
    bucket, object_path = parsed
    try:
        return get_supabase_storage_client().create_signed_url(
            bucket, object_path, expires_in=expires_in
        ) or file_path
    except Exception:
        return file_path
