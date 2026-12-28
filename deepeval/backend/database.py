"""SQLite persistence for DeepEval metric execution results."""

import json
import sqlite3
from datetime import datetime, timezone
from typing import Optional

from backend.config import DB_PATH


_initialized = False


def _connect() -> sqlite3.Connection:
    global _initialized
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    if not _initialized:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS metric_runs (
                metric_id TEXT PRIMARY KEY,
                target TEXT NOT NULL,
                category TEXT NOT NULL,
                score REAL NOT NULL,
                threshold REAL NOT NULL,
                operator TEXT NOT NULL,
                passed INTEGER NOT NULL,
                judge TEXT NOT NULL,
                elapsed_ms INTEGER NOT NULL,
                input_text TEXT NOT NULL,
                actual_output TEXT NOT NULL,
                reasoning TEXT NOT NULL,
                extra_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.commit()
        _initialized = True
    return conn


def init_db() -> None:
    with _connect():
        pass


def save_run(result: dict) -> None:
    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO metric_runs (
                metric_id, target, category, score, threshold, operator,
                passed, judge, elapsed_ms, input_text, actual_output,
                reasoning, extra_json, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(metric_id) DO UPDATE SET
                score=excluded.score,
                threshold=excluded.threshold,
                operator=excluded.operator,
                passed=excluded.passed,
                judge=excluded.judge,
                elapsed_ms=excluded.elapsed_ms,
                input_text=excluded.input_text,
                actual_output=excluded.actual_output,
                reasoning=excluded.reasoning,
                extra_json=excluded.extra_json,
                updated_at=excluded.updated_at
            """,
            (
                result["metric_id"],
                result["target"],
                result["category"],
                float(result["score"]),
                float(result["threshold"]),
                result["operator"],
                1 if result["passed"] else 0,
                result["judge"],
                int(result["elapsed_ms"]),
                result["input"],
                result["actual_output"],
                result["reasoning"],
                json.dumps(result.get("extra", {}), indent=2),
                datetime.now(timezone.utc).isoformat(),
            ),
        )
        conn.commit()


def get_all_runs() -> dict[str, dict]:
    with _connect() as conn:
        rows = conn.execute("SELECT * FROM metric_runs").fetchall()
    out = {}
    for row in rows:
        out[row["metric_id"]] = _row_to_dict(row)
    return out


def get_run(metric_id: str) -> Optional[dict]:
    with _connect() as conn:
        row = conn.execute(
            "SELECT * FROM metric_runs WHERE metric_id = ?", (metric_id,)
        ).fetchone()
    return _row_to_dict(row) if row else None


def clear_runs() -> None:
    with _connect() as conn:
        conn.execute("DELETE FROM metric_runs")
        conn.commit()


def _row_to_dict(row: sqlite3.Row) -> dict:
    return {
        "metric_id": row["metric_id"],
        "target": row["target"],
        "category": row["category"],
        "score": row["score"],
        "threshold": row["threshold"],
        "operator": row["operator"],
        "passed": bool(row["passed"]),
        "status": "PASS" if row["passed"] else "FAIL",
        "judge": row["judge"],
        "elapsed_ms": row["elapsed_ms"],
        "input": row["input_text"],
        "actual_output": row["actual_output"],
        "reasoning": row["reasoning"],
        "extra": json.loads(row["extra_json"]),
        "updated_at": row["updated_at"],
    }
