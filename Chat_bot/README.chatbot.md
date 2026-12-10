# MedNexa Doctor AI Chatbot

## Integration

Use the modular service from the main FastAPI backend:

```python
from chatbot import ChatbotService

chatbot = ChatbotService()
response = chatbot.send_message(
    message="What MRI sequences may help characterize this lesion?",
    user_role="doctor",
    conversation_id="550e8400-e29b-41d4-a716-446655440000",
    context={
        "patient_id": "pt_1042",
        "report_id": "rep_8891",
        "authorized_clinical_summary": "Authorized radiology summary.",
        "conversation_history": [],
    },
)
```

This module does not expose HTTP routes or manage conversations. The backend owns authentication, authorization, persistence, and API contracts.

## Configuration

Copy `.env.example` to `.env` and provide credentials. Never commit `.env`.

- `AGENTROUTER_API_KEY`: configured LLM provider API key.
- `AGENTROUTER_BASE_URL`: OpenAI-compatible provider URL.
- `AGENTROUTER_MODEL`: provider model name.
- `CHROMA_DB_PATH`: persistent ChromaDB directory.
- `CHROMA_COLLECTION`: collection name.
- `EMBEDDING_MODEL`: Hugging Face embedding model.
- `RAG_RESULT_COUNT`: maximum retrieved passages.
- `RAG_MIN_RELEVANCE`: minimum retrieval relevance score.

## PDF Ingestion

```powershell
python -m chatbot.rag.ingestion .\medical_documents
```

The ingestion command reads PDF files, preserves PDF page numbers in metadata, creates chunks, and rebuilds/appends the configured collection.

## Example Output

```json
{
  "answer": "For further characterization, the literature may support diffusion and post-contrast sequences. This is decision support for clinician review.",
  "sources": [
    {
      "title": "Osborn Brain",
      "document_id": "doc_osborn_brain",
      "page": 12,
      "excerpt": "Retrieved passage..."
    }
  ],
  "conversation_id": "550e8400-e29b-41d4-a716-446655440000",
  "is_mock": false,
  "metadata": {
    "model": "configured-model",
    "retrieval_count": 1,
    "has_image": false
  }
}
```

If retrieval finds no relevant passages, `sources` is empty and `retrieval_count` is zero. The response must communicate that the knowledge base has no relevant source rather than fabricating citations.

## Clinical Safety

The component is an academic decision-support prototype. It must not present itself as a diagnosis or replace clinician judgment.

