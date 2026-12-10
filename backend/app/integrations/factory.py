from app.core.config import get_settings
from app.integrations.radiology.ai_service import RealRadiologyService
from app.integrations.radiology.base import RadiologyService
from app.integrations.radiology.mock_service import MockRadiologyService
from app.integrations.chatbot.base import ChatbotService
from app.integrations.chatbot.mock_service import MockChatbotService
from app.integrations.chatbot.rag_service import RAGChatbotService


def get_radiology_service() -> RadiologyService:
    settings = get_settings()
    if settings.use_mock_radiology:
        return MockRadiologyService()
    return RealRadiologyService()


def get_chatbot_service() -> ChatbotService:
    settings = get_settings()
    if settings.use_mock_chatbot:
        return MockChatbotService()
    return RAGChatbotService()
