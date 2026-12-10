# MedNexa setup

## Prerequisites

- Python 3.11+
- PostgreSQL (optional; SQLite is used for local development)
- Node.js 20+ (for the frontend)
- Docker Desktop (optional)

## Backend

```powershell
py -3.11 -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r backend\requirements.txt
cd backend
python -m app.seed
uvicorn app.main:app --reload --port 8000
```

FastAPI Swagger: http://localhost:8000/docs

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

## PostgreSQL

Set `DATABASE_URL` in `.env` to a `postgresql+psycopg://...` connection string. Without PostgreSQL configuration the application uses SQLite.

## Docker

```powershell
docker compose up --build
```
