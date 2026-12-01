from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Report, ReportStatus, User, UserRole
from app.schemas import ReportCreate, ReportUpdate
from app.api.dependencies import require_role

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("")
def list_reports(db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    stmt = select(Report).order_by(Report.created_at.desc())
    if user.role == UserRole.doctor:
        stmt = stmt.where(Report.doctor_id == user.id)
    elif user.role == UserRole.patient:
        stmt = stmt.where(Report.patient_id == user.id, Report.status == ReportStatus.approved)
    reports = db.scalars(stmt).all()
    return [{"id": r.id, "patient_id": r.patient_id, "doctor_id": r.doctor_id, "title": r.title, "content": r.content, "status": r.status.value, "is_ai_generated": r.is_ai_generated, "created_at": r.created_at, "approved_at": r.approved_at} for r in reports]


@router.post("")
def create_report(payload: ReportCreate, db: Session = Depends(get_db), doctor: User = Depends(require_role(UserRole.doctor))):
    report = Report(patient_id=payload.patient_id, doctor_id=doctor.id, study_id=payload.study_id, title=payload.title, content=payload.content, status=ReportStatus.draft if not payload.is_ai_generated else ReportStatus.pending, is_ai_generated=payload.is_ai_generated)
    db.add(report)
    db.commit()
    db.refresh(report)
    return {"id": report.id, "title": report.title, "status": report.status.value, "is_ai_generated": report.is_ai_generated}


@router.get("/{report_id}")
def get_report(report_id: int, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(404, "Report not found")
    if user.role == UserRole.doctor and report.doctor_id != user.id:
        raise HTTPException(403)
    if user.role == UserRole.patient and (report.patient_id != user.id or report.status != ReportStatus.approved):
        raise HTTPException(403)
    return {"id": report.id, "patient_id": report.patient_id, "doctor_id": report.doctor_id, "title": report.title, "content": report.content, "status": report.status.value, "is_ai_generated": report.is_ai_generated, "approved_at": report.approved_at, "created_at": report.created_at}


@router.put("/{report_id}")
def update_report(report_id: int, payload: ReportUpdate, db: Session = Depends(get_db), doctor: User = Depends(require_role(UserRole.doctor))):
    report = db.get(Report, report_id)
    if not report or report.doctor_id != doctor.id:
        raise HTTPException(404 if not report else 403)
    if report.status == ReportStatus.approved:
        raise HTTPException(409, "Approved reports cannot be edited")
    if payload.title is not None:
        report.title = payload.title
    if payload.content is not None:
        report.content = payload.content
    db.commit()
    db.refresh(report)
    return {"id": report.id, "title": report.title, "content": report.content, "status": report.status.value}


@router.post("/{report_id}/approve")
def approve_report(report_id: int, db: Session = Depends(get_db), doctor: User = Depends(require_role(UserRole.doctor))):
    report = db.get(Report, report_id)
    if not report or report.doctor_id != doctor.id:
        raise HTTPException(404 if not report else 403)
    if report.status == ReportStatus.rejected:
        raise HTTPException(409, "Rejected reports cannot be approved")
    report.status = ReportStatus.approved
    report.approved_at = datetime.utcnow()
    db.commit()
    return {"detail": "Report approved", "status": report.status.value}


@router.post("/{report_id}/reject")
def reject_report(report_id: int, revision_notes: str = "", db: Session = Depends(get_db), doctor: User = Depends(require_role(UserRole.doctor))):
    report = db.get(Report, report_id)
    if not report or report.doctor_id != doctor.id:
        raise HTTPException(404 if not report else 403)
    report.status = ReportStatus.rejected
    if revision_notes:
        report.content = f"{report.content}\n\nRevision requested: {revision_notes}"
    db.commit()
    return {"detail": "Report rejected for revision", "status": report.status.value}


@router.get("/{report_id}/download")
def download_report(report_id: int, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(404)
    if user.role == UserRole.patient and (report.patient_id != user.id or report.status != ReportStatus.approved):
        raise HTTPException(403)
    if user.role == UserRole.doctor and report.doctor_id != user.id:
        raise HTTPException(403)
    text = f"MEDNEXA DEMONSTRATION REPORT\n\nTitle: {report.title}\nStatus: {report.status.value}\n\n{report.content}\n"
    return PlainTextResponse(text, headers={"Content-Disposition": f'attachment; filename="report-{report.id}.txt"'})
