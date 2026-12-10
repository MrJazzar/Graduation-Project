import base64
import binascii
from datetime import date, datetime, time
from typing import Literal
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

MAX_DOCTOR_CHAT_IMAGE_BYTES = 5 * 1024 * 1024
MAX_DOCTOR_CHAT_IMAGE_BASE64_CHARS = 4 * ((MAX_DOCTOR_CHAT_IMAGE_BYTES + 2) // 3)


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


class AdminUserUpdate(BaseModel):
    is_active: bool | None = None
    role: Literal["admin", "doctor", "doctor_assistant", "patient"] | None = None
    specialization: str | None = Field(default=None, min_length=2, max_length=120)
    dismissed: bool | None = None


class DoctorScheduleUpdate(BaseModel):
    weekly_hours: dict[str, dict[str, str] | None]
    slot_minutes: int = Field(default=30, ge=15, le=120)

    @field_validator("weekly_hours")
    @classmethod
    def validate_weekly_hours(cls, weekly_hours: dict[str, dict[str, str] | None]):
        valid_days = {"monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"}
        if set(weekly_hours) != valid_days:
            raise ValueError("Provide working hours for every day of the week")
        for day, hours in weekly_hours.items():
            if hours is None:
                continue
            if set(hours) != {"start", "end"}:
                raise ValueError(f"{day} must include start and end times")
            try:
                start = time.fromisoformat(hours["start"])
                end = time.fromisoformat(hours["end"])
            except ValueError as error:
                raise ValueError(f"{day} has an invalid time") from error
            if start.tzinfo is not None or end.tzinfo is not None or start.second or end.second:
                raise ValueError(f"{day} times must use local hour-and-minute precision")
            if start >= end:
                raise ValueError(f"{day} must end after it starts")
            hours["start"] = start.strftime("%H:%M")
            hours["end"] = end.strftime("%H:%M")
        return weekly_hours


class AppointmentCreate(BaseModel):
    doctor_id: int
    appointment_date: date
    start_time: time

    @field_validator("start_time")
    @classmethod
    def validate_start_time(cls, start_time: time):
        if start_time.tzinfo is not None or start_time.second or start_time.microsecond:
            raise ValueError("Appointment times must use local hour-and-minute precision")
        return start_time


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


class DoctorChatRequest(ChatRequest):
    patient_id: int | None = None
    image_base64: str | None = Field(default=None, max_length=MAX_DOCTOR_CHAT_IMAGE_BASE64_CHARS)
    image_mime: Literal["image/jpeg", "image/png", "image/webp"] | None = None

    @model_validator(mode="after")
    def validate_image(self):
        if (self.image_base64 is None) != (self.image_mime is None):
            raise ValueError("image_base64 and image_mime must be provided together")
        if self.image_base64 is None:
            return self

        try:
            image_data = base64.b64decode(self.image_base64, validate=True)
        except (binascii.Error, ValueError) as error:
            raise ValueError("image_base64 must contain valid base64 data") from error

        if len(image_data) > MAX_DOCTOR_CHAT_IMAGE_BYTES:
            raise ValueError("Image must be 5 MB or smaller")

        valid_signature = (
            self.image_mime == "image/jpeg" and image_data.startswith(b"\xff\xd8\xff")
        ) or (
            self.image_mime == "image/png" and image_data.startswith(b"\x89PNG\r\n\x1a\n")
        ) or (
            self.image_mime == "image/webp"
            and len(image_data) >= 12
            and image_data[:4] == b"RIFF"
            and image_data[8:12] == b"WEBP"
        )
        if not valid_signature:
            raise ValueError("Image content does not match image_mime")
        return self


class ChatResponse(BaseModel):
    answer: str
    sources: list[dict]
    conversation_id: int
    is_mock: bool
