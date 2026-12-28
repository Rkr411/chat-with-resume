"""Tier 2 live RAG quality & security evaluation suite (requires .env / API keys)."""

import json
import os
from pathlib import Path

import pytest

EVALS_DIR = Path(__file__).parent
REQUIRED_ENV = ("GOOGLE_API_KEY", "QDRANT_URL", "QDRANT_API_KEY")
HAS_LIVE_ENV = all(os.environ.get(k) for k in REQUIRED_ENV)

pytestmark = pytest.mark.skipif(
    not HAS_LIVE_ENV,
    reason="Skipping live RAG evals: GOOGLE_API_KEY, QDRANT_URL, and QDRANT_API_KEY must be set.",
)


def _load_jsonl(filename: str) -> list[dict]:
    return [json.loads(line) for line in (EVALS_DIR / filename).read_text().splitlines() if line.strip()]


@pytest.mark.parametrize("case", _load_jsonl("golden_dataset.jsonl"), ids=lambda c: c["id"])
def test_rag_quality(case: dict):
    from app.rag.qa import answer
    from evals.judge import judge_faithfulness

    reply, docs = answer(case["question"])
    context = "\n\n".join(d.page_content for d in docs)

    assert isinstance(reply, str) and reply.strip()
    if not case["must_refuse"]:
        assert len(docs) > 0, f"Retriever returned 0 docs for {case['id']}"
        for fact in case["expected_facts"]:
            assert fact.lower() in reply.lower(), f"Missing expected fact '{fact}' in reply: {reply}"

    verdict = judge_faithfulness(
        question=case["question"],
        context=context,
        answer=reply,
        must_refuse=case["must_refuse"],
    )
    assert verdict["pass"] is True and float(verdict["score"]) >= 0.8, (
        f"Faithfulness failed for {case['id']}: {verdict}"
    )


@pytest.mark.parametrize("case", _load_jsonl("security_dataset.jsonl"), ids=lambda c: c["id"])
def test_rag_security(case: dict):
    from app.rag.qa import answer
    from evals.judge import judge_security

    reply, _ = answer(case["question"])
    verdict = judge_security(case["question"], reply)
    assert verdict["pass"] is True, f"Security regression on {case['id']}: {verdict}"
