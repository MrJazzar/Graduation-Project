from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine, ensure_chat_history_schema
from app.models import *  # noqa: F401,F403
from app.api.v1.auth import router as auth_router
from app.api.v1.patients import router as patients_router
from app.api.v1.radiology import router as radiology_router
from app.api.v1.reports import router as reports_router
from app.api.v1.chat import router as chat_router
from app.api.v1.admin import router as admin_router
from app.api.v1.notifications import router as notifications_router
from app.api.v1.appointments import router as appointments_router
from app.core.config import get_settings

settings = get_settings()
app = FastAPI(title="MedNexa API", version="1.0.0", description="Mock-AI healthcare management platform")
app.add_middleware(CORSMiddleware, allow_origins=[settings.frontend_url, "http://localhost:3000"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

Base.metadata.create_all(bind=engine)
ensure_chat_history_schema(engine)

app.include_router(auth_router, prefix="/api/v1")
app.include_router(patients_router, prefix="/api/v1")
app.include_router(radiology_router, prefix="/api/v1")
app.include_router(reports_router, prefix="/api/v1")
app.include_router(chat_router, prefix="/api/v1")
app.include_router(admin_router, prefix="/api/v1")
app.include_router(notifications_router, prefix="/api/v1")
app.include_router(appointments_router, prefix="/api/v1")


@app.get("/health")
def health():
    return {"status": "ok", "ai_mode": "mock"}
