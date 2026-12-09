# CareerConnect AI

**Discover Talent. Unlock Opportunities.**

CareerConnect AI is a full-stack, AI-powered recruitment and career intelligence platform built with **React + TypeScript + Tailwind CSS + Framer Motion + GSAP + React Three Fiber + Recharts** on the frontend and **Python FastAPI + MongoDB + JWT + Hybrid AI/NLP** on the backend.

## Architecture

- `backend/` — FastAPI + PyMongo (`AsyncMongoClient`) + Argon2 + PyJWT + Hybrid AI Engine (`google-genai` Gemini 3.8 Flash when `GEMINI_API_KEY` is configured, with a full deterministic TF-IDF & skill-graph NLP fallback).
- `frontend/` — Vite + React 18 + TypeScript + Tailwind CSS + Framer Motion + GSAP ScrollTrigger + React Three Fiber 3D network visualization + Recharts analytics.

## Running Locally

### 1. Backend (FastAPI + MongoDB)
Ensure MongoDB is running on `mongodb://localhost:27017` (or set `MONGODB_URI` in `backend/.env`):

```powershell
cd backend
python -m uvicorn app.main:app --reload --port 8001
```

API docs are available at `http://127.0.0.1:8001/docs`.

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Seeded Demo Accounts (Password: `Career@2026`)

- **Student**: `student@careerconnect.ai`
- **Recruiter**: `recruiter@careerconnect.ai`
- **Admin**: `admin@careerconnect.ai`
