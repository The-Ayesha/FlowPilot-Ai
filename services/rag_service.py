from services.embedding_service import EmbeddingService
from services.retrieval_service import RetrievalService
from services.llm_service import LLMService


class RAGService:
    """
    Complete Retrieval-Augmented Generation pipeline.
    """

    def __init__(self):
        self.embedding_service = EmbeddingService()
        self.retrieval_service = RetrievalService()
        self.llm_service = LLMService()

    def answer(
        self,
        question,
        agent,
        conversation_history=None,
        limit=5,
    ):
        """
        Generate an answer using:
        - Agent configuration
        - Agent-specific knowledge base
        - Vector retrieval
        - Conversation history
        """

        if not question or not question.strip():
            raise ValueError("Question cannot be empty.")

        # 1. Create embedding for user question
        query_embedding = self.embedding_service.create_embedding(
            question
        )

        # 2. Retrieve relevant chunks for this specific agent
        chunks = self.retrieval_service.search(
            query_embedding=query_embedding,
            organization_id=agent.organization_id,
            agent_id=agent.id,
            limit=limit,
        )

        # 3. Build knowledge-base context
        context_parts = []

        for chunk in chunks:
            page = chunk.metadata.get("page", "N/A")
            source = chunk.metadata.get("source", "Unknown")

            context_parts.append(
                f"[Source: {source} | Page: {page}]\n"
                f"{chunk.content}"
            )

        context = "\n\n".join(context_parts)

        # 4. Generate final AI answer
        llm_result = self.llm_service.generate_answer(
            question=question,
            context=context,
            system_prompt=agent.system_prompt,
            ai_model=agent.ai_model,
            temperature=agent.temperature,
            conversation_history=conversation_history,
        )

        # 5. Return answer, token usage, and source information
        return {
            "answer": llm_result["answer"],
            "prompt_tokens": llm_result["prompt_tokens"],
            "completion_tokens": llm_result["completion_tokens"],
            "total_tokens": llm_result["total_tokens"],
            "sources": [
                {
                    "chunk_id": chunk.id,
                    "page": chunk.metadata.get("page"),
                    "source": chunk.metadata.get("source"),
                    "distance": float(chunk.distance),
                }
                for chunk in chunks
            ],
        }