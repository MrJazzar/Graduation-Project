from abc import ABC, abstractmethod


class ChatbotService(ABC):
    @abstractmethod
    def send_message(self, message: str, role: str, context: dict | None = None) -> dict:
        raise NotImplementedError
