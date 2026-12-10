from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ActivityLog, DoctorDismissal, DoctorProfile, ImagingStudy, Report, User, UserRole
from app.schemas import AdminUserUpdate
from app.api.dependencies import require_role

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/statistics")
def statistics(db: Session = Depends(get_db), _: User = Depends(require_role(UserRole.admin))):
    total_users = db.scalar(select(func.count(User.id))) or 0
    doctors = db.scalar(select(func.count(User.id)).where(User.role == UserRole.doctor)) or 0
    patients = db.scalar(select(func.count(User.id)).where(User.role == UserRole.patient)) or 0
    studies = db.scalar(select(func.count(ImagingStudy.id))) or 0
    reports = db.scalar(select(func.count(Report.id))) or 0
    return {"total_users": total_users, "total_doctors": doctors, "total_patients": patients, "total_studies": studies, "total_reports": reports}


@router.get("/users")
def users(db: Session = Depends(get_db), _: User = Depends(require_role(UserRole.admin))):
    items = db.execute(
        select(User, DoctorProfile.specialization, DoctorDismissal.doctor_id)
        .outerjoin(DoctorProfile, DoctorProfile.user_id == User.id)
        .outerjoin(DoctorDismissal, DoctorDismissal.doctor_id == User.id)
        .order_by(User.created_at.desc())
    ).all()
    return [
        {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role.value,
            "is_active": user.is_active,
            "specialization": specialization,
            "is_dismissed": dismissed_id is not None,
            "created_at": user.created_at,
        }
        for user, specialization, dismissed_id in items
    ]


@router.put("/users/{user_id}")
def update_user(user_id: int, payload: AdminUserUpdate, db: Session = Depends(get_db), _: User = Depends(require_role(UserRole.admin))):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404)
    dismissal = db.get(DoctorDismissal, user.id)
    if payload.is_active is not None:
        if payload.is_active and dismissal:
            raise HTTPException(409, "Reinstate the dismissed doctor before activating access")
        user.is_active = payload.is_active
    if payload.role is not None:
        user.role = UserRole(payload.role)
        if user.role != UserRole.doctor and dismissal:
            db.delete(dismissal)
            dismissal = None
    profile = db.scalar(select(DoctorProfile).where(DoctorProfile.user_id == user.id))
    if user.role == UserRole.doctor and profile is None:
        profile = DoctorProfile(
            user_id=user.id,
            specialization="General Medicine",
            license_number=f"UNASSIGNED-{user.id}",
        )
        db.add(profile)
    if payload.specialization is not None:
        if user.role != UserRole.doctor:
            raise HTTPException(400, "Specialization can only be set for doctors")
        if profile is None:
            raise HTTPException(400, "Doctor profile is unavailable")
        profile.specialization = payload.specialization
    if payload.dismissed is not None:
        if user.role != UserRole.doctor:
            raise HTTPException(400, "Only doctors can be dismissed or reinstated")
        if payload.dismissed:
            if dismissal is None:
                db.add(DoctorDismissal(doctor_id=user.id))
            user.is_active = False
        else:
            if dismissal is not None:
                db.delete(dismissal)
            user.is_active = True
    db.commit()
    dismissal = db.get(DoctorDismissal, user.id)
    return {
        "id": user.id,
        "role": user.role.value,
        "is_active": user.is_active,
        "specialization": profile.specialization if profile else None,
        "is_dismissed": dismissal is not None,
    }


@router.get("/activity")
def activity(db: Session = Depends(get_db), _: User = Depends(require_role(UserRole.admin))):
    logs = db.scalars(select(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(50)).all()
    return [{"id": l.id, "action": l.action, "details": l.details, "created_at": l.created_at} for l in logs]
