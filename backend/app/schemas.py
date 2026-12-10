from datetime import date, datetime
from typing import Literal
from pydantic import BaseModel, EmailStr, Field


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    is_active: bool

    model_config = {"from_attributes": True}


class PatientCreate(BaseModel):
    full_name: str
    email: EmailStr
    password: str = "Patient@123"
    date_of_birth: date | None = None
    gender: str | None = None
    phone: str | None = None
    address: str | None = None
    assigned_doctor_id: int | None = None


class PatientUpdate(BaseModel):
    full_name: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    phone: str | None = None
    address: str | None = None
    assigned_doctor_id: int | None = None


class PatientResponse(BaseModel):
    id: int
    full_name: str
    email: str
    date_of_birth: date | None = None
    gender: str | None = None
    phone: str | None = None
    address: str | None = None
    assigned_doctor_id: int | None = None
    is_active: bool = True


class HistoryCreate(BaseModel):
    condition: str
    description: str


class RadiologyResultResponse(BaseModel):
    status: str
    prediction: str
    confidence: float
    findings: list[str]
    heatmap_url: str
    is_mock: bool


class ReportCreate(BaseModel):
    patient_id: int
    study_id: int | None = None
    title: str
    content: str
    is_ai_generated: bool = False


class ReportUpdate(BaseModel):
    title: str | None = None
    content: str | None = None
    status: str | None = None


class ChatRequest(BaseModel):
    conversation_id: int | None = None
    message: str = Field(min_length=1, max_length=4000)
    context: dict | None = None


class ChatResponse(BaseModel):
    answer: str
    sources: list[dict]
    conversation_id: int
    is_mock: bool
