"""Shared test fixtures for MSA Agent Reliability Lab backend tests."""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app.core.config import get_settings
from backend.app.main import create_app
from backend.app.persistence.database import reset_database_state
from backend.app.persistence.migrator import run_migrations


@pytest.fixture()
def isolated_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient backed by an isolated temporary SQLite database."""
    db_file = tmp_path / "test_lab.db"
    monkeypatch.setenv("MSA_LAB_DB_PATH", str(db_file))
    get_settings.cache_clear()
    reset_database_state(f"sqlite:///{db_file.as_posix()}")

    app = create_app()
    with TestClient(app) as client:
        yield client

    reset_database_state(None)
    get_settings.cache_clear()


@pytest.fixture()
def temp_db_url(tmp_path: Path) -> str:
    """Create a fresh file-backed SQLite database URL with migrations applied."""
    db_file = tmp_path / "migration_test.db"
    url = f"sqlite:///{db_file.as_posix()}"
    from backend.app.persistence.database import build_engine

    engine = build_engine(url)
    run_migrations(engine)
    engine.dispose()
    return url
