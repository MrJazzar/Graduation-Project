from abc import ABC, abstractmethod
from typing import Any


class BaseChatbotService(ABC):
    @abstractmethod
    def send_message(
        self,
        message: str,
        user_role: str,
        conversation_id: str,
        context: dict[str, Any] | None = None,
        image_base64: str | None = None,
        image_mime: str = "image/jpeg",
    ) -> dict[str, Any]:
        raise NotImplementedError

