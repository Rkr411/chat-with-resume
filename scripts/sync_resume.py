"""Sync public/resume_public.pdf -> Upstash Vector + app/data/resume_data.json."""

import argparse
import logging
from typing import Optional

from pydantic import BaseModel, Field

from app.data.profile_store import (
    DEFAULT_PDF_PATH,
    compute_pdf_sha256,
    load_profile,
    save_profile,
)
from app.rag.chunker import split_resume
from app.rag.llm import get_llm
from app.rag.loader import load_resume
from app.rag.vectorstore import save_chunks

logger = logging.getLogger(__name__)


class MetricItem(BaseModel):
    value: str
    label: str


class ExperienceCard(BaseModel):
    tag: str
    pill: str = ""
    pill_red: bool = False
    wide: bool = False
    title: str
    description: str
    tags: list[str] = Field(default_factory=list)


class ProjectItem(BaseModel):
    tag: str
    pill: str = ""
    pill_red: bool = False
    featured: bool = False
    title: str
    description: str
    tags: list[str] = Field(default_factory=list)


class SkillGroup(BaseModel):
    title: str
    items: str


class QuickTopic(BaseModel):
    label: str
    question: str


class ExtractedResumeProfile(BaseModel):
    name: str
    first_name: str
    last_name: str
    role: str
    company: str
    location: str
    location_full: str
    period: str
    email: str
    years_experience: str
    cgpa: str
    education_summary: str
    hero_badge: str
    hero_lead_html: str
    portrait_caption: str
    chat_bio: str
    metrics: list[MetricItem]
    experience_cards: list[ExperienceCard]
    projects: list[ProjectItem]
    skill_groups: list[SkillGroup]
    certifications_html: str
    quick_topics: list[QuickTopic]


def extract_profile_from_pdf(raw_text: str, existing: dict) -> dict:
    """Use Gemini structured output to refresh resume_data.json from the updated PDF."""
    llm = get_llm().with_structured_output(ExtractedResumeProfile)
    prompt = (
        "Extract structured portfolio and resume data strictly from the resume text below. "
        "Do not invent facts, companies, numbers, or dates not present in the resume.\n\n"
        f"RESUME TEXT:\n{raw_text}"
    )
    extracted: ExtractedResumeProfile = llm.invoke(prompt)
    merged = dict(existing)
    merged.update(extracted.model_dump())

    # Preserve live interactive featured project (Chat with Resume) actions if present
    existing_featured = next(
        (p for p in existing.get("projects", []) if p.get("featured")),
        None,
    )
    if existing_featured and merged.get("projects"):
        merged["projects"].insert(0, existing_featured)

    # Refresh primary chatbot quality expected_output from extracted facts
    if "eval_test_cases" in merged and "chatbot" in merged["eval_test_cases"]:
        merged["eval_test_cases"]["chatbot"]["quality"]["input"] = (
            f"What is {merged['first_name'].title()}'s current role, company, and key experience?"
        )
        merged["eval_test_cases"]["chatbot"]["quality"]["expected_output"] = (
            f"{merged['name']} is a {merged['role']} at {merged['company']} ({merged['period']}). "
            f"{merged['chat_bio']}"
        )
    return merged


def sync_if_needed(force: bool = False, skip_extract: bool = False) -> bool:
    """Sync Upstash Vector + resume_data.json if public/resume_public.pdf changed."""
    current_hash = compute_pdf_sha256(DEFAULT_PDF_PATH)
    if not current_hash:
        logger.warning("Resume PDF not found at %s", DEFAULT_PDF_PATH)
        return False

    profile = load_profile()
    if not force and profile.get("pdf_sha256") == current_hash:
        return False

    docs = load_resume()
    chunks = split_resume(docs)
    save_chunks(chunks)
    logger.info("Indexed %d resume chunks into Upstash Vector", len(chunks))

    if not skip_extract:
        raw_text = "\n\n".join(d.page_content for d in docs)
        profile = extract_profile_from_pdf(raw_text, profile)

    profile["pdf_sha256"] = current_hash
    save_profile(profile)
    logger.info("Updated %s for PDF hash %s", "resume_data.json", current_hash[:12])
    return True


def main(argv: Optional[list[str]] = None) -> None:
    parser = argparse.ArgumentParser(description="Sync resume PDF to Upstash Vector and resume_data.json")
    parser.add_argument("--force", action="store_true", help="Force re-index and re-extract even if hash matches")
    parser.add_argument("--index-only", action="store_true", help="Only re-index Upstash Vector and update hash")
    args = parser.parse_args(argv)
    changed = sync_if_needed(force=args.force, skip_extract=args.index_only)
    print("Synced resume updates." if changed else "Resume PDF unchanged; already in sync.")


if __name__ == "__main__":
    main()
