from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Conversation, Message, User, UserRole
from app.schemas import ChatRequest, ChatResponse
from app.integrations.factory import get_chatbot_service
from app.api.dependencies import require_role

router = APIRouter(prefix="/chat", tags=["chat"])


def conversation_for_user(db: Session, user: User, conversation_id: int | None, kind: str) -> Conversation:
    if conversation_id:
        conversation = db.get(Conversation, conversation_id)
        if not conversation or conversation.user_id != user.id:
            raise HTTPException(404, "Conversation not found")
        return conversation
    conversation = Conversation(user_id=user.id, conversation_type=kind, title="New MedNexa conversation")
    db.add(conversation)
    db.flush()
    return conversation


@router.post("/doctor", response_model=ChatResponse)
def doctor_chat(payload: ChatRequest, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.doctor))):
    conversation = conversation_for_user(db, user, payload.conversation_id, "doctor")
    db.add(Message(conversation_id=conversation.id, role="user", content=payload.message, sources=[]))
    response = get_chatbot_service().send_message(payload.message, "doctor", payload.context)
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
def conversations(db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    conversations = db.scalars(select(Conversation).where(Conversation.user_id == user.id).order_by(Conversation.created_at.desc())).all()
    return [{"id": c.id, "title": c.title, "conversation_type": c.conversation_type, "created_at": c.created_at} for c in conversations]


@router.get("/conversations/{conversation_id}")
def conversation(conversation_id: int, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    item = db.get(Conversation, conversation_id)
    if not item or item.user_id != user.id:
        raise HTTPException(404, "Conversation not found")
    messages = db.scalars(select(Message).where(Message.conversation_id == conversation_id).order_by(Message.created_at)).all()
    return {"id": item.id, "title": item.title, "messages": [{"id": m.id, "role": m.role, "content": m.content, "sources": m.sources, "created_at": m.created_at} for m in messages]}


@router.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: int, db: Session = Depends(get_db), user: User = Depends(require_role(UserRole.admin, UserRole.doctor, UserRole.patient))):
    item = db.get(Conversation, conversation_id)
    if not item or item.user_id != user.id:
        raise HTTPException(404)
    db.query(Message).filter(Message.conversation_id == conversation_id).delete()
    db.delete(item)
    db.commit()
    return {"detail": "Conversation deleted"}
