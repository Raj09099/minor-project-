# ========================================================
# SKILLLEDGER All-in-One Production Dockerfile
# Combines React Frontend + FastAPI Backend in a Single Container
# Ideal for Render, Railway, Fly.io, Cloud Run & Free Tiers
# ========================================================

# --------------------------------------------------------
# Stage 1: Build Frontend Assets
# --------------------------------------------------------
FROM node:20-alpine AS frontend-builder
WORKDIR /build

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# --------------------------------------------------------
# Stage 2: Python Backend Runtime & Static Serving
# --------------------------------------------------------
FROM python:3.11-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app

WORKDIR /app

# Install runtime tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Install Python requirements
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy Backend application code
COPY backend/app/ ./app/

# Copy built frontend assets into container
COPY --from=frontend-builder /build/dist ./dist

# Create storage directory for local SQLite fallback and uploaded evidence
RUN mkdir -p /app/uploads/jobs && chmod -R 755 /app/uploads

# Expose container port (default 8000 or dynamic $PORT)
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:${PORT:-8000}/api/health || exit 1

# Launch production server supporting dynamic cloud port ($PORT)
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]

