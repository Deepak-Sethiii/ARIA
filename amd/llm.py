"""
ARIA — Groq LLM Integration Layer
Centralizes all LLM calls through Groq API using LLaMA 3.3 70B.
"""
import os, json
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ"))

MODEL = "llama-3.3-70b-versatile"
FAST_MODEL = "llama-3.1-8b-instant"


def chat(messages: list[dict], model: str = MODEL, temperature: float = 0.7, max_tokens: int = 4096) -> str:
    """Synchronous chat completion."""
    resp = client.chat.completions.create(
        model=model,
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
    )
    return resp.choices[0].message.content


def chat_json(messages: list[dict], model: str = MODEL, temperature: float = 0.4, max_tokens: int = 4096) -> dict:
    """Chat completion with JSON output parsing."""
    messages = messages.copy()
    messages[-1]["content"] += "\n\nIMPORTANT: Respond with valid JSON only. No markdown, no code fences, no extra text."
    resp = client.chat.completions.create(
        model=model,
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
        response_format={"type": "json_object"},
    )
    raw = resp.choices[0].message.content
    return json.loads(raw)


def stream_chat(messages: list[dict], model: str = MODEL, temperature: float = 0.7, max_tokens: int = 4096):
    """Streaming chat completion — yields content chunks."""
    stream = client.chat.completions.create(
        model=model,
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
        stream=True,
    )
    for chunk in stream:
        delta = chunk.choices[0].delta
        if delta.content:
            yield delta.content
