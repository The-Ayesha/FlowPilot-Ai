import os

from openai import OpenAI


class LLMService:
    """
    Handles AI chat completions through OpenRouter.
    """

    def __init__(self):
        self.api_key = os.getenv("OPENROUTER_API_KEY")
        self.base_url = os.getenv(
            "OPENROUTER_BASE_URL",
            "https://openrouter.ai/api/v1",
        )
        self.default_model = os.getenv(
            "OPENROUTER_LLM_MODEL",
            "openai/gpt-4o-mini",
        )

        if not self.api_key:
            raise ValueError(
                "OPENROUTER_API_KEY is not configured."
            )

        self.client = OpenAI(
            api_key=self.api_key,
            base_url=self.base_url,
        )

    def generate_answer(
        self,
        question,
        context,
        system_prompt,
        ai_model=None,
        temperature=0.7,
        conversation_history=None,
    ):
        """
        Generate an answer using the agent configuration,
        RAG context, and conversation history.
        """

        if not question or not question.strip():
            raise ValueError("Question cannot be empty.")

        if not system_prompt or not system_prompt.strip():
            system_prompt = (
                "You are a helpful AI support agent. "
                "Answer accurately using the provided knowledge base."
            )

        model = ai_model or self.default_model

        messages = [
            {
                "role": "system",
                "content": system_prompt,
            }
        ]

        if conversation_history:
            messages.extend(conversation_history)

        user_prompt = f"""
Use the following knowledge-base context to answer the user's question.

Knowledge Base Context:
{context}

User Question:
{question}

Instructions:
- Answer using the provided context.
- Do not invent information.
- If the answer is not available in the context, say that the information
  is not available in the knowledge base.
"""

        messages.append(
            {
                "role": "user",
                "content": user_prompt,
            }
        )

        response = self.client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=temperature,
        )

        usage = response.usage

        return {
            "answer": response.choices[0].message.content,
            "prompt_tokens": usage.prompt_tokens if usage else 0,
            "completion_tokens": usage.completion_tokens if usage else 0,
            "total_tokens": usage.total_tokens if usage else 0,
        }