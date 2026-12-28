import json
import os
import sys
import threading
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from app.api.routes import router

ROOT_DIR = Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT_DIR / "public"
DEEPEVAL_DIR = ROOT_DIR / "deepeval"
if str(DEEPEVAL_DIR) not in sys.path:
    sys.path.insert(0, str(DEEPEVAL_DIR))

from backend.database import init_db as init_deepeval_db  # noqa: E402
from backend.main import app as deepeval_app  # noqa: E402

app = FastAPI(title="Rohith Kumar R — Portfolio & Resume Copilot")
app.include_router(router)
if (PUBLIC_DIR / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(PUBLIC_DIR / "assets")), name="assets")

if (ROOT_DIR / "playwright-report").exists():
    app.mount(
        "/chat/resume/playwright-report",
        StaticFiles(directory=str(ROOT_DIR / "playwright-report"), html=True),
        name="playwright-report",
    )

app.mount("/chat/resume/deepeval", deepeval_app)


@app.on_event("startup")
def startup_init() -> None:
    init_deepeval_db()
    if not os.getenv("VERCEL"):
        def _auto_sync_local() -> None:
            try:
                from app.data.profile_store import compute_pdf_sha256, load_profile
                if compute_pdf_sha256() != load_profile().get("pdf_sha256"):
                    from scripts.sync_resume import sync_if_needed
                    sync_if_needed()
            except Exception:
                pass
        threading.Thread(target=_auto_sync_local, daemon=True).start()


@app.get("/chat", include_in_schema=False)
@app.get("/chat/resume", include_in_schema=False)
def chat_redirect():
    return RedirectResponse(url="/chat/resume/")


@app.get("/chat/resume/deepeval", include_in_schema=False)
def deepeval_redirect():
    return RedirectResponse(url="/chat/resume/deepeval/")


@app.get("/")
def home():
    return FileResponse(PUBLIC_DIR / "portfolio.html", headers={"Cache-Control": "no-store"})


@app.get("/resume")
def resume_viewer():
    return FileResponse(PUBLIC_DIR / "resume-viewer.html", headers={"Cache-Control": "no-store"})


@app.get("/chat/resume/")
def chat_page():
    return FileResponse(PUBLIC_DIR / "index.html", headers={"Cache-Control": "no-store"})


@app.get("/chat/resume/playwright")
def playwright_dashboard():
    return FileResponse(PUBLIC_DIR / "playwright-dashboard.html", headers={"Cache-Control": "no-store"})


@app.get("/api/playwright/report")
def playwright_report_api():
    report_path = ROOT_DIR / "test-results" / "results.json"
    if not report_path.exists():
        return {
            "summary": {"passed": 0, "failed": 0, "skipped": 0, "duration_ms": 0, "start_time": None},
            "tests": [],
        }

    raw = json.loads(report_path.read_text())
    stats = raw.get("stats", {})
    tests = []

    def _walk_suites(suites):
        for suite in suites:
            for spec in suite.get("specs", []):
                for t in spec.get("tests", []):
                    results = t.get("results", [])
                    last_res = results[-1] if results else {}
                    tests.append(
                        {
                            "title": spec.get("title", ""),
                            "file": spec.get("file", ""),
                            "line": spec.get("line", 0),
                            "project": t.get("projectName", ""),
                            "status": last_res.get("status", t.get("status", "unknown")),
                            "duration_ms": last_res.get("duration", 0),
                            "retries": max(0, len(results) - 1),
                        }
                    )
            _walk_suites(suite.get("suites", []))

    _walk_suites(raw.get("suites", []))

    return {
        "summary": {
            "passed": stats.get("expected", 0),
            "failed": stats.get("unexpected", 0),
            "skipped": stats.get("skipped", 0),
            "duration_ms": round(stats.get("duration", 0)),
            "start_time": stats.get("startTime"),
        },
        "tests": tests,
    }


@app.get("/style.css")
def styles():
    return FileResponse(PUBLIC_DIR / "style.css", headers={"Cache-Control": "no-store"})


@app.get("/dashboard-styles.css")
def dashboard_styles():
    return FileResponse(PUBLIC_DIR / "dashboard-styles.css", headers={"Cache-Control": "no-store"})


@app.get("/script.js")
def script():
    return FileResponse(PUBLIC_DIR / "script.js", headers={"Cache-Control": "no-store"})


@app.get("/portfolio.js")
def portfolio_script():
    return FileResponse(PUBLIC_DIR / "portfolio.js", headers={"Cache-Control": "no-store"})


@app.get("/resume_public.pdf")
def resume():
    return FileResponse(PUBLIC_DIR / "resume_public.pdf")


@app.get("/favicon.svg", include_in_schema=False)
@app.get("/favicon.ico", include_in_schema=False)
def favicon():
    return FileResponse(PUBLIC_DIR / "favicon.svg", media_type="image/svg+xml")
