# SKILLLEDGER — Verified Skilled Trades & Digital Work Ledger

A full-stack platform connecting customers and employers with verified local skilled workers (electricians, plumbers, carpenters, welders, HVAC technicians, mechanics, and painters).

## Tech Stack

- **Frontend:** React 18, Vite 5, React Router 6, Lucide Icons, Vanilla CSS Design System
- **Backend:** FastAPI (Python 3.11+ / 3.12), SQLAlchemy 2.0, Pydantic v2, PyJWT, bcrypt, Uvicorn / Gunicorn
- **Database:** Supabase PostgreSQL (via `DATABASE_URL` + Alembic migrations) with SQLite fallback (`backend/skillproof.db`) for isolated local/offline tests
- **Storage:** Supabase Storage REST API (private `evidence` and `job-photos` buckets with short-lived signed URLs) with local `backend/uploads/` fallback when unconfigured
- **Deployment / Runtime:** Uvicorn + Vite locally; Docker / Docker Compose, Nginx, Render, Railway, or Vercel

> **Legacy Compatibility Note:** The default SQLite database filename (`skillproof.db`), demo email domain (`@skillproof.demo`), and `localStorage` fallback keys (`skillproof_token`, `skillproof_user`, `skillproof_theme`) are preserved intentionally so existing demo setups and sessions continue working without migration.

## Roles & Core Flows

- **Worker:** Register/login, manage profile & privacy visibility (`public`, `employers_only`, `private`), add skills and work experience, upload/resubmit skill evidence (`10 MB` max; `.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.doc`, `.docx`), receive job orders, and submit proof-of-work photos (`.jpg`, `.jpeg`, `.png`, `.webp`, `10 MB` max).
- **Verifier:** Review pending worker evidence submissions (`verified`, `rejected`, `info_requested` with audit remarks) and approve/reject worker verification status. Publicly self-registered verifier accounts are created in `pending_approval` status and require administrator approval before signing in.
- **Customer / Employer:** Search and filter skilled workers by trade, keyword, location, distance (Haversine proximity), and verification status; shortlist/save profiles; assign job orders; review submitted proof photos; and mark jobs complete.

## Security & Privacy Highlights

- **JWT Secret Enforcement:** Set `JWT_SECRET_KEY` or `SECRET_KEY` in environment. Non-development environments (`ENVIRONMENT=production` / `staging` / `prod`) fail loudly if unset; local dev uses an ephemeral generated secret.
- **CORS:** Explicit origin allowlist via `ALLOWED_ORIGINS`. Wildcard origins are never combined with `allow_credentials=True`.
- **Upload Hardening:** Evidence and job photo uploads validate file extensions, non-empty content, and `10 MB` max size, storing files under UUID-based safe filenames.
- **Privacy & Badge Gating:** `profile_visibility` (`public`, `employers_only`, `private`) is enforced across worker profiles, directory search, skills, and evidence endpoints. Missing `verification_status` defaults to `unsubmitted`, and the public `"SkillLedger Verified Professional"` badge renders only when `verification_status === 'verified'`.

## Demo Seed Accounts

Seeding runs automatically on FastAPI startup via `app/seed_data.py` (password: `password123` for all demo accounts):

| Role | Email |
| :--- | :--- |
| Verifier (active) | `verifier@skillproof.demo` |
| Employer / Customer | `employer@skillproof.demo` |
| Worker (Electrician) | `worker@skillproof.demo` |
| Worker (Plumber) | `david.plumber@skillproof.demo` |
| Worker (Welder) | `elena.welder@skillproof.demo` |

*(Additional demo workers for carpentry, HVAC, plumbing, electrical, and automotive trades are also seeded.)*

## Local Development Commands

### Backend (FastAPI)
```powershell
cd backend
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- Health check: `http://127.0.0.1:8000/api/health`
- Swagger API docs: `http://127.0.0.1:8000/docs`

### Frontend (React + Vite)
```powershell
cd frontend
npm run dev
```
- Web app: `http://localhost:5173`

### Tests & Build
```powershell
# Backend tests (uploads isolated to pytest tmp_path)
cd backend
python -m pytest -v

# Frontend production build
cd frontend
npm run build
```

### Docker Compose
```powershell
docker compose up -d --build
```

## Planned / Future Scope

- **QR Code Profile Sharing:** Not yet implemented in the current codebase. Planned for a future release to encode shareable `/profile/:id` verification links.
- **Admin Approval Panel:** UI/API for managing `pending_approval` verifier accounts (currently requires direct DB update).
- **Authenticated Private File Delivery:** Serving uploaded evidence files through an authenticated endpoint with ownership/visibility checks.
- **Alembic Migrations:** Replace the lightweight SQLite column check helper with versioned database migrations.
