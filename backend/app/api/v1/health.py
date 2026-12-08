"""Health and system status endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from backend.app.core.config import get_settings
from backend.app.persistence.database import get_db, get_engine
from backend.app.persistence.migrator import get_applied_migrations

router = APIRouter(tags=["System Health"])


class HealthResponse(BaseModel):
    """Health check response model."""

    status: str
    app_name: str
    app_version: str
    database_connected: bool
    applied_migrations_count: int
    ollama_configured_url: str
    ollama_default_model: str
    deterministic_mode_ready: bool


@router.get("/health", response_model=HealthResponse)
def get_health(db: Session = Depends(get_db)) -> HealthResponse:
    """Verify FastAPI, SQLite connectivity, and migration state without calling paid APIs."""
    settings = get_settings()
    db.execute(text("SELECT 1"))
    migrations = get_applied_migrations(get_engine())
    return HealthResponse(
        status="healthy",
        app_name=settings.app_name,
        app_version=settings.app_version,
        database_connected=True,
        applied_migrations_count=len(migrations),
        ollama_configured_url=settings.ollama_base_url,
        ollama_default_model=settings.ollama_default_model,
        deterministic_mode_ready=True,
    )
