from app.integrations.chatbot.base import ChatbotService


class MockChatbotService(ChatbotService):
    def send_message(
        self,
        message: str,
        role: str,
        context: dict | None = None,
        image_base64: str | None = None,
        image_mime: str = "image/jpeg",
    ) -> dict:
        if role == "doctor":
            if image_base64:
                answer = "Demonstration response: image analysis is unavailable while the mock chatbot is enabled."
            else:
                answer = ("Demonstration response: The mock assistant can help summarize this case, "
                          "but it does not provide clinical recommendations. Please review the original records.")
        else:
            answer = ("This is a demonstration response. Please consult your healthcare provider for "
                      "medical advice. I cannot provide a real diagnosis.")
        return {
            "answer": answer,
            "sources": [{"title": "MedNexa demonstration source", "type": "mock"}],
            "is_mock": True,
        }
