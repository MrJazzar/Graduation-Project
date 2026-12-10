from datetime import date, datetime, time, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import require_role
from app.database import get_db
from app.models import Appointment, DoctorAssistantProfile, DoctorAvailability, DoctorProfile, User as Account, UserRole
from app.schemas import AppointmentCreate, DoctorScheduleUpdate

router = APIRouter(prefix="/appointments", tags=["appointments"])

WEEKDAYS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
DEFAULT_WEEKLY_HOURS = {
    day: {"start": "09:00", "end": "17:00"} if index < 5 else None
    for index, day in enumerate(WEEKDAYS)
}


def schedule_for(db: Session, doctor_id: int) -> tuple[dict, int]:
    availability = db.scalar(
        select(DoctorAvailability).where(DoctorAvailability.doctor_id == doctor_id)
    )
    if availability:
        return availability.weekly_hours, availability.slot_minutes
    return DEFAULT_WEEKLY_HOURS, 30


def doctor_department(db: Session, doctor_id: int) -> str:
    profile = db.scalar(select(DoctorProfile).where(DoctorProfile.user_id == doctor_id))
    return profile.specialization if profile else "General Medicine"


def available_times(db: Session, doctor_id: int, appointment_date: date) -> list[time]:
    weekly_hours, slot_minutes = schedule_for(db, doctor_id)
    hours = weekly_hours.get(WEEKDAYS[appointment_date.weekday()])
    if not hours:
        return []

    start = time.fromisoformat(hours["start"])
    end = time.fromisoformat(hours["end"])
    start_dt = datetime.combine(appointment_date, start)
    end_dt = datetime.combine(appointment_date, end)
    duration = timedelta(minutes=slot_minutes)
    appointments = db.scalars(
        select(Appointment).where(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date == appointment_date,
            Appointment.status == "booked",
        )
    ).all()
    booked = {(item.start_time, item.end_time) for item in appointments}

    slots = []
    now = datetime.now()
    current = start_dt
    while current + duration <= end_dt:
        slot_end = (current + duration).time()
        if (appointment_date != date.today() or current >= now) and not any(
            appointment_start < slot_end and appointment_end > current.time()
            for appointment_start, appointment_end in booked
        ):
            slots.append(current.time())
        current += duration
    return slots


@router.get("/doctors")
def list_doctors(
    db: Session = Depends(get_db),
    _: Account = Depends(require_role(UserRole.patient, UserRole.admin)),
):
    doctors = db.scalars(
        select(Account)
        .join(DoctorProfile, DoctorProfile.user_id == Account.id)
        .where(Account.role == UserRole.doctor, Account.is_active.is_(True))
        .order_by(DoctorProfile.specialization, Account.full_name)
    ).all()
    return [
        {
            "id": doctor.id,
            "full_name": doctor.full_name,
            "department": doctor_department(db, doctor.id),
        }
        for doctor in doctors
    ]


@router.get("/schedule")
def get_doctor_schedule(
    db: Session = Depends(get_db),
    user: Account = Depends(require_role(UserRole.doctor_assistant)),
):
    profile = db.scalar(select(DoctorAssistantProfile).where(DoctorAssistantProfile.user_id == user.id))
    if not profile:
        raise HTTPException(404, "Doctor assistant profile not found")
    doctor_id = profile.assigned_doctor_id
    weekly_hours, slot_minutes = schedule_for(db, doctor_id)
    return {
        "doctor_id": doctor_id,
        "department": doctor_department(db, doctor_id),
        "weekly_hours": weekly_hours,
        "slot_minutes": slot_minutes,
    }


@router.put("/schedule")
def update_doctor_schedule(
    payload: DoctorScheduleUpdate,
    db: Session = Depends(get_db),
    user: Account = Depends(require_role(UserRole.doctor_assistant)),
):
    profile = db.scalar(select(DoctorAssistantProfile).where(DoctorAssistantProfile.user_id == user.id))
    if not profile:
        raise HTTPException(404, "Doctor assistant profile not found")
    doctor_id = profile.assigned_doctor_id
    availability = db.scalar(
        select(DoctorAvailability).where(DoctorAvailability.doctor_id == doctor_id)
    )
    if availability is None:
        availability = DoctorAvailability(doctor_id=doctor_id)
        db.add(availability)
    availability.weekly_hours = payload.weekly_hours
    availability.slot_minutes = payload.slot_minutes
    db.commit()
    return {
        "doctor_id": doctor_id,
        "department": doctor_department(db, doctor_id),
        "weekly_hours": availability.weekly_hours,
        "slot_minutes": availability.slot_minutes,
    }


@router.get("/availability")
def get_availability(
    doctor_id: int = Query(gt=0),
    appointment_date: date = Query(),
    db: Session = Depends(get_db),
    _: Account = Depends(require_role(UserRole.patient, UserRole.admin)),
):
    doctor = db.get(Account, doctor_id)
    profile = db.scalar(select(DoctorProfile).where(DoctorProfile.user_id == doctor_id))
    if not doctor or doctor.role != UserRole.doctor or not doctor.is_active or not profile:
        raise HTTPException(404, "Doctor not found")
    return {
        "doctor_id": doctor.id,
        "department": doctor_department(db, doctor.id),
        "appointment_date": appointment_date,
        "slots": [slot.strftime("%H:%M") for slot in available_times(db, doctor.id, appointment_date)],
    }


@router.post("")
def create_appointment(
    payload: AppointmentCreate,
    db: Session = Depends(get_db),
    user: Account = Depends(require_role(UserRole.patient)),
):
    doctor = db.get(Account, payload.doctor_id)
    profile = db.scalar(select(DoctorProfile).where(DoctorProfile.user_id == payload.doctor_id))
    if not doctor or doctor.role != UserRole.doctor or not doctor.is_active or not profile:
        raise HTTPException(404, "Doctor not found")
    if payload.appointment_date < date.today():
        raise HTTPException(400, "Appointments cannot be booked in the past")
    if payload.start_time not in available_times(db, doctor.id, payload.appointment_date):
        raise HTTPException(409, "That time is no longer available")

    _, slot_minutes = schedule_for(db, doctor.id)
    appointment = Appointment(
        patient_id=user.id,
        doctor_id=doctor.id,
        appointment_date=payload.appointment_date,
        start_time=payload.start_time,
        end_time=(datetime.combine(payload.appointment_date, payload.start_time) + timedelta(minutes=slot_minutes)).time(),
    )
    db.add(appointment)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(409, "That time is no longer available") from error
    db.refresh(appointment)
    return {
        "id": appointment.id,
        "appointment_date": appointment.appointment_date,
        "start_time": appointment.start_time.strftime("%H:%M"),
        "end_time": appointment.end_time.strftime("%H:%M"),
        "status": appointment.status,
        "doctor_name": doctor.full_name,
        "department": doctor_department(db, doctor.id),
    }


@router.get("/mine")
def list_my_appointments(
    appointment_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
    user: Account = Depends(require_role(UserRole.patient, UserRole.doctor, UserRole.doctor_assistant)),
):
    if user.role == UserRole.doctor_assistant:
        profile = db.scalar(select(DoctorAssistantProfile).where(DoctorAssistantProfile.user_id == user.id))
        if not profile:
            raise HTTPException(404, "Doctor assistant profile not found")
        doctor_id = profile.assigned_doctor_id
        column = Appointment.doctor_id
        account_id = doctor_id
    else:
        column = Appointment.doctor_id if user.role == UserRole.doctor else Appointment.patient_id
        account_id = user.id
    statement = select(Appointment).where(column == account_id)
    if appointment_date:
        statement = statement.where(Appointment.appointment_date == appointment_date)
    appointments = db.scalars(
        statement.where(Appointment.status == "booked").order_by(
            Appointment.appointment_date, Appointment.start_time
        )
    ).all()
    related_ids = {
        identifier
        for item in appointments
        for identifier in (item.patient_id, item.doctor_id)
    }
    accounts = {
        account.id: account
        for account in db.scalars(select(Account).where(Account.id.in_(related_ids))).all()
    } if related_ids else {}
    return [
        {
            "id": item.id,
            "patient_id": item.patient_id,
            "patient_name": accounts[item.patient_id].full_name,
            "doctor_id": item.doctor_id,
            "doctor_name": accounts[item.doctor_id].full_name,
            "department": doctor_department(db, item.doctor_id),
            "appointment_date": item.appointment_date,
            "start_time": item.start_time.strftime("%H:%M"),
            "end_time": item.end_time.strftime("%H:%M"),
            "status": item.status,
        }
        for item in appointments
    ]
