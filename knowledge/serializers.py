
from rest_framework import serializers

from .models import (
    KnowledgeBase,
    KnowledgeSource,
    Document,
    DocumentChunk,
)


# =========================================================
# Knowledge Base Serializer
# =========================================================

class KnowledgeBaseSerializer(serializers.ModelSerializer):

    class Meta:
        model = KnowledgeBase
        fields = [
            "id",
            "organization",
            "agent",
            "name",
            "description",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "organization",
            "agent",
            "created_at",
            "updated_at",
        ]


# =========================================================
# Knowledge Source Serializer
# =========================================================

class KnowledgeSourceSerializer(serializers.ModelSerializer):

    class Meta:
        model = KnowledgeSource
        fields = [
            "id",
            "knowledge_base",
            "source_type",
            "url",
            "text",
            "status",
            "error_message",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "knowledge_base",
            "status",
            "error_message",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):

        source_type = attrs.get(
            "source_type",
            getattr(self.instance, "source_type", None),
        )

        url = attrs.get("url")
        text = attrs.get("text")

        if source_type == "url":

            if not url:
                raise serializers.ValidationError(
                    {
                        "url": "URL is required for URL source."
                    }
                )

        elif source_type == "text":

            if not text or not text.strip():
                raise serializers.ValidationError(
                    {
                        "text": "Text is required for text source."
                    }
                )

        elif source_type == "document":

            raise serializers.ValidationError(
                {
                    "source_type": (
                        "Document sources must be created "
                        "through the document upload API."
                    )
                }
            )

        else:

            raise serializers.ValidationError(
                {
                    "source_type": "Invalid source type."
                }
            )

        return attrs


# =========================================================
# Document Serializer
# =========================================================

class DocumentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Document

        fields = [
            "id",
            "organization",
            "knowledge_base",
            "source",
            "file",
            "original_filename",
            "status",
            "error_message",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "organization",
            "knowledge_base",
            "source",
            "original_filename",
            "status",
            "error_message",
            "created_at",
            "updated_at",
        ]

    def validate_file(self, value):

        allowed_extensions = [
            ".pdf",
            ".txt",
            ".docx",
        ]

        filename = value.name.lower()

        if not any(
            filename.endswith(extension)
            for extension in allowed_extensions
        ):
            raise serializers.ValidationError(
                "Only PDF, TXT, and DOCX files are allowed."
            )

        return value


# =========================================================
# Document Chunk Serializer
# =========================================================

class DocumentChunkSerializer(serializers.ModelSerializer):

    class Meta:
        model = DocumentChunk

        fields = [
            "id",
            "document",
            "content",
            "chunk_index",
            "metadata",
            "embedding",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]
