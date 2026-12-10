from typing import TypedDict


class Source(TypedDict):
    title: str
    document_id: str
    page: int | None
    excerpt: str


class ChatbotMetadata(TypedDict):
    model: str
    retrieval_count: int
    has_image: bool


class ChatbotResponse(TypedDict):
    answer: str
    sources: list[Source]
    conversation_id: str
    is_mock: bool
    metadata: ChatbotMetadata

