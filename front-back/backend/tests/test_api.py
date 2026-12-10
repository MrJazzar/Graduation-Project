import base64
from fastapi.testclient import TestClient
from types import SimpleNamespace
from uuid import uuid4
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, ensure_chat_history_schema, get_db
from app.main import app
from app.core.security import create_access_token
from app.models import DoctorAssistantProfile, DoctorProfile, PatientProfile, Report, ReportStatus, User, UserRole

engine = create_engine("sqlite:///./test-mednexa.db", connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base.metadata.create_all(bind=engine)
ensure_chat_history_schema(engine)


def override_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_db
client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_registration_login_and_me():
    email = f"newpatient-{uuid4().hex}@example.com"
    response = client.post("/api/v1/auth/register", json={"full_name": "Test Patient", "email": email, "password": "Password@123"})
    assert response.status_code == 200
    token = response.json()["access_token"]
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == email


def test_doctor_patient_list_filters_assigned_patients():
    db = TestingSessionLocal()
    suffix = uuid4().hex
    doctor = User(
        full_name="Patient List Doctor",
        email=f"patient-list-doctor-{suffix}@example.com",
        hashed_password="unused",
        role=UserRole.doctor,
    )
    other_doctor = User(
        full_name="Other Patient List Doctor",
        email=f"other-patient-list-doctor-{suffix}@example.com",
        hashed_password="unused",
        role=UserRole.doctor,
    )
    assigned_patient = User(
        full_name="Assigned Patient",
        email=f"assigned-patient-{suffix}@example.com",
        hashed_password="unused",
        role=UserRole.patient,
    )
    unassigned_patient = User(
        full_name="Unassigned Patient",
        email=f"unassigned-patient-{suffix}@example.com",
        hashed_password="unused",
        role=UserRole.patient,
    )
    db.add_all([doctor, other_doctor, assigned_patient, unassigned_patient])
    db.flush()
    db.add_all([
        PatientProfile(user_id=assigned_patient.id, assigned_doctor_id=doctor.id),
        PatientProfile(user_id=unassigned_patient.id, assigned_doctor_id=other_doctor.id),
    ])
    db.commit()
    doctor_id, patient_id = doctor.id, assigned_patient.id
    db.close()

    token = create_access_token(str(doctor_id), UserRole.doctor.value)
    response = client.get(
        "/api/v1/patients",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert [patient["id"] for patient in response.json()] == [patient_id]


def test_doctor_chat_forwards_and_saves_validated_image(monkeypatch, tmp_path):
    db = TestingSessionLocal()
    doctor = User(
        full_name="Image Chat Doctor",
        email=f"image-chat-doctor-{uuid4().hex}@example.com",
        hashed_password="unused",
        role=UserRole.doctor,
    )
    db.add(doctor)
    db.commit()
    doctor_id = doctor.id
    db.close()

    class ImageRecordingChatbot:
        image_base64 = None
        image_mime = None

        def send_message(self, message, role, context=None, image_base64=None, image_mime="image/jpeg"):
            self.image_base64 = image_base64
            self.image_mime = image_mime
            return {"answer": "Image received", "sources": [], "is_mock": True}

    service = ImageRecordingChatbot()
    monkeypatch.setattr("app.api.v1.chat.get_chatbot_service", lambda: service)
    monkeypatch.setattr(
        "app.api.v1.chat.get_settings",
        lambda: SimpleNamespace(storage_dir=str(tmp_path)),
    )
    token = create_access_token(str(doctor_id), UserRole.doctor.value)
    image_data = base64.b64encode(b"\x89PNG\r\n\x1a\n").decode("ascii")
    response = client.post(
        "/api/v1/chat/doctor",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "message": "Review this image",
            "image_base64": image_data,
            "image_mime": "image/png",
        },
    )

    assert response.status_code == 200
    assert service.image_base64 == image_data
    assert service.image_mime == "image/png"
    conversation_id = response.json()["conversation_id"]
    history = client.get(
        f"/api/v1/chat/conversations/{conversation_id}",
        headers={"Authorization": f"Bearer {token}"},
    )
    saved_image_url = history.json()["messages"][0]["image_url"]
    saved_image = client.get(
        saved_image_url,
        headers={"Authorization": f"Bearer {token}"},
    )
    assert saved_image.status_code == 200
    assert saved_image.content == b"\x89PNG\r\n\x1a\n"

    other_doctor = User(
        full_name="Other Image Chat Doctor",
        email=f"other-image-chat-doctor-{uuid4().hex}@example.com",
        hashed_password="unused",
        role=UserRole.doctor,
    )
    db = TestingSessionLocal()
    db.add(other_doctor)
    db.commit()
    other_doctor_id = other_doctor.id
    db.close()
    other_token = create_access_token(str(other_doctor_id), UserRole.doctor.value)
    inaccessible_image = client.get(
        saved_image_url,
        headers={"Authorization": f"Bearer {other_token}"},
    )
    assert inaccessible_image.status_code == 404

    invalid_image = client.post(
        "/api/v1/chat/doctor",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "message": "Review this image",
            "image_base64": base64.b64encode(b"not an image").decode("ascii"),
            "image_mime": "image/png",
        },
    )
    assert invalid_image.status_code == 422


def test_doctor_chat_keeps_general_and_patient_histories_separate(monkeypatch):
    db = TestingSessionLocal()
    suffix = uuid4().hex
    doctor = User(
        full_name="Chat History Doctor",
        email=f"chat-history-doctor-{suffix}@example.com",
        hashed_password="unused",
        role=UserRole.doctor,
    )
    patient = User(
        full_name="Named Chat Patient",
        email=f"named-chat-patient-{suffix}@example.com",
        hashed_password="unused",
        role=UserRole.patient,
    )
    other_patient = User(
        full_name="Unassigned Chat Patient",
        email=f"unassigned-chat-patient-{suffix}@example.com",
        hashed_password="unused",
        role=UserRole.patient,
    )
    db.add_all([doctor, patient, other_patient])
    db.flush()
    db.add_all([
        PatientProfile(user_id=patient.id, assigned_doctor_id=doctor.id),
        PatientProfile(user_id=other_patient.id),
    ])
    db.commit()
    doctor_id, patient_id, other_patient_id = doctor.id, patient.id, other_patient.id
    db.close()

    class HistoryChatbot:
        contexts = []

        def send_message(self, message, role, context=None, image_base64=None, image_mime="image/jpeg"):
            self.contexts.append(context)
            return {"answer": f"Reply to: {message}", "sources": [], "is_mock": True}

    service = HistoryChatbot()
    monkeypatch.setattr("app.api.v1.chat.get_chatbot_service", lambda: service)
    token = create_access_token(str(doctor_id), UserRole.doctor.value)
    headers = {"Authorization": f"Bearer {token}"}

    general = client.post(
        "/api/v1/chat/doctor",
        headers=headers,
        json={
            "message": "General question about scheduling",
            "context": {"patient_id": str(other_patient_id)},
        },
    )
    assert general.status_code == 200
    assert "patient_id" not in service.contexts[-1]
    general_id = general.json()["conversation_id"]
    resumed_general = client.post(
        "/api/v1/chat/doctor",
        headers=headers,
        json={
            "conversation_id": general_id,
            "message": "Follow-up general question",
        },
    )
    assert resumed_general.status_code == 200
    assert resumed_general.json()["conversation_id"] == general_id

    patient_chat = client.post(
        "/api/v1/chat/doctor",
        headers=headers,
        json={"patient_id": patient_id, "message": "Review this patient's record"},
    )
    assert patient_chat.status_code == 200
    assert service.contexts[-1]["patient_id"] == str(patient_id)
    patient_conversation_id = patient_chat.json()["conversation_id"]
    patient_history = client.get(
        f"/api/v1/chat/conversations/{patient_conversation_id}",
        headers=headers,
    )
    assert patient_history.json()["title"] == "Named Chat Patient"
    assert patient_history.json()["patient_id"] == patient_id
    assert len(patient_history.json()["messages"]) == 2

    conversations = client.get("/api/v1/chat/conversations", headers=headers).json()
    general_conversation = next(item for item in conversations if item["id"] == general_id)
    patient_conversation = next(
        item for item in conversations if item["id"] == patient_conversation_id
    )
    assert general_conversation["patient_id"] is None
    assert general_conversation["conversation_type"] == "doctor_general"
    assert patient_conversation["title"] == "Named Chat Patient"
    assert patient_conversation["conversation_type"] == "doctor_patient"

    mismatched_patient = client.post(
        "/api/v1/chat/doctor",
        headers=headers,
        json={
            "conversation_id": patient_conversation_id,
            "patient_id": other_patient_id,
            "message": "Wrong patient",
        },
    )
    assert mismatched_patient.status_code == 403


def test_notifications_are_scoped_to_the_signed_in_user():
    db = TestingSessionLocal()
    doctor = User(
        full_name="Notification Doctor",
        email=f"doctor-{uuid4().hex}@example.com",
        hashed_password="unused",
        role=UserRole.doctor,
    )
    patient = User(
        full_name="Notification Patient",
        email=f"patient-{uuid4().hex}@example.com",
        hashed_password="unused",
        role=UserRole.patient,
    )
    other_patient = User(
        full_name="Other Patient",
        email=f"other-{uuid4().hex}@example.com",
        hashed_password="unused",
        role=UserRole.patient,
    )
    db.add_all([doctor, patient, other_patient])
    db.flush()
    db.add_all(
        [
            Report(
                patient_id=patient.id,
                doctor_id=doctor.id,
                title="Pending report",
                content="Needs review",
                status=ReportStatus.pending,
            ),
            Report(
                patient_id=patient.id,
                doctor_id=doctor.id,
                title="Approved report",
                content="Approved",
                status=ReportStatus.approved,
            ),
            Report(
                patient_id=other_patient.id,
                doctor_id=doctor.id,
                title="Another patient's report",
                content="Private",
                status=ReportStatus.approved,
            ),
        ]
    )
    db.commit()

    patient_token = create_access_token(str(patient.id), UserRole.patient.value)
    patient_response = client.get(
        "/api/v1/notifications",
        headers={"Authorization": f"Bearer {patient_token}"},
    )
    assert patient_response.status_code == 200
    assert [item["message"] for item in patient_response.json()] == ["Approved report"]

    doctor_token = create_access_token(str(doctor.id), UserRole.doctor.value)
    doctor_response = client.get(
        "/api/v1/notifications",
        headers={"Authorization": f"Bearer {doctor_token}"},
    )
    assert doctor_response.status_code == 200
    assert [item["message"] for item in doctor_response.json()] == ["Pending report"]
    db.close()


def test_doctor_schedule_and_patient_appointment_booking():
    db = TestingSessionLocal()
    suffix = uuid4().hex
    doctor = User(
        full_name="Schedule Doctor",
        email=f"schedule-doctor-{suffix}@example.com",
        hashed_password="unused",
        role=UserRole.doctor,
    )
    patient = User(
        full_name="Booking Patient",
        email=f"booking-patient-{suffix}@example.com",
        hashed_password="unused",
        role=UserRole.patient,
    )
    assistant = User(
        full_name="Schedule Assistant",
        email=f"schedule-assistant-{suffix}@example.com",
        hashed_password="unused",
        role=UserRole.doctor_assistant,
    )
    db.add_all([doctor, assistant, patient])
    db.flush()
    db.add_all(
        [
            DoctorProfile(
                user_id=doctor.id,
                specialization="Cardiology",
                license_number=f"MD-{suffix}",
            ),
            DoctorAssistantProfile(
                user_id=assistant.id,
                assigned_doctor_id=doctor.id,
                department="Cardiology",
            ),
            PatientProfile(user_id=patient.id),
        ]
    )
    db.commit()
    doctor_id, assistant_id, patient_id = doctor.id, assistant.id, patient.id
    db.close()

    doctor_token = create_access_token(str(doctor_id), UserRole.doctor.value)
    assistant_token = create_access_token(str(assistant_id), UserRole.doctor_assistant.value)
    patient_token = create_access_token(str(patient_id), UserRole.patient.value)
    headers = {"Authorization": f"Bearer {assistant_token}"}
    weekly_hours = {
        "monday": {"start": "08:00", "end": "10:00"},
        "tuesday": None,
        "wednesday": None,
        "thursday": None,
        "friday": None,
        "saturday": None,
        "sunday": None,
    }

    saved = client.put(
        "/api/v1/appointments/schedule",
        headers=headers,
        json={"weekly_hours": weekly_hours, "slot_minutes": 30},
    )
    assert saved.status_code == 200
    assert saved.json()["department"] == "Cardiology"

    date_value = "2030-01-07"
    availability_url = f"/api/v1/appointments/availability?doctor_id={doctor_id}&appointment_date={date_value}"
    availability = client.get(
        availability_url,
        headers={"Authorization": f"Bearer {patient_token}"},
    )
    assert availability.status_code == 200
    assert availability.json()["slots"] == ["08:00", "08:30", "09:00", "09:30"]

    booking = client.post(
        "/api/v1/appointments",
        headers={"Authorization": f"Bearer {patient_token}"},
        json={"doctor_id": doctor_id, "appointment_date": date_value, "start_time": "08:30"},
    )
    assert booking.status_code == 200
    assert booking.json()["department"] == "Cardiology"

    conflict = client.post(
        "/api/v1/appointments",
        headers={"Authorization": f"Bearer {patient_token}"},
        json={"doctor_id": doctor_id, "appointment_date": date_value, "start_time": "08:30"},
    )
    assert conflict.status_code == 409
    past_booking = client.post(
        "/api/v1/appointments",
        headers={"Authorization": f"Bearer {patient_token}"},
        json={"doctor_id": doctor_id, "appointment_date": "2020-01-06", "start_time": "08:30"},
    )
    assert past_booking.status_code == 400

    schedule = client.get(
        f"/api/v1/appointments/mine?appointment_date={date_value}",
        headers=headers,
    )
    assert schedule.status_code == 200
    assert schedule.json()[0]["patient_id"] == patient_id
    assert schedule.json()[0]["patient_name"] == "Booking Patient"


def test_admin_user_updates_accept_json_body():
    db = TestingSessionLocal()
    user = User(
        full_name="Role Update User",
        email=f"role-update-{uuid4().hex}@example.com",
        hashed_password="unused",
        role=UserRole.patient,
    )
    admin = User(
        full_name="Role Update Admin",
        email=f"role-admin-{uuid4().hex}@example.com",
        hashed_password="unused",
        role=UserRole.admin,
    )
    db.add_all([user, admin])
    db.commit()
    user_id, admin_id = user.id, admin.id
    db.close()

    response = client.put(
        f"/api/v1/admin/users/{user_id}",
        headers={"Authorization": f"Bearer {create_access_token(str(admin_id), UserRole.admin.value)}"},
        json={"role": "doctor", "is_active": False, "specialization": "Dental"},
    )
    assert response.status_code == 200
    assert response.json() == {
        "id": user_id,
        "role": "doctor",
        "is_active": False,
        "specialization": "Dental",
        "is_dismissed": False,
    }

    users = client.get(
        "/api/v1/admin/users",
        headers={"Authorization": f"Bearer {create_access_token(str(admin_id), UserRole.admin.value)}"},
    )
    updated_user = next(item for item in users.json() if item["id"] == user_id)
    assert updated_user["specialization"] == "Dental"

    dismissed = client.put(
        f"/api/v1/admin/users/{user_id}",
        headers={"Authorization": f"Bearer {create_access_token(str(admin_id), UserRole.admin.value)}"},
        json={"dismissed": True},
    )
    assert dismissed.status_code == 200
    assert dismissed.json()["is_active"] is False
    assert dismissed.json()["is_dismissed"] is True

    blocked_reactivation = client.put(
        f"/api/v1/admin/users/{user_id}",
        headers={"Authorization": f"Bearer {create_access_token(str(admin_id), UserRole.admin.value)}"},
        json={"is_active": True},
    )
    assert blocked_reactivation.status_code == 409

    reinstated = client.put(
        f"/api/v1/admin/users/{user_id}",
        headers={"Authorization": f"Bearer {create_access_token(str(admin_id), UserRole.admin.value)}"},
        json={"dismissed": False},
    )
    assert reinstated.status_code == 200
    assert reinstated.json()["is_active"] is True
    assert reinstated.json()["is_dismissed"] is False
