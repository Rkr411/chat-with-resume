# Rohith Kumar R — Portfolio, Resume RAG Copilot & AI Evaluation Suite

A production-style full-stack portfolio and grounded **Retrieval-Augmented Generation (RAG)** resume assistant, paired with a **Playwright (JavaScript) Page Object Model E2E suite** and a custom **DeepEval AI Evaluation Dashboard** (25 metrics across Quality, Retrieval, Safety, G-Eval, and Conversational behavior).

---

## Architecture

```mermaid
flowchart LR
    U[Visitor / Recruiter] --> P["Portfolio Home (/)"]
    P --> R["PDF Resume Viewer (/resume)"]
    P --> C["Resume Copilot UI (/chat)"]
    C -->|POST /chat| API["FastAPI Backend (:8000)"]
    API --> Q["Upstash Vector Store"]
    API --> G["Gemini LLM"]
    DE["DeepEval Dashboard (:8203)"] -->|Evaluates| API
    DE -->|Judge LLM| J["Gemini / Groq / OpenAI / Ollama"]
    PW["Playwright E2E (POM)"] -->|Tests| P
    PW -->|Tests| R
    PW -->|Tests| C
```

---

## Repository Structure

```text
chat-with-resume/
├── app/                      # FastAPI + LangChain + Upstash Vector + Gemini RAG backend
├── public/                   # Portfolio (/), PDF Viewer (/resume), Chat UI (/chat)
├── resume/                   # Rohith_Kumar_R_Resume.pdf
├── scripts/                  # Resume chunking & Upstash Vector indexing script
├── deepeval/                 # DeepEval Dashboard (:8203), 25 metrics, SQLite & pytest evals
│   ├── backend/              # FastAPI evaluation APIs + Judge LLM adapter
│   ├── frontend/             # Interactive dashboard & metric Details modal
│   └── evals/                # Tier 1 unit & Tier 2 live RAG/security pytest suites
├── tests/e2e/                # Playwright (JS) Page Object Model end-to-end tests
├── .github/workflows/        # GitHub Actions CI (Playwright E2E + Pytest RAG Evals)
├── package.json              # Playwright scripts
├── playwright.config.js      # Desktop & Mobile Chromium configuration
├── requirements.txt          # Main app Python dependencies
└── .env.example              # Environment variable template
```

---

## Quickstart

### 1. Environment Setup
```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pip install -r deepeval/requirements.txt pytest
npm install
npx playwright install chromium
cp .env.example .env
```

### 2. Index Resume into Upstash Vector (for live `/chat` RAG)
```bash
.venv/bin/python -m scripts.index_resume
```

### 3. Run the Applications
- **Portfolio & Resume Copilot (`http://127.0.0.1:8000`):**
  ```bash
  .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
  ```
- **DeepEval Dashboard (`http://127.0.0.1:8203`):**
  ```bash
  cd deepeval && ../.venv/bin/uvicorn backend.main:app --host 127.0.0.1 --port 8203
  ```

---

## Running Tests

### Playwright End-to-End Tests (Desktop & Mobile Chromium)
```bash
npm run test:e2e
npm run test:e2e:report
```

### DeepEval Pytest Suites
```bash
# Tier 1: Offline schema, prompt-grounding, and mocked API contract tests
PYTHONPATH=.:deepeval .venv/bin/python -m pytest deepeval/evals/test_unit_evals.py -v

# Tier 2: Live RAG faithfulness & prompt-injection security tests (requires .env keys)
set -a && source .env && set +a
PYTHONPATH=.:deepeval .venv/bin/python -m pytest deepeval/evals/test_rag_evals.py -v
```
