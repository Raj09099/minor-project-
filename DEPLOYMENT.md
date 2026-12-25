# 🚀 SKILLLEDGER Platform - Complete Deployment Guide

This project is a full-stack verified workforce platform featuring:
- **Backend:** FastAPI (Python 3.11+ / 3.12), SQLAlchemy, JWT Authentication, Uvicorn/Gunicorn.
- **Frontend:** React 18, Vite, Lucide Icons, Vanilla CSS Design System.
- **Data & Storage:** SQLite / PostgreSQL, persistent `/uploads` volume for certificates, licenses, and inspection photos.

---

## 📁 Deployment Files Included

| File | Purpose |
| :--- | :--- |
| `docker-compose.yml` | Multi-container stack (FastAPI backend + Nginx React frontend + persistent storage) |
| `Dockerfile` (Root) | All-in-One single container (React build + FastAPI API + Static files on a single port) |
| `backend/Dockerfile` | Dedicated backend container image |
| `frontend/Dockerfile` | Dedicated frontend container image with Nginx Alpine |
| `frontend/nginx.conf` | Production Nginx reverse proxy configuration (`/api`, `/uploads`, SPA fallback) |
| `frontend/vercel.json` | Configuration for deploying frontend to Vercel |
| `render.yaml` | 1-Click Blueprint for Render.com web services |
| `railway.json` | Configuration for Railway.app deployments |
| `Procfile` | Launch configuration for Heroku, Dokku, and PaaS hosts |
| `deploy.sh` / `deploy.bat` | One-click build and launch script for Linux/macOS and Windows |
| `.env.example` | Environment variable specifications |

---

## Option 1: Docker Compose (Recommended for VPS, Local, & AWS/DigitalOcean)

Docker Compose runs the backend and frontend in isolated containers connected by an internal network with persistent storage.

### Quick Start:
```bash
# 1. Clone repository & navigate to directory
cd Minor

# 2. Copy environment file
cp .env.example .env

# 3. Launch stack
docker compose up -d --build
```
*(On Windows, you can double-click or run `deploy.bat`)*

### Access Endpoints:
- **Web App (Frontend):** `http://localhost` (or `http://localhost:5173`)
- **Backend API Docs:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/api/health`

### Managing Containers:
```bash
# View container logs
docker compose logs -f

# Stop all services
docker compose down

# Stop and delete all stored volumes
docker compose down -v
```

---

## Option 2: 1-Click Render.com Deployment (Free Tier Friendly)

Render can deploy the application as an **All-in-One Docker container** that serves both frontend and backend on a single web service.

### Step-by-Step:
1. Push this project to your GitHub or GitLab repository.
2. Sign in to [Render Dashboard](https://dashboard.render.com).
3. Click **New +** → **Blueprint**.
4. Connect your repository. Render will automatically detect `render.yaml`.
5. Click **Apply Blueprint**.
6. Render will build the React frontend, launch FastAPI, and assign a free HTTPS URL (`https://skillledger-platform.onrender.com`).

> [!WARNING]
> Render's `free` plan does not support persistent disks (`disk:` in `render.yaml`). Upgrade to a paid instance or configure an external PostgreSQL database and object storage for persistent production data.

*(Alternatively, create a **New Web Service** → select **Docker** → set Dockerfile path to `Dockerfile`)*

---

## Option 3: Railway.app Deployment

1. Sign in to [Railway.app](https://railway.app).
2. Click **New Project** → **Deploy from GitHub repo**.
3. Select this repository.
4. Railway will automatically pick up `Dockerfile` and `railway.json`.
5. Under **Variables**, add:
   - `DATABASE_URL`: `sqlite:////app/uploads/skillproof.db`
   - `SECRET_KEY`: `<Generate a random secure key>`
6. Under **Volumes**, mount a persistent volume at `/app/uploads` to persist uploaded evidence files and the database.
7. Click **Generate Domain** under Networking.

---

## Option 4: Decoupled Deployment (Vercel Frontend + Render Backend)

If you prefer hosting the React frontend on Vercel and the backend on Render/Railway/Fly.io:

### 1. Deploy Backend (Render / Railway / Fly.io):
- Deploy `backend/Dockerfile` as a Web Service.
- Set environment variables (`ENVIRONMENT=production`, `SECRET_KEY`, `DATABASE_URL`, `ALLOWED_ORIGINS=https://your-frontend.vercel.app`). Avoid `ALLOWED_ORIGINS=*` when credentials are required.
- Note your backend URL (e.g. `https://skillledger-api.onrender.com`).

### 2. Deploy Frontend (Vercel):
- Connect your repo on [Vercel](https://vercel.com).
- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variables:
  - `VITE_API_URL`: `https://skillledger-api.onrender.com`
- Click **Deploy**.

---

## Option 5: Production Linux VPS (Ubuntu 22.04 / 24.04 with Nginx & Systemd)

If deploying directly to a bare Linux server without Docker:

### 1. Install prerequisites:
```bash
sudo apt update && sudo apt install -y python3-pip python3-venv nginx certbot python3-certbot-nginx nodejs npm git
```

### 2. Set up Backend:
```bash
cd /var/www/skillledger/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 3. Create Systemd Service (`/etc/systemd/system/skillledger.service`):
```ini
[Unit]
Description=SKILLLEDGER FastAPI Backend
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/skillledger/backend
Environment="PATH=/var/www/skillledger/backend/venv/bin"
Environment="DATABASE_URL=sqlite:////var/www/skillledger/backend/skillproof.db"
Environment="SECRET_KEY=your-production-secret"
ExecStart=/var/www/skillledger/backend/venv/bin/gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker -b 127.0.0.1:8000

[Install]
WantedBy=multi-user.target
```
Start service:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now skillledger
```

### 4. Build Frontend:
```bash
cd /var/www/skillledger/frontend
npm ci
npm run build
```

### 5. Configure Nginx (`/etc/nginx/sites-available/skillledger`):
```nginx
server {
    server_name yourdomain.com;

    client_max_body_size 25M;

    root /var/www/skillledger/frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:8000/uploads/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```
Enable site & SSL:
```bash
sudo ln -s /etc/nginx/sites-available/skillledger /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
sudo certbot --nginx -d yourdomain.com
```

---

## 🔒 Security Best Practices for Production

1. **Change JWT Secret Key:** Always set `SECRET_KEY` (or `JWT_SECRET_KEY`) in production with a strong random 64-character token (non-dev environments refuse to start without it):
   ```bash
   python -c "import secrets; print(secrets.token_hex(32))"
   ```
2. **Persistent Storage:** Ensure `/app/uploads` is bound to a persistent volume (Docker volume, Render disk, or EBS volume) so worker evidence and uploaded images are never lost when containers redeploy.
3. **Database Migration to PostgreSQL:** For heavy production traffic, simply change `DATABASE_URL` to a PostgreSQL connection string (e.g. `postgresql://user:pass@host:5432/dbname`) — SQLAlchemy handles the rest automatically.

