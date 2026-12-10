class ChatbotError(Exception):
    """Base exception for chatbot integration."""


class InvalidRequestError(ChatbotError):
    """Raised for malformed or unsupported requests."""


class RetrievalError(ChatbotError):
    """Raised when document retrieval fails."""


class EmbeddingError(ChatbotError):
    """Raised when embeddings cannot be generated."""


class VectorDatabaseError(ChatbotError):
    """Raised when the vector database cannot be accessed."""


class LLMProviderError(ChatbotError):
    """Raised when the configured LLM provider fails."""


class NoRelevantDocumentsError(ChatbotError):
    """Raised only if callers opt into strict no-result behavior."""

