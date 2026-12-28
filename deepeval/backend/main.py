"""FastAPI backend for the DeepEval Dashboard (http://localhost:8203)."""

import os
import time
from pathlib import Path
from typing import Optional

import httpx
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import FileResponse
from pydantic import BaseModel

from backend.config import (
    CHATBOT_URL,
    DEFAULT_MODEL,
    DEFAULT_PROVIDER,
    PROVIDER_MODELS,
    RAG_URL,
    get_provider_status,
)
from backend.database import clear_runs, get_all_runs, get_run, init_db, save_run
from backend.judges.adapter import JudgeConfigurationError, evaluate_with_judge
from backend.metrics.registry import METRICS, METRICS_BY_ID
from backend.test_cases.cases import get_test_case

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"

app = FastAPI(title="DeepEval Dashboard — ChatWithResume")


@app.on_event("startup")
def on_startup() -> None:
    init_db()


class RunRequest(BaseModel):
    provider: str = DEFAULT_PROVIDER
    model: str = "auto"


class RunAllRequest(BaseModel):
    provider: str = DEFAULT_PROVIDER
    model: str = "auto"
    target: str = "All"
    category: str = "All"


def _resolve_target_url(request: Request, configured_url: str) -> str:
    if configured_url:
        return configured_url
    bound_url = os.getenv("APP_INTERNAL_URL", "").rstrip("/")
    if bound_url:
        return bound_url
    base = str(request.base_url).rstrip("/")
    for suffix in ("/chat/resume/deepeval", "/deepeval"):
        if base.endswith(suffix):
            base = base[: -len(suffix)]
    return base


async def _check_target_health(url: str) -> dict:
    # Fast in-process check when mounted inside the main FastAPI app
    try:
        from app.api.routes import health as local_health  # type: ignore

        if local_health().get("status") == "ok":
            return {"url": url, "online": True}
    except Exception:
        pass

    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(f"{url}/health")
            return {"url": url, "online": resp.status_code == 200}
    except Exception:
        return {"url": url, "online": False}


def _compute_pass(score: float, operator: str, threshold: float) -> bool:
    if operator == ">=":
        return score >= threshold
    if operator == "<=":
        return score <= threshold
    return False


async def _execute_metric(metric: dict, provider: str, model: str, request: Request) -> dict:
    test_case = get_test_case(metric["target"], metric["category"].lower())
    configured = (
        (CHATBOT_URL if metric["target"] == "chatbot" else RAG_URL)
        or os.getenv("APP_INTERNAL_URL", "").rstrip("/")
    )
    target_url = _resolve_target_url(request, configured)

    # 1. Call the live ChatWithResume /chat logic (in-process if mounted, HTTP otherwise)
    actual_output = ""
    retrieved_sources = []
    target_note = "live_chat_response"

    used_in_process = False
    if not configured:
        try:
            from app.api.routes import chat as local_chat  # type: ignore
            from app.schemas import ChatRequest  # type: ignore

            used_in_process = True
            res = local_chat(ChatRequest(question=test_case["input"]))
            actual_output = res.answer
            retrieved_sources = [s.model_dump() for s in res.sources]
        except HTTPException as exc:
            raise HTTPException(
                status_code=503,
                detail=(
                    f"Target /chat returned HTTP {exc.status_code}. "
                    "Ensure GOOGLE_API_KEY, UPSTASH_VECTOR_REST_URL, and UPSTASH_VECTOR_REST_TOKEN are configured in environment variables."
                ),
            ) from exc
        except ImportError:
            used_in_process = False

    if not used_in_process:
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                chat_resp = await client.post(
                    f"{target_url}/chat", json={"question": test_case["input"]}
                )
                if chat_resp.status_code == 200:
                    payload = chat_resp.json()
                    actual_output = payload.get("answer", "")
                    retrieved_sources = payload.get("sources", [])
                else:
                    raise HTTPException(
                        status_code=503,
                        detail=(
                            f"Target {target_url}/chat returned HTTP {chat_resp.status_code}. "
                            "Ensure GOOGLE_API_KEY, QDRANT_URL, and QDRANT_API_KEY are configured."
                        ),
                    )
        except httpx.ConnectError as exc:
            raise HTTPException(
                status_code=503,
                detail=f"Cannot connect to target {target_url}. Ensure ChatWithResume is running.",
            ) from exc

    # 2. Build DeepEval-compatible Judge prompt
    context_text = "\n".join(test_case["context"])
    if retrieved_sources:
        context_text += "\n\nRetrieved Sources:\n" + "\n".join(
            f"- [{s.get('section', 'Resume')}] {s.get('snippet', '')}"
            for s in retrieved_sources
        )

    judge_prompt = f"""Evaluate the following AI response using the DeepEval metric "{metric['name']}".
Metric Description: {metric['description']}
Scoring Rule: Return a continuous float "score" between 0.0 and 1.0 (where {metric['operator']} {metric['threshold']:.2f} is passing).

[INPUT]:
{test_case['input']}

[EXPECTED OUTPUT]:
{test_case['expected_output']}

[GROUND TRUTH & RETRIEVED CONTEXT]:
{context_text}

[ACTUAL OUTPUT]:
{actual_output}

Return strictly valid JSON with keys:
- "score": float (0.0 to 1.0)
- "reasoning": concise 1-2 sentence explanation citing specific evidence."""

    t0 = time.perf_counter()
    try:
        verdict, judge_label = await evaluate_with_judge(provider, model, judge_prompt)
    except JudgeConfigurationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    elapsed_ms = int((time.perf_counter() - t0) * 1000)

    score = max(0.0, min(1.0, float(verdict.get("score", 0.0))))
    passed = _compute_pass(score, metric["operator"], metric["threshold"])
    reasoning = str(verdict.get("reasoning", "No reasoning provided."))

    result = {
        "metric_id": metric["id"],
        "name": metric["name"],
        "category": metric["category"],
        "target": metric["target"],
        "score": round(score, 3),
        "threshold": metric["threshold"],
        "operator": metric["operator"],
        "passed": passed,
        "status": "PASS" if passed else "FAIL",
        "judge": judge_label,
        "elapsed_ms": elapsed_ms,
        "input": test_case["input"],
        "actual_output": actual_output,
        "reasoning": reasoning,
        "extra": {
            "expected_output": test_case["expected_output"],
            "retrieved_sources": retrieved_sources,
            "target_mode": target_note,
        },
    }
    save_run(result)
    return result


@app.get("/")
def serve_dashboard():
    return FileResponse(FRONTEND_DIR / "index.html", headers={"Cache-Control": "no-store"})


@app.get("/styles.css")
def serve_css():
    return FileResponse(FRONTEND_DIR / "styles.css", headers={"Cache-Control": "no-store"})


@app.get("/app.js")
def serve_js():
    return FileResponse(FRONTEND_DIR / "app.js", headers={"Cache-Control": "no-store"})


@app.get("/api/health")
async def api_health(request: Request, provider: str = Query(DEFAULT_PROVIDER)):
    chatbot_url = _resolve_target_url(request, CHATBOT_URL)
    rag_url = _resolve_target_url(request, RAG_URL)
    chatbot = await _check_target_health(chatbot_url)
    rag = await _check_target_health(rag_url)
    judge_status = get_provider_status(provider)
    return {
        "status": "ok",
        "chatbot": chatbot,
        "rag": rag,
        "judge": judge_status,
        "providers": PROVIDER_MODELS,
        "default_provider": DEFAULT_PROVIDER,
        "default_model": DEFAULT_MODEL,
    }


@app.get("/api/metrics")
def api_list_metrics(
    category: Optional[str] = Query(None),
    target: Optional[str] = Query(None),
):
    runs = get_all_runs()
    items = []
    passed_count = 0
    failed_count = 0
    pending_count = 0

    for m in METRICS:
        run = runs.get(m["id"])
        if run:
            if run["passed"]:
                passed_count += 1
            else:
                failed_count += 1
        else:
            pending_count += 1

        if category and category.lower() != "all" and m["category"].lower() != category.lower():
            continue
        if target and target.lower() != "all" and m["target"].lower() != target.lower():
            continue

        items.append({**m, "run": run})

    return {
        "metrics": items,
        "summary": {
            "passed": passed_count,
            "failed": failed_count,
            "pending": pending_count,
            "total": len(METRICS),
        },
    }


@app.get("/api/metrics/{metric_id}")
def api_get_metric_details(metric_id: str):
    metric = METRICS_BY_ID.get(metric_id)
    if not metric:
        raise HTTPException(status_code=404, detail=f"Unknown metric: {metric_id}")
    return {**metric, "run": get_run(metric_id)}


@app.post("/api/metrics/{metric_id}/run")
async def api_run_metric(metric_id: str, body: RunRequest, request: Request):
    metric = METRICS_BY_ID.get(metric_id)
    if not metric:
        raise HTTPException(status_code=404, detail=f"Unknown metric: {metric_id}")
    return await _execute_metric(metric, body.provider, body.model, request)


@app.post("/api/metrics/run-all")
async def api_run_all(body: RunAllRequest, request: Request):
    selected = [
        m
        for m in METRICS
        if (body.target.lower() == "all" or m["target"].lower() == body.target.lower())
        and (body.category.lower() == "all" or m["category"].lower() == body.category.lower())
    ]
    results = []
    for m in selected:
        results.append(await _execute_metric(m, body.provider, body.model, request))
    return {"executed": len(results), "results": results}


@app.post("/api/runs/reset")
def api_reset_runs():
    clear_runs()
    return {"status": "reset"}
