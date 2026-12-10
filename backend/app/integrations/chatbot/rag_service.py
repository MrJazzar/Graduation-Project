from app.integrations.chatbot.base import ChatbotService


class RAGChatbotService(ChatbotService):
    """Placeholder for a future RAG and LLM integration."""
    def send_message(self, message: str, role: str, context: dict | None = None) -> dict:
        raise RuntimeError("RAG chatbot integration is not configured")
