"""Answer generation with a Groq-hosted LLM.

Set GROQ_API_KEY (and optionally GROQ_MODEL) in the environment or backend/.env.
"""
import os
from typing import Optional

DEFAULT_MODEL = "openai/gpt-oss-120b"  # Groq retires models: check https://console.groq.com/docs/models

SYSTEM_PROMPT = (
    "You are FinGPT, a financial analysis assistant. Answer the user's question using ONLY the "
    "numbered sources provided. Cite every claim with the source number in square brackets, e.g. [1] "
    "or [2][3]. Quote figures exactly as they appear in the sources. If the sources do not contain "
    "the answer, say so plainly instead of guessing. Be concise and use short paragraphs or bullets."
)


def model_name() -> str:
    return os.getenv("GROQ_MODEL") or DEFAULT_MODEL


def is_configured() -> bool:
    return bool(os.getenv("GROQ_API_KEY"))


_client = None


def _get_client():
    global _client
    if _client is None:
        from groq import Groq
        _client = Groq(api_key=os.getenv("GROQ_API_KEY"))
    return _client


def generate_answer(question: str, context: str) -> Optional[str]:
    """Return the model's answer, or None when no API key is configured."""
    if not is_configured():
        return None
    resp = _get_client().chat.completions.create(
        model=model_name(),
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Sources:\n{context}\n\nQuestion: {question}"},
        ],
        temperature=0.1,
        max_tokens=1024,
    )
    return (resp.choices[0].message.content or "").strip()
