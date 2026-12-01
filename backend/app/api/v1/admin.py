from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ActivityLog, ImagingStudy, Report, User, UserRole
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
    items = db.scalars(select(User).order_by(User.created_at.desc())).all()
    return [{"id": u.id, "full_name": u.full_name, "email": u.email, "role": u.role.value, "is_active": u.is_active, "created_at": u.created_at} for u in items]


@router.put("/users/{user_id}")
def update_user(user_id: int, is_active: bool | None = None, role: str | None = None, db: Session = Depends(get_db), _: User = Depends(require_role(UserRole.admin))):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404)
    if is_active is not None:
        user.is_active = is_active
    if role:
        try:
            user.role = UserRole(role)
        except ValueError:
            raise HTTPException(400, "Invalid role")
    db.commit()
    return {"id": user.id, "role": user.role.value, "is_active": user.is_active}


@router.get("/activity")
def activity(db: Session = Depends(get_db), _: User = Depends(require_role(UserRole.admin))):
    logs = db.scalars(select(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(50)).all()
    return [{"id": l.id, "action": l.action, "details": l.details, "created_at": l.created_at} for l in logs]
