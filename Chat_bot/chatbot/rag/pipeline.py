import os
from typing import Any

import chromadb
from dotenv import load_dotenv
from langchain_chroma import Chroma

from chatbot.exceptions import EmbeddingError, RetrievalError, VectorDatabaseError
from .embeddings import create_embeddings
from .retrieval import Retriever


class RAGPipeline:
    def __init__(self) -> None:
        load_dotenv()
        self.chroma_path = os.getenv("CHROMA_DB_PATH", "storage/chroma_db").strip()
        self.collection_name = os.getenv(
            "CHROMA_COLLECTION", "mednexa_medical_kb"
        ).strip()
        self.embedding_model_name = os.getenv(
            "EMBEDDING_MODEL", "BAAI/bge-base-en-v1.5"
        ).strip()
        self.result_count = int(os.getenv("RAG_RESULT_COUNT", "4"))
        self.min_relevance = float(os.getenv("RAG_MIN_RELEVANCE", "0.35"))
        self._vector_store: Any | None = None
        self._retriever: Retriever | None = None

    @property
    def vector_store(self) -> Any:
        if self._vector_store is None:
            try:
                embeddings = create_embeddings(self.embedding_model_name)
            except Exception as exc:
                raise EmbeddingError("Failed to load embedding model") from exc

            try:
                client = chromadb.PersistentClient(path=self.chroma_path)
                self._vector_store = Chroma(
                    client=client,
                    collection_name=self.collection_name,
                    embedding_function=embeddings,
                )
            except Exception as exc:
                raise VectorDatabaseError(
                    f"Failed to open ChromaDB at '{self.chroma_path}'"
                ) from exc
        return self._vector_store

    @property
    def retriever(self) -> Retriever:
        if self._retriever is None:
            self._retriever = Retriever(
                self.vector_store, self.result_count, self.min_relevance
            )
        return self._retriever

    def retrieve(self, query: str) -> list[Any]:
        try:
            return self.retriever.retrieve(query)
        except (EmbeddingError, VectorDatabaseError):
            raise
        except Exception as exc:
            raise RetrievalError("Medical knowledge retrieval failed") from exc
