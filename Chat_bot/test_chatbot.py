from chatbot.exceptions import InvalidRequestError
from chatbot.service import ChatbotService


class EmptyRAG:
    def retrieve(self, query):
        return []


def test_invalid_role():
    service = ChatbotService(rag_pipeline=EmptyRAG())
    try:
        service.send_message("test", "patient", "conversation-1")
    except InvalidRequestError:
        return
    raise AssertionError("Patient role was accepted")


def test_missing_api_key_returns_provider_error(monkeypatch):
    monkeypatch.setenv("AGENTROUTER_API_KEY", "")
    service = ChatbotService(rag_pipeline=EmptyRAG())
    try:
        service.send_message(
            "What is a glioma?",
            "doctor",
            "550e8400-e29b-41d4-a716-446655440000",
        )
    except Exception as exc:
        assert exc.__class__.__name__ == "LLMProviderError"
        return
    raise AssertionError("Missing API key did not produce an error")

