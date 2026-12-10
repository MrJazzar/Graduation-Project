import argparse
import os
from pathlib import Path

import chromadb
from dotenv import load_dotenv
from langchain_chroma import Chroma
from langchain_core.documents import Document
from pypdf import PdfReader

from .embeddings import create_embeddings
from .chunking import chunk_documents


def load_pdf_documents(pdf_path: str) -> list[Document]:
    reader = PdfReader(pdf_path)
    title = Path(pdf_path).stem
    documents: list[Document] = []
    for page_number, page in enumerate(reader.pages, start=1):
        text = (page.extract_text() or "").strip()
        if text:
            documents.append(
                Document(
                    page_content=text,
                    metadata={
                        "title": title,
                        "document_id": f"doc_{Path(pdf_path).stem.lower().replace(' ', '_')}",
                        "page": page_number,
                    },
                )
            )
    return documents


def ingest_directory(input_directory: str, chroma_path: str, collection_name: str) -> int:
    documents: list[Document] = []
    for pdf_path in sorted(Path(input_directory).glob("*.pdf")):
        documents.extend(load_pdf_documents(str(pdf_path)))

    if not documents:
        raise ValueError(f"No PDF documents found in {input_directory}")

    chunks = chunk_documents(documents)
    embeddings = create_embeddings(
        os.getenv("EMBEDDING_MODEL", "BAAI/bge-base-en-v1.5")
    )
    client = chromadb.PersistentClient(path=chroma_path)
    Chroma.from_documents(
        chunks,
        embedding=embeddings,
        client=client,
        collection_name=collection_name,
    )
    return len(chunks)


if __name__ == "__main__":
    load_dotenv()
    parser = argparse.ArgumentParser(description="Ingest PDF files into ChromaDB")
    parser.add_argument("input_directory")
    parser.add_argument(
        "--chroma-path",
        default=os.getenv("CHROMA_DB_PATH", "storage/chroma_db"),
    )
    parser.add_argument(
        "--collection",
        default=os.getenv("CHROMA_COLLECTION", "mednexa_medical_kb"),
    )
    args = parser.parse_args()
    print(
        f"Ingested {ingest_directory(args.input_directory, args.chroma_path, args.collection)} chunks"
    )
