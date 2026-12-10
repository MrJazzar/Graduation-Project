from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MedicalHistory, PatientProfile, User, UserRole
from app.schemas import HistoryCreate, PatientCreate, PatientResponse, PatientUpdate
from app.core.security import hash_password
from app.api.dependencies import require_role

router = APIRouter(prefix="/patients", tags=["patients"])


def profile_response(user: User, profile: PatientProfile | None) -> dict:
    return {
        "id": user.id, "full_name": user.full_name, "email": user.email,
        "date_of_birth": profile.date_of_birth if profile else None,
        "gender": profile.gender if profile else None,
        "phone": profile.phone if profile else None,
        "address": profile.address if profile else None,
        "assigned_doctor_id": profile.assigned_doctor_id if profile else None,
        "is_active": user.is_active,
    }


@router.get("", response_model=list[PatientResponse])
def list_patients(
    search: str = "", page: int = Query(1, ge=1),
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.admin, UserRole.doctor)),
):
    stmt = select(User).join(PatientProfile, PatientProfile.user_id == User.id).where(User.role == UserRole.patient)
    if search:
        stmt = stmt.where((User.full_name.ilike(f"%{search}%")) | (User.email.ilike(f"%{search}%")))
    if user.role == UserRole.doctor:
        stmt = stmt.join(PatientProfile, PatientProfile.user_id == User.id).where(PatientProfile.assigned_doctor_id == user.id)
    users = db.scalars(stmt.offset((page - 1) * 20).limit(20)).all()
    return [profile_response(item, db.scalar(select(PatientProfile).where(PatientProfile.user_id == item.id))) for item in users]


@router.post("", response_model=PatientResponse)
def create_patient(payload: PatientCreate, db: Session = Depends(get_db), _: User = Depends(require_role(UserRole.admin, UserRole.doctor))):
    if db.scalar(select(User).where(User.email == payload.email.lower())):
        raise HTTPException(409, "Email is already registered")
    user = User(full_name=payload.full_name, email=payload.email.lower(), hashed_password=hash_password(payload.password), role=UserRole.patient)
    db.add(user)
    db.flush()
    profile = PatientProfile(user_id=user.id, date_of_birth=payload.date_of_birth, gender=payload.gender, phone=payload.phone, address=payload.address, assigned_doctor_id=payload.assigned_doctor_id)
    db.add(profile)
    db.commit()
    db.refresh(user)
    return profile_response(user, profile)


@router.get("/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: int, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    patient = db.get(User, patient_id)
    if not patient or patient.role != UserRole.patient:
        raise HTTPException(404, "Patient not found")
    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient_id))
    if user.role == UserRole.patient and user.id != patient_id:
        raise HTTPException(403, "You can only view your own profile")
    if user.role == UserRole.doctor and (not profile or profile.assigned_doctor_id != user.id):
        raise HTTPException(403, "Patient is not assigned to you")
    return profile_response(patient, profile)


@router.put("/{patient_id}", response_model=PatientResponse)
def update_patient(patient_id: int, payload: PatientUpdate, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    patient = db.get(User, patient_id)
    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient_id))
    if not patient or not profile:
        raise HTTPException(404, "Patient not found")
    if user.role == UserRole.patient and user.id != patient_id:
        raise HTTPException(403, "You can only update your own profile")
    if user.role == UserRole.doctor and profile.assigned_doctor_id != user.id:
        raise HTTPException(403, "Patient is not assigned to you")
    if payload.full_name is not None:
        patient.full_name = payload.full_name
    for field in ("date_of_birth", "gender", "phone", "address", "assigned_doctor_id"):
        value = getattr(payload, field)
        if value is not None:
            setattr(profile, field, value)
    db.commit()
    db.refresh(patient)
    return profile_response(patient, profile)


@router.delete("/{patient_id}")
def delete_patient(patient_id: int, db: Session = Depends(get_db), _: User = Depends(require_role(UserRole.admin))):
    patient = db.get(User, patient_id)
    if not patient:
        raise HTTPException(404, "Patient not found")
    db.delete(patient)
    db.commit()
    return {"detail": "Patient deleted"}


@router.get("/{patient_id}/history")
def history(patient_id: int, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient_id))
    if not profile:
        raise HTTPException(404, "Patient not found")
    if user.role == UserRole.patient and user.id != patient_id:
        raise HTTPException(403)
    if user.role == UserRole.doctor and profile.assigned_doctor_id != user.id:
        raise HTTPException(403)
    records = db.scalars(select(MedicalHistory).where(MedicalHistory.patient_id == patient_id).order_by(MedicalHistory.recorded_at.desc())).all()
    return [{"id": r.id, "condition": r.condition, "description": r.description, "recorded_at": r.recorded_at} for r in records]


@router.post("/{patient_id}/history")
def create_history(patient_id: int, payload: HistoryCreate, db: Session = Depends(get_db), _: User = Depends(require_role(UserRole.admin, UserRole.doctor))):
    record = MedicalHistory(patient_id=patient_id, condition=payload.condition, description=payload.description)
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"id": record.id, "condition": record.condition, "description": record.description, "recorded_at": record.recorded_at}
