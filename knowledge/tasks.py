
import re

import requests
from bs4 import BeautifulSoup
from celery import shared_task
from docx import Document as DocxReader
from pypdf import PdfReader

from .models import KnowledgeSource, Document, DocumentChunk


def clean_text(text):
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def chunk_text(text, chunk_size=1000, overlap=200):
    chunks = []
    start = 0
    text_length = len(text)

    while start < text_length:
        end = start + chunk_size
        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        if end >= text_length:
            break

        start = end - overlap

    return chunks


def create_chunks_for_document(document, text, source_label, page=None):
    text = clean_text(text)

    if not text:
        raise ValueError("No readable text was found.")

    document.chunks.all().delete()

    chunks = chunk_text(text)

    for chunk_index, chunk in enumerate(chunks):
        metadata = {
            "document_id": document.id,
            "source": source_label,
        }

        if page is not None:
            metadata["page"] = page

        DocumentChunk.objects.create(
            document=document,
            content=chunk,
            chunk_index=chunk_index,
            metadata=metadata,
        )

    return len(chunks)


def extract_docx_text(file_path):
    """
    Extract text from DOCX paragraphs and tables.
    """
    doc = DocxReader(file_path)

    extracted_parts = []

    for paragraph in doc.paragraphs:
        text = paragraph.text.strip()

        if text:
            extracted_parts.append(text)

    for table in doc.tables:
        for row in table.rows:
            row_text = [
                cell.text.strip()
                for cell in row.cells
                if cell.text.strip()
            ]

            if row_text:
                extracted_parts.append(" | ".join(row_text))

    return "\n".join(extracted_parts)


@shared_task
def process_document(document_id):
    document = Document.objects.get(id=document_id)

    document.status = "processing"
    document.error_message = ""
    document.save(
        update_fields=[
            "status",
            "error_message",
            "updated_at",
        ]
    )

    try:
        document.chunks.all().delete()

        filename = document.original_filename.lower()

        # TXT file processing
        if filename.endswith(".txt"):
            with document.file.open("r") as file:
                text = file.read()

            text = clean_text(text)

            if not text:
                raise ValueError(
                    "No readable text was found in the TXT document."
                )

            chunks = chunk_text(text)

            for chunk_index, chunk in enumerate(chunks):
                DocumentChunk.objects.create(
                    document=document,
                    content=chunk,
                    chunk_index=chunk_index,
                    metadata={
                        "document_id": document.id,
                        "source": document.original_filename,
                    },
                )

            chunk_count = len(chunks)
            page_count = 1

        # PDF file processing
        elif filename.endswith(".pdf"):
            reader = PdfReader(document.file.path)

            extracted_pages = []

            for page_number, page in enumerate(
                reader.pages,
                start=1,
            ):
                page_text = page.extract_text() or ""
                page_text = clean_text(page_text)

                if page_text:
                    extracted_pages.append(
                        {
                            "page": page_number,
                            "text": page_text,
                        }
                    )

            chunk_index = 0

            for page_data in extracted_pages:
                chunks = chunk_text(page_data["text"])

                for chunk in chunks:
                    DocumentChunk.objects.create(
                        document=document,
                        content=chunk,
                        chunk_index=chunk_index,
                        metadata={
                            "document_id": document.id,
                            "source": document.original_filename,
                            "page": page_data["page"],
                        },
                    )

                    chunk_index += 1

            if chunk_index == 0:
                raise ValueError(
                    "No readable text was extracted from the PDF document."
                )

            chunk_count = chunk_index
            page_count = len(extracted_pages)

        # DOCX file processing
        elif filename.endswith(".docx"):
            text = extract_docx_text(document.file.path)
            text = clean_text(text)

            if not text:
                raise ValueError(
                    "No readable text was extracted from the DOCX document."
                )

            chunks = chunk_text(text)

            for chunk_index, chunk in enumerate(chunks):
                DocumentChunk.objects.create(
                    document=document,
                    content=chunk,
                    chunk_index=chunk_index,
                    metadata={
                        "document_id": document.id,
                        "source": document.original_filename,
                    },
                )

            chunk_count = len(chunks)

            # DOCX does not provide reliable page numbers.
            page_count = None

        else:
            raise ValueError(
                "Unsupported document type. "
                "Only PDF, TXT, and DOCX files are supported."
            )

        document.status = "completed"
        document.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        generate_document_embeddings.delay(document.id)

        return {
            "document_id": document.id,
            "status": "completed",
            "pages": page_count,
            "chunks": chunk_count,
        }

    except Exception as exc:
        document.status = "failed"
        document.error_message = str(exc)

        document.save(
            update_fields=[
                "status",
                "error_message",
                "updated_at",
            ]
        )

        raise


@shared_task
def process_text_source(source_id):
    source = KnowledgeSource.objects.get(id=source_id)

    source.status = "processing"
    source.error_message = ""
    source.save(
        update_fields=[
            "status",
            "error_message",
            "updated_at",
        ]
    )

    document = None

    try:
        if source.source_type != "text":
            raise ValueError(
                "This task only supports text sources."
            )

        text = clean_text(source.text)

        if not text:
            raise ValueError(
                "Text source cannot be empty."
            )

        document = Document.objects.create(
            organization=source.knowledge_base.organization,
            knowledge_base=source.knowledge_base,
            source=source,
            file=None,
            original_filename=f"text_source_{source.id}.txt",
            status="processing",
        )

        chunks_count = create_chunks_for_document(
            document=document,
            text=text,
            source_label=f"text_source_{source.id}",
        )

        document.status = "completed"
        document.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        source.status = "completed"
        source.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        generate_document_embeddings.delay(document.id)

        return {
            "source_id": source.id,
            "document_id": document.id,
            "status": "completed",
            "chunks": chunks_count,
        }

    except Exception as exc:
        source.status = "failed"
        source.error_message = str(exc)

        source.save(
            update_fields=[
                "status",
                "error_message",
                "updated_at",
            ]
        )

        if document:
            document.status = "failed"
            document.error_message = str(exc)

            document.save(
                update_fields=[
                    "status",
                    "error_message",
                    "updated_at",
                ]
            )

        raise


@shared_task
def process_url_source(source_id):
    source = KnowledgeSource.objects.get(id=source_id)

    source.status = "processing"
    source.error_message = ""
    source.save(
        update_fields=[
            "status",
            "error_message",
            "updated_at",
        ]
    )

    document = None

    try:
        if source.source_type != "url":
            raise ValueError(
                "This task only supports URL sources."
            )

        if not source.url:
            raise ValueError(
                "URL source cannot be empty."
            )

        response = requests.get(
            source.url,
            timeout=20,
            headers={
                "User-Agent": (
                    "Mozilla/5.0 "
                    "(compatible; FlowPilotAI/1.0)"
                )
            },
        )

        response.raise_for_status()

        soup = BeautifulSoup(
            response.text,
            "html.parser",
        )

        for tag in soup(
            [
                "script",
                "style",
                "noscript",
                "svg",
            ]
        ):
            tag.decompose()

        page_text = soup.get_text(
            separator=" ",
            strip=True,
        )

        page_text = clean_text(page_text)

        if not page_text:
            raise ValueError(
                "No readable text was extracted from the URL."
            )

        document = Document.objects.create(
            organization=source.knowledge_base.organization,
            knowledge_base=source.knowledge_base,
            source=source,
            file=None,
            original_filename=f"url_source_{source.id}.txt",
            status="processing",
        )

        chunks_count = create_chunks_for_document(
            document=document,
            text=page_text,
            source_label=source.url,
        )

        document.status = "completed"
        document.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        source.status = "completed"
        source.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        generate_document_embeddings.delay(document.id)

        return {
            "source_id": source.id,
            "document_id": document.id,
            "status": "completed",
            "chunks": chunks_count,
        }

    except Exception as exc:
        source.status = "failed"
        source.error_message = str(exc)

        source.save(
            update_fields=[
                "status",
                "error_message",
                "updated_at",
            ]
        )

        if document:
            document.status = "failed"
            document.error_message = str(exc)

            document.save(
                update_fields=[
                    "status",
                    "error_message",
                    "updated_at",
                ]
            )

        raise


@shared_task(rate_limit="10/m")
def generate_chunk_embedding(chunk_id):
    from services.embedding_service import EmbeddingService

    chunk = DocumentChunk.objects.get(id=chunk_id)

    if chunk.embedding is not None:
        return {
            "chunk_id": chunk.id,
            "status": "already_completed",
        }

    embedding_service = EmbeddingService()

    embedding = embedding_service.create_embedding(
        chunk.content
    )

    chunk.embedding = embedding

    chunk.save(
        update_fields=[
            "embedding",
        ]
    )

    return {
        "chunk_id": chunk.id,
        "status": "completed",
    }


@shared_task
def generate_document_embeddings(document_id):
    chunks = DocumentChunk.objects.filter(
        document_id=document_id,
        embedding__isnull=True,
    )

    processed = 0

    for chunk in chunks:
        generate_chunk_embedding.delay(chunk.id)
        processed += 1

    return {
        "document_id": document_id,
        "status": "queued",
        "chunks_queued": processed,
    }
