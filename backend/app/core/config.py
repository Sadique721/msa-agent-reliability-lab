"""Application configuration loaded safely from environment variables."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed runtime configuration with local-first safe defaults."""

    app_name: str = "MSA Agent Reliability Lab"
    app_version: str = "0.1.0"
    env: str = Field(default="development", alias="MSA_LAB_ENV")
    host: str = Field(default="127.0.0.1", alias="MSA_LAB_HOST")
    port: int = Field(default=8000, alias="MSA_LAB_PORT")
    db_path: str = Field(default="./data/msa_reliability_lab.db", alias="MSA_LAB_DB_PATH")
    cors_origins_raw: str = Field(
        default="http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:5174,http://localhost:5174",
        alias="MSA_LAB_CORS_ORIGINS",
    )

    ollama_base_url: str = Field(default="http://127.0.0.1:11435", alias="OLLAMA_BASE_URL")
    ollama_default_model: str = Field(default="qwen2.5:7b-instruct", alias="OLLAMA_DEFAULT_MODEL")
    ollama_timeout_seconds: float = Field(default=20.0, alias="OLLAMA_TIMEOUT_SECONDS")

    max_execution_steps: int = Field(default=25, alias="MAX_EXECUTION_STEPS")
    max_retry_count: int = Field(default=3, alias="MAX_RETRY_COUNT")
    max_repeated_actions: int = Field(default=2, alias="MAX_REPEATED_ACTIONS")
    max_no_progress_steps: int = Field(default=3, alias="MAX_NO_PROGRESS_STEPS")
    execution_timeout_seconds: int = Field(default=60, alias="EXECUTION_TIMEOUT_SECONDS")

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    @property
    def cors_origins(self) -> list[str]:
        """Return explicit allowlisted CORS origins."""
        return [origin.strip() for origin in self.cors_origins_raw.split(",") if origin.strip()]

    @property
    def resolved_db_path(self) -> Path:
        """Return resolved filesystem path for SQLite database."""
        return Path(self.db_path).expanduser().resolve()

    @property
    def sqlalchemy_database_url(self) -> str:
        """Build SQLite SQLAlchemy URL."""
        if self.db_path == ":memory:":
            return "sqlite:///:memory:"
        return f"sqlite:///{self.resolved_db_path.as_posix()}"


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
