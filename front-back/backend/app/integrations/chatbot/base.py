from abc import ABC, abstractmethod


class ChatbotService(ABC):
    @abstractmethod
    def send_message(
        self,
        message: str,
        role: str,
        context: dict | None = None,
        image_base64: str | None = None,
        image_mime: str = "image/jpeg",
    ) -> dict:
        raise NotImplementedError
