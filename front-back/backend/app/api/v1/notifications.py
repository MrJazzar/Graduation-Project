from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.database import get_db
from app.models import ImagingStudy, Report, ReportStatus, StudyStatus, User, UserRole

router = APIRouter(prefix="/notifications", tags=["notifications"])


def _notification(item_id: str, title: str, message: str, href: str, created_at) -> dict:
    return {
        "id": item_id,
        "title": title,
        "message": message,
        "href": href,
        "created_at": created_at.isoformat(),
    }


@router.get("")
def list_notifications(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    notifications = []

    if user.role in (UserRole.admin, UserRole.doctor):
        report_query = select(Report).where(
            Report.status.in_([ReportStatus.pending, ReportStatus.rejected])
        )
        study_query = select(ImagingStudy).where(
            ImagingStudy.status.in_([StudyStatus.uploaded, StudyStatus.failed])
        )

        if user.role == UserRole.doctor:
            report_query = report_query.where(Report.doctor_id == user.id)
            study_query = study_query.where(ImagingStudy.doctor_id == user.id)

        reports = db.scalars(report_query.order_by(Report.updated_at.desc()).limit(10)).all()
        for report in reports:
            notifications.append(
                _notification(
                    f"report-{report.id}",
                    "Report requires attention",
                    report.title,
                    "/doctor/reports" if user.role == UserRole.doctor else "/admin/activity",
                    report.updated_at or report.created_at,
                )
            )

        studies = db.scalars(study_query.order_by(ImagingStudy.created_at.desc()).limit(10)).all()
        for study in studies:
            notifications.append(
                _notification(
                    f"study-{study.id}",
                    "Imaging study requires attention",
                    f"{study.imaging_type} · {study.status.value}",
                    "/doctor/radiology" if user.role == UserRole.doctor else "/admin/activity",
                    study.created_at,
                )
            )

    if user.role == UserRole.patient:
        reports = db.scalars(
            select(Report)
            .where(Report.patient_id == user.id, Report.status == ReportStatus.approved)
            .order_by(Report.approved_at.desc(), Report.created_at.desc())
            .limit(10)
        ).all()
        for report in reports:
            notifications.append(
                _notification(
                    f"report-{report.id}",
                    "New approved report",
                    report.title,
                    "/patient/reports",
                    report.approved_at or report.created_at,
                )
            )

    notifications.sort(key=lambda item: item["created_at"], reverse=True)
    return notifications[:10]
