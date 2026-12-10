import sys
from pathlib import Path

from app.integrations.chatbot.base import ChatbotService


class RAGChatbotService(ChatbotService):
    """Adapter that connects the V2 backend to the existing doctor chatbot package."""
    def __init__(self) -> None:
        chat_bot_paths = (
            Path("/chatbot"),
            Path(__file__).resolve().parents[5] / "Chat_bot",
        )
        for chat_bot_path in chat_bot_paths:
            if chat_bot_path.exists() and str(chat_bot_path) not in sys.path:
                sys.path.insert(0, str(chat_bot_path))

        try:
            from chatbot.service import ChatbotService as DoctorChatbotService
        except ImportError as error:
            raise RuntimeError(
                "The doctor Chat_bot package is unavailable. Mount or install the Chat_bot project "
                "and set USE_MOCK_CHATBOT=true for local mock mode."
            ) from error

        self._service = DoctorChatbotService()

    def send_message(
        self,
        message: str,
        role: str,
        context: dict | None = None,
        image_base64: str | None = None,
        image_mime: str = "image/jpeg",
    ) -> dict:
        if role != "doctor":
            raise RuntimeError("The existing doctor chatbot integration supports only doctor conversations")
        conversation_id = str((context or {}).get("conversation_id") or "mednexa-v2-doctor")
        return self._service.send_message(
            message=message,
            user_role="doctor",
            conversation_id=conversation_id,
            context=context,
            image_base64=image_base64,
            image_mime=image_mime,
        )
