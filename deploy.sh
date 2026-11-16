#!/usr/bin/env bash
# ========================================================
# SKILLLEDGER Production Deployment Script (Linux / macOS)
# ========================================================
set -e

echo "🚀 [SKILLLEDGER] Starting Deployment Pipeline..."

# 1. Check Docker and Docker Compose
if ! command -v docker &> /dev/null; then
    echo "❌ Error: Docker is not installed or not in PATH."
    exit 1
fi

# 2. Check if .env exists, if not copy from .env.example
if [ ! -f .env ]; then
    echo "⚙️ Creating .env from .env.example..."
    cp .env.example .env
fi

# 3. Build & start containers in detached mode
echo "📦 Building and starting Docker containers..."
docker compose down --remove-orphans || true
docker compose build --no-cache
docker compose up -d

echo "⏳ Waiting for backend health check..."
sleep 5

# 4. Check backend status
docker compose ps

echo "✅ [SKILLLEDGER] Deployment successfully initialized!"
echo "🌐 Frontend URL: http://localhost (or http://localhost:5173)"
echo "📡 Backend API Docs: http://localhost:8000/docs"
echo "🩺 API Health Check: http://localhost:8000/api/health"

