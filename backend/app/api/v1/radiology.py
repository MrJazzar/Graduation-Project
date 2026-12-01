from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ImagingStudy, PatientProfile, RadiologyResult, StudyStatus, User, UserRole
from app.integrations.factory import get_radiology_service
from app.api.dependencies import require_role
from app.core.config import get_settings

router = APIRouter(prefix="/radiology", tags=["radiology"])


@router.post("/upload")
async def upload(patient_id: int = Form(...), imaging_type: str = Form(...), clinical_notes: str = Form(""), file: UploadFile = File(...), db: Session = Depends(get_db), doctor: User = Depends(require_role(UserRole.doctor))):
    allowed = {"image/png", "image/jpeg", "image/jpg"}
    if file.content_type not in allowed:
        raise HTTPException(400, "Only PNG and JPG/JPEG images are accepted")
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(400, "Image exceeds 10 MB")
    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient_id))
    if not profile or profile.assigned_doctor_id != doctor.id:
        raise HTTPException(403, "Patient is not assigned to you")
    storage = Path(get_settings().storage_dir)
    storage.mkdir(parents=True, exist_ok=True)
    suffix = Path(file.filename or "image.jpg").suffix.lower()
    filename = f"{uuid4().hex}{suffix}"
    path = storage / filename
    path.write_bytes(content)
    study = ImagingStudy(patient_id=patient_id, doctor_id=doctor.id, imaging_type=imaging_type, image_path=str(path), status=StudyStatus.uploaded, clinical_notes=clinical_notes)
    db.add(study)
    db.commit()
    db.refresh(study)
    return {"id": study.id, "status": study.status.value, "image_url": f"/api/v1/radiology/{study.id}/image", "imaging_type": study.imaging_type}


@router.post("/analyze")
def analyze(study_id: int, db: Session = Depends(get_db), doctor: User = Depends(require_role(UserRole.doctor, UserRole.admin))):
    study = db.get(ImagingStudy, study_id)
    if not study:
        raise HTTPException(404, "Study not found")
    if doctor.role == UserRole.doctor and study.doctor_id != doctor.id:
        raise HTTPException(403)
    study.status = StudyStatus.processing
    db.commit()
    try:
        response = get_radiology_service().analyze(study.image_path, study.imaging_type)
        existing = db.scalar(select(RadiologyResult).where(RadiologyResult.study_id == study.id))
        if existing:
            db.delete(existing)
            db.flush()
        result = RadiologyResult(study_id=study.id, prediction=response["prediction"], confidence=response["confidence"], findings=response["findings"], heatmap_path=response["heatmap_url"], is_mock=response["is_mock"])
        db.add(result)
        study.status = StudyStatus.completed
        db.commit()
        db.refresh(result)
        return {"study_id": study.id, "status": "completed", "prediction": result.prediction, "confidence": result.confidence, "findings": result.findings, "heatmap_url": result.heatmap_path, "is_mock": result.is_mock}
    except RuntimeError as exc:
        study.status = StudyStatus.failed
        db.commit()
        raise HTTPException(503, str(exc))


@router.get("/{study_id}")
def get_study(study_id: int, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    study = db.get(ImagingStudy, study_id)
    if not study:
        raise HTTPException(404, "Study not found")
    if user.role == UserRole.patient and study.patient_id != user.id:
        raise HTTPException(403)
    if user.role == UserRole.doctor and study.doctor_id != user.id:
        raise HTTPException(403)
    return {"id": study.id, "patient_id": study.patient_id, "doctor_id": study.doctor_id, "imaging_type": study.imaging_type, "status": study.status.value, "clinical_notes": study.clinical_notes, "created_at": study.created_at, "image_url": f"/api/v1/radiology/{study.id}/image"}


@router.get("/{study_id}/result")
def get_result(study_id: int, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    study = db.get(ImagingStudy, study_id)
    if not study:
        raise HTTPException(404)
    if user.role == UserRole.patient and study.patient_id != user.id:
        raise HTTPException(403)
    result = db.scalar(select(RadiologyResult).where(RadiologyResult.study_id == study_id))
    if not result:
        raise HTTPException(404, "Analysis result not ready")
    return {"study_id": study_id, "status": "completed", "prediction": result.prediction, "confidence": result.confidence, "findings": result.findings, "heatmap_url": result.heatmap_path, "is_mock": result.is_mock}


@router.get("/patient/{patient_id}")
def patient_studies(patient_id: int, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    if user.role == UserRole.patient and user.id != patient_id:
        raise HTTPException(403)
    studies = db.scalars(select(ImagingStudy).where(ImagingStudy.patient_id == patient_id).order_by(ImagingStudy.created_at.desc())).all()
    return [{"id": s.id, "imaging_type": s.imaging_type, "status": s.status.value, "created_at": s.created_at} for s in studies]


@router.get("/{study_id}/image")
def study_image(study_id: int, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    study = db.get(ImagingStudy, study_id)
    if not study:
        raise HTTPException(404)
    if user.role == UserRole.patient and study.patient_id != user.id:
        raise HTTPException(403)
    if user.role == UserRole.doctor and study.doctor_id != user.id:
        raise HTTPException(403)
    path = Path(study.image_path)
    if not path.exists():
        raise HTTPException(404, "Image file not found")
    return FileResponse(path)


@router.get("/mock/heatmap")
def mock_heatmap():
    return {"detail": "Demonstration heatmap is generated in the frontend"}


@router.delete("/{study_id}")
def delete_study(study_id: int, db: Session = Depends(get_db), doctor: User = Depends(require_role(UserRole.admin, UserRole.doctor))):
    study = db.get(ImagingStudy, study_id)
    if not study:
        raise HTTPException(404)
    if doctor.role == UserRole.doctor and study.doctor_id != doctor.id:
        raise HTTPException(403)
    Path(study.image_path).unlink(missing_ok=True)
    db.delete(study)
    db.commit()
    return {"detail": "Study deleted"}
