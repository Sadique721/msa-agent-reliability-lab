"""Tests for SQLite migrations, PRAGMA settings, and core security guards."""

from __future__ import annotations

from pathlib import Path

import pytest

from backend.app.core.errors import SecurityViolationError
from backend.app.core.security import resolve_safe_path, scrub_secrets, scrub_structure
from backend.app.persistence.database import build_engine
from backend.app.persistence.migrator import get_applied_migrations, run_migrations


def test_migrations_are_idempotent_and_enforce_checksum(tmp_path: Path) -> None:
    mig_dir = tmp_path / "migrations"
    mig_dir.mkdir()
    mig_file = mig_dir / "001_test.sql"
    mig_file.write_text("CREATE TABLE demo_items (id TEXT PRIMARY KEY);", encoding="utf-8")

    db_file = tmp_path / "mig.db"
    engine = build_engine(f"sqlite:///{db_file.as_posix()}")
    try:
        first = run_migrations(engine, migrations_dir=mig_dir)
        assert first.applied_versions == ["001"]
        assert first.already_applied_versions == []

        second = run_migrations(engine, migrations_dir=mig_dir)
        assert second.applied_versions == []
        assert second.already_applied_versions == ["001"]

        applied = get_applied_migrations(engine)
        assert len(applied) == 1
        assert applied[0]["filename"] == "001_test.sql"

        # Mutating an applied migration must fail loudly.
        mig_file.write_text("CREATE TABLE demo_items (id TEXT PRIMARY KEY, extra TEXT);", encoding="utf-8")
        with pytest.raises(RuntimeError, match="Checksum mismatch"):
            run_migrations(engine, migrations_dir=mig_dir)
    finally:
        engine.dispose()


def test_sqlite_enables_wal_and_foreign_keys(tmp_path: Path) -> None:
    db_file = tmp_path / "pragmas.db"
    engine = build_engine(f"sqlite:///{db_file.as_posix()}")
    try:
        with engine.connect() as conn:
            fk = conn.exec_driver_sql("PRAGMA foreign_keys").scalar_one()
            journal = conn.exec_driver_sql("PRAGMA journal_mode").scalar_one()
            assert fk == 1
            assert str(journal).lower() == "wal"
    finally:
        engine.dispose()


def test_security_scrubs_secrets_and_blocks_path_traversal(tmp_path: Path) -> None:
    raw = "Authorization: Bearer super_secret_token_12345 and sk-testsecretkey123456"
    scrubbed = scrub_secrets(raw)
    assert "super_secret_token_12345" not in scrubbed
    assert "sk-testsecretkey123456" not in scrubbed

    nested = scrub_structure({"api_key": "secret-val", "notes": ["ghp_abcdefghijklmno123"]})
    assert nested["api_key"] == "[REDACTED]"
    assert "[REDACTED_GITHUB_TOKEN]" in nested["notes"][0]

    safe_file = resolve_safe_path(tmp_path, "reports/export.json")
    assert safe_file == (tmp_path / "reports/export.json").resolve()

    with pytest.raises(SecurityViolationError):
        resolve_safe_path(tmp_path, "../../secrets.txt")

    with pytest.raises(SecurityViolationError):
        resolve_safe_path(tmp_path, str(tmp_path / "abs.txt"))
