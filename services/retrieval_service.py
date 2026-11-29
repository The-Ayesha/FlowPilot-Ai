from pgvector.django import L2Distance

from knowledge.models import DocumentChunk


class RetrievalService:
    """
    Retrieves the most relevant document chunks using pgvector.
    """

    def search(
        self,
        query_embedding,
        organization_id,
        agent_id=None,
        knowledge_base_id=None,
        limit=5,
    ):
        if not query_embedding:
            return []

        queryset = DocumentChunk.objects.filter(
            document__organization_id=organization_id,
        ).exclude(
            embedding=None,
        )

        if agent_id is not None:
            queryset = queryset.filter(
                document__knowledge_base__agent_id=agent_id,
            )

        if knowledge_base_id is not None:
            queryset = queryset.filter(
                document__knowledge_base_id=knowledge_base_id,
            )

        chunks = (
            queryset
            .annotate(
                distance=L2Distance(
                    "embedding",
                    query_embedding,
                )
            )
            .order_by("distance")[:limit]
        )

        return list(chunks)