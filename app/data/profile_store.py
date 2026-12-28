import hashlib
import json
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
RESUME_DATA_PATH = Path(__file__).resolve().parent / "resume_data.json"
DEFAULT_PDF_PATH = ROOT_DIR / "public" / "resume_public.pdf"


def compute_pdf_sha256(pdf_path: Path = DEFAULT_PDF_PATH) -> str:
    if not pdf_path.exists():
        return ""
    return hashlib.sha256(pdf_path.read_bytes()).hexdigest()


def load_profile() -> dict[str, Any]:
    if not RESUME_DATA_PATH.exists():
        return {}
    return json.loads(RESUME_DATA_PATH.read_text(encoding="utf-8"))


def save_profile(data: dict[str, Any]) -> None:
    RESUME_DATA_PATH.write_text(
        json.dumps(data, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
