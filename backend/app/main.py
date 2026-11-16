import os
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from .database import engine, Base, UPLOADS_DIR
from .seed_data import seed_database
from .routers import auth, workers, skills, evidence, verification, employers, experience, jobs

# Create DB tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SKILLLEDGER Platform API",
    description="Verified Skilled Trades and Digital Work Ledger Platform",
    version="1.0.0"
)

# CORS configuration
origins_env = os.getenv("ALLOWED_ORIGINS", "*")
if origins_env == "*":
    # Allows any origin (Vercel, Render, Railway, localhost) with Authorization headers
    app.add_middleware(
        CORSMiddleware,
        allow_origin_regex=r"^https?://.*",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["*"],
    )
else:
    allowed_list = [origin.strip() for origin in origins_env.split(",") if origin.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["*"],
    )

# Serve uploaded evidence files
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

# Include API Routers
app.include_router(auth.router)
app.include_router(workers.router)
app.include_router(skills.router)
app.include_router(evidence.router)
app.include_router(verification.router)
app.include_router(employers.router)
app.include_router(experience.router)
app.include_router(jobs.router)

@app.on_event("startup")
def on_startup():
    # Automatically ensure tables and demo dataset exist
    seed_database()

@app.get("/api/health")
def health_check():
    return {"status": "healthy"}

# Serve built frontend if available (for single-container/production deployments)
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "dist"
if not FRONTEND_DIST.exists():
    FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"

if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="static-assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path.startswith("uploads/") or full_path in ("docs", "redoc", "openapi.json"):
            raise HTTPException(status_code=404, detail="Not Found")
        file_path = FRONTEND_DIST / full_path
        if file_path.is_file():
            return FileResponse(file_path)
        index_file = FRONTEND_DIST / "index.html"
        if index_file.is_file():
            return FileResponse(index_file)
        raise HTTPException(status_code=404, detail="Frontend file not found.")
else:
    @app.get("/")
    def root():
        return {
            "platform": "SKILLLEDGER",
            "status": "online",
            "version": "1.0.0",
            "docs": "/docs"
        }
