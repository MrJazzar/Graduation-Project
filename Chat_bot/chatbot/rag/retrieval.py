from typing import Any


class Retriever:
    def __init__(self, vector_store: Any, result_count: int, min_relevance: float):
        self.vector_store = vector_store
        self.result_count = result_count
        self.min_relevance = min_relevance

    def retrieve(self, query: str) -> list[Any]:
        try:
            ranked_docs = self.vector_store.similarity_search_with_relevance_scores(
                query, k=self.result_count
            )
        except Exception as exc:
            raise exc

        return [
            doc
            for doc, score in ranked_docs
            if isinstance(score, (int, float)) and score >= self.min_relevance
        ]
