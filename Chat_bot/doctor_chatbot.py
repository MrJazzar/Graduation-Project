"""Backward-compatible entry point for existing Streamlit/demo callers.

New backend integrations should import chatbot.ChatbotService.
"""

from typing import Any

from chatbot.service import ChatbotService

_default_service = ChatbotService()


def send_message(
    message: str,
    conversation_id: str,
    context: dict[str, Any] | None = None,
    image_base64: str | None = None,
    image_mime: str = "image/jpeg",
) -> dict[str, Any]:
    return _default_service._send_message(
        message=message,
        user_role="doctor",
        conversation_id=conversation_id,
        context=context,
        image_base64=image_base64,
        image_mime=image_mime,
    )

