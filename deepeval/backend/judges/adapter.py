"""Configurable Judge LLM Adapter supporting Gemini, Groq, OpenAI, and Local Ollama."""

import json
import os
import re
import httpx

from backend.config import PROVIDER_MODELS, get_provider_status


class JudgeConfigurationError(RuntimeError):
    """Raised when the selected Judge LLM provider is missing credentials or unreachable."""


def _extract_json(text: str) -> dict:
    cleaned = text.strip()
    match = re.search(r"\{.*\}", cleaned, re.DOTALL)
    if not match:
        raise ValueError(f"Judge LLM did not return valid JSON: {cleaned[:200]}")
    return json.loads(match.group(0))


async def evaluate_with_judge(
    provider: str,
    model: str,
    prompt: str,
) -> tuple[dict, str]:
    """Execute an evaluation prompt against the selected Judge LLM provider."""
    provider = provider.lower()
    if model == "auto" or not model:
        model = PROVIDER_MODELS.get(provider, ["gemini-2.5-flash"])[0]

    status = get_provider_status(provider)
    if not status["configured"]:
        raise JudgeConfigurationError(status["message"])

    judge_label = f"{provider}/{model}"

    if provider == "gemini":
        api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model}:generateContent?key={api_key}"
        )
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.0,
                "responseMimeType": "application/json",
            },
        }
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code >= 400:
                raise JudgeConfigurationError(
                    f"Gemini API error ({resp.status_code}): {resp.text[:250]}"
                )
            data = resp.json()
        text = data["candidates"][0]["content"]["parts"][0]["text"]
        return _extract_json(text), judge_label

    if provider in ("groq", "openai"):
        if provider == "groq":
            api_key = os.getenv("GROQ_API_KEY")
            url = "https://api.groq.com/openai/v1/chat/completions"
        else:
            api_key = os.getenv("OPENAI_API_KEY")
            url = "https://api.openai.com/v1/chat/completions"

        headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
        payload = {
            "model": model,
            "temperature": 0.0,
            "messages": [
                {"role": "system", "content": "You are a strict DeepEval AI judge. Output valid JSON only."},
                {"role": "user", "content": prompt},
            ],
        }
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code >= 400:
                raise JudgeConfigurationError(
                    f"{provider.title()} API error ({resp.status_code}): {resp.text[:250]}"
                )
            data = resp.json()
        text = data["choices"][0]["message"]["content"]
        return _extract_json(text), judge_label

    if provider == "local":
        base_url = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
        url = f"{base_url}/api/generate"
        payload = {
            "model": model,
            "prompt": prompt,
            "stream": False,
            "format": "json",
            "options": {"temperature": 0.0},
        }
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                resp = await client.post(url, json=payload)
                if resp.status_code >= 400:
                    raise JudgeConfigurationError(
                        f"Ollama error ({resp.status_code}): {resp.text[:250]}"
                    )
                data = resp.json()
        except httpx.ConnectError as exc:
            raise JudgeConfigurationError(
                f"Cannot reach local Ollama at {base_url}. Start Ollama with `ollama serve` and pull `{model}`."
            ) from exc
        return _extract_json(data["response"]), judge_label

    raise JudgeConfigurationError(f"Unsupported judge provider: {provider}")
