@echo off
REM ========================================================
REM SKILLLEDGER Production Deployment Script (Windows)
REM ========================================================

echo [SKILLLEDGER] Starting Deployment Pipeline...

REM Check if docker command exists
where docker >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Docker is not installed or not in PATH.
    pause
    exit /b 1
)

REM Copy .env if not exists
if not exist .env (
    echo [INFO] Creating .env from .env.example...
    copy .env.example .env >nul
)

echo [INFO] Building and launching containers with Docker Compose...
docker compose down --remove-orphans
docker compose build
docker compose up -d

echo [INFO] Container status:
docker compose ps

echo.
echo ========================================================
echo [SUCCESS] SKILLLEDGER is live!
echo Frontend UI:      http://localhost (or http://localhost:5173)
echo Backend Swagger:  http://localhost:8000/docs
echo Health Check:     http://localhost:8000/api/health
echo ========================================================

