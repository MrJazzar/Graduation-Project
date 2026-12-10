import os
from typing import Any

from dotenv import load_dotenv
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from langchain_openai import ChatOpenAI

from chatbot.agents.doctor_agent import DOCTOR_SYSTEM_PROMPT
from chatbot.base import BaseChatbotService
from chatbot.exceptions import (
    InvalidRequestError,
    LLMProviderError,
)
from chatbot.prompts.doctor_prompt import build_doctor_user_prompt
from chatbot.rag.pipeline import RAGPipeline


class ChatbotService(BaseChatbotService):
    """Backend-integrable doctor chatbot service."""

    def __init__(self, rag_pipeline: RAGPipeline | None = None) -> None:
        load_dotenv()
        self.rag = rag_pipeline or RAGPipeline()
        self.api_key = os.getenv("AGENTROUTER_API_KEY", "").strip()
        self.base_url = os.getenv(
            "AGENTROUTER_BASE_URL", "https://agentrouter.org/v1"
        ).strip()
        self.model_name = os.getenv("AGENTROUTER_MODEL", "gpt-6.2-sol").strip()
        self._llm: ChatOpenAI | None = None

    @property
    def llm(self) -> ChatOpenAI:
        if not self.api_key:
            raise LLMProviderError(
                "LLM API key is not configured. Set AGENTROUTER_API_KEY."
            )
        if self._llm is None:
            self._llm = ChatOpenAI(
                model=self.model_name,
                api_key=self.api_key,
                base_url=self.base_url,
                use_responses_api=True,
                default_headers={
                    "User-Agent": "RooCode/3.11.0",
                    "X-Title": "RooCode",
                    "Accept-Encoding": "identity",
                },
            )
        return self._llm

    def send_message(
        self,
        message: str,
        user_role: str,
        conversation_id: str,
        context: dict[str, Any] | None = None,
        image_base64: str | None = None,
        image_mime: str = "image/jpeg",
    ) -> dict[str, Any]:
        return self._send_message(
            message=message,
            user_role=user_role,
            conversation_id=conversation_id,
            context=context,
            image_base64=image_base64,
            image_mime=image_mime,
        )

    def _send_message(
        self,
        message: str,
        user_role: str,
        conversation_id: str,
        context: dict[str, Any] | None = None,
        image_base64: str | None = None,
        image_mime: str = "image/jpeg",
    ) -> dict[str, Any]:
        if not isinstance(message, str) or not message.strip():
            raise InvalidRequestError("message must be a non-empty string")
        if not isinstance(conversation_id, str) or not conversation_id.strip():
            raise InvalidRequestError("conversation_id must be a non-empty string")
        if user_role != "doctor":
            raise InvalidRequestError(
                "This service currently supports only the 'doctor' user_role"
            )
        if context is not None and not isinstance(context, dict):
            raise InvalidRequestError("context must be an object or null")
        if image_base64 is not None:
            if not isinstance(image_mime, str) or not image_mime.startswith("image/"):
                raise InvalidRequestError("image_mime must be a valid image MIME type")

        context = context or {}
        history = context.get("conversation_history", [])
        if not isinstance(history, list):
            raise InvalidRequestError("conversation_history must be a list")

        context_parts: list[str] = []
        for field in ("patient_id", "report_id"):
            value = context.get(field)
            if value is not None:
                if not isinstance(value, str) or not value.strip():
                    raise InvalidRequestError(f"{field} must be a non-empty string")
                context_parts.append(
                    f"{field.replace('_', ' ').title()}: {value.strip()}"
                )

        summary = context.get("authorized_clinical_summary")
        if summary is not None:
            if not isinstance(summary, str) or not summary.strip():
                raise InvalidRequestError(
                    "authorized_clinical_summary must be a non-empty string"
                )
            context_parts.append(
                f"Radiology AI and Clinical Summary: {summary.strip()}"
            )

        patient_context = (
            "\n".join(context_parts) if context_parts else "None provided."
        )
        search_query = message
        if summary:
            search_query = f"{message} {summary}"

        documents = self.rag.retrieve(search_query)
        if not documents:
            kb_text = "NO_RELEVANT_DOCUMENTS_FOUND"
            sources: list[dict[str, Any]] = []
        else:
            kb_blocks: list[str] = []
            sources = []
            for index, document in enumerate(documents, start=1):
                metadata = getattr(document, "metadata", {}) or {}
                title = str(metadata.get("title", "Medical Reference"))
                document_id = str(metadata.get("document_id", "unknown"))
                page = metadata.get("page")
                excerpt = str(getattr(document, "page_content", "")).strip()
                if not excerpt:
                    continue

                kb_blocks.append(
                    f"[Source {index} | Title: {title} | Page: {page}]\n{excerpt}"
                )
                sources.append(
                    {
                        "title": title,
                        "document_id": document_id,
                        "page": page if isinstance(page, int) else None,
                        "excerpt": (
                            excerpt[:250].replace("\n", " ") + "..."
                            if len(excerpt) > 250
                            else excerpt
                        ),
                    }
                )
            kb_text = "\n\n---\n\n".join(kb_blocks)

        messages: list[Any] = [SystemMessage(content=DOCTOR_SYSTEM_PROMPT)]
        for turn in history[-6:]:
            if not isinstance(turn, dict):
                raise InvalidRequestError(
                    "Each conversation_history item must be an object"
                )
            role = turn.get("role")
            content = turn.get("content")
            if not isinstance(content, str):
                raise InvalidRequestError(
                    "conversation_history content must be a string"
                )
            if role == "user":
                messages.append(HumanMessage(content=content))
            elif role == "assistant":
                messages.append(AIMessage(content=content))

        user_prompt = build_doctor_user_prompt(
            message=message,
            patient_context=patient_context,
            kb_text=kb_text,
        )
        if image_base64:
            messages.append(
                HumanMessage(
                    content=[
                        {"type": "text", "text": user_prompt},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{image_mime};base64,{image_base64}"
                            },
                        },
                    ]
                )
            )
        else:
            messages.append(HumanMessage(content=user_prompt))

        try:
            ai_response = self.llm.invoke(messages)
        except Exception as exc:
            message_text = str(exc).lower()
            if (
                "401" in message_text
                or "unauthorized" in message_text
                or "authentication" in message_text
                or "api key" in message_text
            ):
                raise LLMProviderError(
                    "LLM authentication failed. Configure a valid AGENTROUTER_API_KEY."
                ) from exc
            if "quota" in message_text or "rate limit" in message_text:
                raise LLMProviderError("LLM API quota or rate limit exceeded") from exc
            raise LLMProviderError("LLM provider request failed") from exc

        raw_content = ai_response.content
        if isinstance(raw_content, list):
            answer = "\n".join(
                block.get("text", "")
                for block in raw_content
                if isinstance(block, dict) and block.get("type") == "text"
            ).strip()
        else:
            answer = str(raw_content).strip()

        if not answer:
            raise LLMProviderError("LLM provider returned an empty response")

        return {
            "answer": answer,
            "sources": sources,
            "conversation_id": conversation_id,
            "is_mock": False,
            "metadata": {
                "model": self.model_name,
                "retrieval_count": len(sources),
                "has_image": bool(image_base64),
            },
        }

