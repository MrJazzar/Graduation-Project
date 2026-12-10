from sqlalchemy import select

from app.database import Base, SessionLocal, engine, ensure_chat_history_schema
from app.models import ActivityLog, Conversation, DoctorAssistantProfile, ImagingStudy, MedicalHistory, Message, PatientProfile, RadiologyResult, Report, ReportStatus, StudyStatus, User, UserRole, DoctorProfile
from app.core.security import hash_password


def seed():
    Base.metadata.create_all(bind=engine)
    ensure_chat_history_schema(engine)
    db = SessionLocal()
    existing_admin = db.scalar(select(User).where(User.email == "admin@mednexa.demo"))
    if existing_admin:
        doctor = db.scalar(select(User).where(User.email == "doctor@mednexa.demo"))
        assistant = db.scalar(select(User).where(User.email == "assistant@mednexa.demo"))
        if doctor and not assistant:
            assistant = User(
                full_name="Maya's Doctor Assistant",
                email="assistant@mednexa.demo",
                hashed_password=hash_password("Assistant@123"),
                role=UserRole.doctor_assistant,
            )
            db.add(assistant)
            db.flush()
            db.add(DoctorAssistantProfile(
                user_id=assistant.id,
                assigned_doctor_id=doctor.id,
                department="Radiology",
            ))
            db.commit()
        elif doctor and assistant:
            profile = db.scalar(
                select(DoctorAssistantProfile).where(
                    DoctorAssistantProfile.user_id == assistant.id
                )
            )
            if not profile:
                db.add(DoctorAssistantProfile(
                    user_id=assistant.id,
                    assigned_doctor_id=doctor.id,
                    department="Radiology",
                ))
                db.commit()
        db.close()
        return
    users = [
        User(full_name="MedNexa Administrator", email="admin@mednexa.demo", hashed_password=hash_password("Admin@123"), role=UserRole.admin),
        User(full_name="Dr. Maya Hassan", email="doctor@mednexa.demo", hashed_password=hash_password("Doctor@123"), role=UserRole.doctor),
        User(full_name="Dr. Omar Khaled", email="doctor2@mednexa.demo", hashed_password=hash_password("Doctor@123"), role=UserRole.doctor),
        User(full_name="Maya's Doctor Assistant", email="assistant@mednexa.demo", hashed_password=hash_password("Assistant@123"), role=UserRole.doctor_assistant),
    ]
    db.add_all(users)
    db.flush()
    db.add_all([
        DoctorProfile(user_id=users[1].id, specialization="Radiology", license_number="MD-DEMO-001"),
        DoctorProfile(user_id=users[2].id, specialization="Neurology", license_number="MD-DEMO-002"),
        DoctorAssistantProfile(user_id=users[3].id, assigned_doctor_id=users[1].id, department="Radiology"),
    ])
    patients = []
    for index in range(1, 6):
        patient = User(full_name=f"Demo Patient {index}", email=f"patient{index}@mednexa.demo", hashed_password=hash_password("Patient@123"), role=UserRole.patient)
        db.add(patient)
        db.flush()
        db.add(PatientProfile(user_id=patient.id, gender="Female" if index % 2 else "Male", phone=f"+20 100 000 00{index}", assigned_doctor_id=users[1].id))
        db.add(MedicalHistory(patient_id=patient.id, condition="Demo history record", description="Synthetic demonstration history with no real patient information"))
        patients.append(patient)
    db.flush()
    study = ImagingStudy(patient_id=patients[0].id, doctor_id=users[1].id, imaging_type="Chest X-ray", image_path="./storage/demo-placeholder.jpg", status=StudyStatus.completed, clinical_notes="Demonstration study")
    db.add(study)
    db.flush()
    db.add(RadiologyResult(study_id=study.id, prediction="Demonstration: no acute abnormality", confidence=0.94, findings=["Simulated finding only"], heatmap_path="/api/v1/radiology/mock/heatmap", is_mock=True))
    db.add_all([
        Report(patient_id=patients[0].id, doctor_id=users[1].id, study_id=study.id, title="Chest Imaging Demonstration", content="This report contains simulated radiology data for demonstration purposes.", status=ReportStatus.approved, is_ai_generated=True),
        Report(patient_id=patients[1].id, doctor_id=users[1].id, title="Draft Medical Review", content="A demonstration draft report requiring review.", status=ReportStatus.draft, is_ai_generated=True),
        Report(patient_id=patients[2].id, doctor_id=users[1].id, title="Pending Review Report", content="A demonstration report pending approval.", status=ReportStatus.pending, is_ai_generated=True),
    ])
    conversation = Conversation(user_id=patients[0].id, conversation_type="patient", title="Demo patient conversation")
    db.add(conversation)
    db.flush()
    db.add_all([
        Message(conversation_id=conversation.id, role="user", content="What is a routine follow-up?", sources=[]),
        Message(conversation_id=conversation.id, role="assistant", content="This is a demonstration response. Follow-up schedules should be confirmed by your healthcare provider.", sources=[{"title": "Mock demonstration source", "type": "mock"}]),
    ])
    db.add(ActivityLog(user_id=users[0].id, action="demo_seed", details={"status": "completed"}))
    db.commit()
    db.close()


if __name__ == "__main__":
    seed()
