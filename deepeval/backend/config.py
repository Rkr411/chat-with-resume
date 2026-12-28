"""Central configuration for the DeepEval Dashboard backend."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")
load_dotenv(BASE_DIR.parent / ".env")

_INTERNAL_APP_URL = os.getenv("APP_INTERNAL_URL", "").rstrip("/")
CHATBOT_URL = (os.getenv("CHATBOT_URL", "") or _INTERNAL_APP_URL).rstrip("/")
RAG_URL = (os.getenv("RAG_URL", "") or _INTERNAL_APP_URL).rstrip("/")

# Use /tmp on read-only serverless filesystems (e.g., Vercel)
if os.getenv("DEEPEVAL_DB_PATH"):
    DB_PATH = Path(os.getenv("DEEPEVAL_DB_PATH"))
elif os.getenv("VERCEL") or not os.access(BASE_DIR, os.W_OK):
    DB_PATH = Path("/tmp/deepeval_runs.db")
else:
    DB_PATH = BASE_DIR / "deepeval_runs.db"

PROVIDER_MODELS = {
    "gemini": [
        "gemini-2.5-flash",
        "gemini-2.5-pro",
        "gemini-2.0-flash",
    ],
    "groq": [
        "openai/gpt-oss-120b",
        "llama-3.3-70b-versatile",
        "gemma2-9b-it",
    ],
    "openai": [
        "gpt-4o-mini",
        "gpt-4o",
        "gpt-4.1-mini",
    ],
    "local": [
        os.getenv("OLLAMA_DEFAULT_MODEL", "gemma3:1b"),
        "llama3.2:3b",
        "qwen2.5:7b",
    ],
}

DEFAULT_PROVIDER = os.getenv("DEFAULT_JUDGE_PROVIDER", "gemini").lower()
if DEFAULT_PROVIDER not in PROVIDER_MODELS:
    DEFAULT_PROVIDER = "gemini"

DEFAULT_MODEL = os.getenv("DEFAULT_JUDGE_MODEL", PROVIDER_MODELS[DEFAULT_PROVIDER][0])


def get_provider_status(provider: str) -> dict:
    """Return configuration status and setup instructions for a Judge LLM provider."""
    p = provider.lower()
    if p == "gemini":
        key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        return {
            "provider": "gemini",
            "configured": bool(key),
            "message": "GEMINI_API_KEY / GOOGLE_API_KEY is set."
            if key
            else "Missing GEMINI_API_KEY or GOOGLE_API_KEY in deepeval-dashboard/.env.",
        }
    if p == "groq":
        key = os.getenv("GROQ_API_KEY")
        return {
            "provider": "groq",
            "configured": bool(key),
            "message": "GROQ_API_KEY is set."
            if key
            else "Missing GROQ_API_KEY in deepeval-dashboard/.env.",
        }
    if p == "openai":
        key = os.getenv("OPENAI_API_KEY")
        return {
            "provider": "openai",
            "configured": bool(key),
            "message": "OPENAI_API_KEY is set."
            if key
            else "Missing OPENAI_API_KEY in deepeval-dashboard/.env.",
        }
    if p == "local":
        url = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
        return {
            "provider": "local",
            "configured": True,
            "base_url": url,
            "message": f"Local Ollama configured at {url} (ensure `ollama serve` is running).",
        }
    return {"provider": p, "configured": False, "message": f"Unknown provider: {p}"}
