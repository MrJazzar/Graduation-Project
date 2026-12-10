import base64
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.config import get_settings
from app.models import Conversation, Message, PatientProfile, User, UserRole
from app.schemas import ChatRequest, ChatResponse, DoctorChatRequest
from app.integrations.factory import get_chatbot_service
from app.api.dependencies import require_role

router = APIRouter(prefix="/chat", tags=["chat"])


def assigned_patient(db: Session, doctor: User, patient_id: int) -> User:
    patient = db.get(User, patient_id)
    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient_id))
    if not patient or patient.role != UserRole.patient or not profile:
        raise HTTPException(404, "Patient not found")
    if profile.assigned_doctor_id != doctor.id:
        raise HTTPException(403, "Patient is not assigned to you")
    return patient


def conversation_for_user(
    db: Session,
    user: User,
    conversation_id: int | None,
    kind: str,
) -> Conversation:
    if conversation_id:
        conversation = db.get(Conversation, conversation_id)
        if not conversation or conversation.user_id != user.id:
            raise HTTPException(404, "Conversation not found")
        return conversation
    conversation = Conversation(
        user_id=user.id,
        conversation_type=kind,
        title="New MedNexa conversation",
    )
    db.add(conversation)
    db.flush()
    return conversation


def doctor_conversation(
    db: Session,
    doctor: User,
    payload: DoctorChatRequest,
) -> Conversation:
    patient = assigned_patient(db, doctor, payload.patient_id) if payload.patient_id else None
    if payload.conversation_id:
        conversation = db.get(Conversation, payload.conversation_id)
        if (
            not conversation
            or conversation.user_id != doctor.id
            or conversation.conversation_type not in {"doctor", "doctor_general", "doctor_patient"}
        ):
            raise HTTPException(404, "Conversation not found")
        if conversation.patient_id != payload.patient_id:
            raise HTTPException(409, "Conversation patient does not match the selected patient")
        return conversation

    conversation = Conversation(
        user_id=doctor.id,
        patient_id=patient.id if patient else None,
        conversation_type="doctor_patient" if patient else "doctor_general",
        title=patient.full_name if patient else payload.message[:60],
    )
    db.add(conversation)
    db.flush()
    return conversation


def save_chat_image(payload: DoctorChatRequest) -> str | None:
    if payload.image_base64 is None or payload.image_mime is None:
        return None
    suffix_by_mime = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
    }
    storage = Path(get_settings().storage_dir) / "chat-images"
    storage.mkdir(parents=True, exist_ok=True)
    path = storage / f"{uuid4().hex}{suffix_by_mime[payload.image_mime]}"
    path.write_bytes(base64.b64decode(payload.image_base64, validate=True))
    return str(path)


@router.post("/doctor", response_model=ChatResponse)
def doctor_chat(payload: DoctorChatRequest, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.doctor))):
    conversation = doctor_conversation(db, user, payload)
    image_path = save_chat_image(payload)
    user_message = Message(
        conversation_id=conversation.id,
        role="user",
        content=payload.message,
        sources=[],
        image_path=image_path,
        image_mime=payload.image_mime if image_path else None,
    )
    db.add(user_message)
    db.commit()

    service_context = dict(payload.context or {})
    service_context.pop("patient_id", None)
    service_context["conversation_id"] = str(conversation.id)
    if conversation.patient_id is not None:
        service_context["patient_id"] = str(conversation.patient_id)
    history = db.scalars(
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.created_at)
    ).all()
    conversation_history = [
        {"role": message.role, "content": message.content}
        for message in history
        if message.role in {"user", "assistant"}
    ]
    if (
        conversation_history
        and conversation_history[-1]["role"] == "user"
        and conversation_history[-1]["content"] == payload.message
    ):
        conversation_history = conversation_history[:-1]
    service_context["conversation_history"] = conversation_history[-6:]
    response = get_chatbot_service().send_message(
        payload.message,
        "doctor",
        service_context,
        image_base64=payload.image_base64,
        image_mime=payload.image_mime or "image/jpeg",
    )
    db.add(Message(conversation_id=conversation.id, role="assistant", content=response["answer"], sources=response["sources"]))
    db.commit()
    return ChatResponse(answer=response["answer"], sources=response["sources"], conversation_id=conversation.id, is_mock=response["is_mock"])


@router.post("/patient", response_model=ChatResponse)
def patient_chat(payload: ChatRequest, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.patient))):
    conversation = conversation_for_user(db, user, payload.conversation_id, "patient")
    db.add(Message(conversation_id=conversation.id, role="user", content=payload.message, sources=[]))
    response = get_chatbot_service().send_message(payload.message, "patient", payload.context)
    db.add(Message(conversation_id=conversation.id, role="assistant", content=response["answer"], sources=response["sources"]))
    db.commit()
    return ChatResponse(answer=response["answer"], sources=response["sources"], conversation_id=conversation.id, is_mock=response["is_mock"])


@router.get("/conversations")
def conversations(db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.doctor_assistant, UserRole.patient))):
    latest_message_at = (
        select(func.max(Message.created_at))
        .where(Message.conversation_id == Conversation.id)
        .scalar_subquery()
    )
    items = db.scalars(
        select(Conversation)
        .where(Conversation.user_id == user.id)
        .order_by(func.coalesce(latest_message_at, Conversation.created_at).desc())
    ).all()
    return [
        {
            "id": item.id,
            "title": item.title,
            "patient_id": item.patient_id,
            "conversation_type": item.conversation_type,
            "created_at": item.created_at,
        }
        for item in items
    ]


@router.get("/conversations/{conversation_id}")
def conversation(conversation_id: int, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.doctor_assistant, UserRole.patient))):
    item = db.get(Conversation, conversation_id)
    if not item or item.user_id != user.id:
        raise HTTPException(404, "Conversation not found")
    messages = db.scalars(select(Message).where(Message.conversation_id == conversation_id).order_by(Message.created_at)).all()
    return {
        "id": item.id,
        "title": item.title,
        "patient_id": item.patient_id,
        "conversation_type": item.conversation_type,
        "messages": [
            {
                "id": message.id,
                "role": message.role,
                "content": message.content,
                "sources": message.sources,
                "created_at": message.created_at,
                "image_url": (
                    f"/api/v1/chat/messages/{message.id}/image"
                    if message.image_path
                    else None
                ),
            }
            for message in messages
        ],
    }


@router.get("/messages/{message_id}/image")
def conversation_image(
    message_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.doctor)),
):
    message = db.get(Message, message_id)
    if not message or not message.image_path:
        raise HTTPException(404, "Image not found")
    conversation = db.get(Conversation, message.conversation_id)
    if not conversation or conversation.user_id != user.id:
        raise HTTPException(404, "Image not found")
    path = Path(message.image_path)
    if not path.is_file():
        raise HTTPException(404, "Image file not found")
    return FileResponse(path, media_type=message.image_mime or "application/octet-stream")


@router.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: int, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.doctor_assistant, UserRole.patient))):
    item = db.get(Conversation, conversation_id)
    if not item or item.user_id != user.id:
        raise HTTPException(404)
    image_paths = db.scalars(
        select(Message.image_path).where(
            Message.conversation_id == conversation_id,
            Message.image_path.is_not(None),
        )
    ).all()
    db.query(Message).filter(Message.conversation_id == conversation_id).delete()
    db.delete(item)
    db.commit()
    for image_path in image_paths:
        Path(image_path).unlink(missing_ok=True)
    return {"detail": "Conversation deleted"}
