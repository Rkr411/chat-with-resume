from functools import lru_cache

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
        hide_input_in_errors=True,
    )

    google_api_key: SecretStr = Field(min_length=1)
    upstash_vector_rest_url: str = Field(min_length=1)
    upstash_vector_rest_token: SecretStr = Field(min_length=1)
    resume_path: str = "public/resume_public.pdf"
    embedding_model: str = "gemini-embedding-001"
    embedding_dimensions: int = 768
    llm_model: str = "gemini-3.5-flash-lite"
    top_k: int = 4


@lru_cache
def get_settings() -> Settings:
    return Settings()