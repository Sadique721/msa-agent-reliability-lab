"""Deterministic numbered SQLite migration runner with SHA-256 checksum verification."""

from __future__ import annotations

import hashlib
import sqlite3
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import Engine

DEFAULT_MIGRATIONS_DIR = Path(__file__).resolve().parent / "migrations"


@dataclass(frozen=True)
class MigrationResult:
    """Summary returned after applying database migrations."""

    applied_versions: list[str]
    already_applied_versions: list[str]
    total_migrations: int


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _sha256_text(content: str) -> str:
    return hashlib.sha256(content.encode("utf-8")).hexdigest()


def run_migrations(engine: Engine, migrations_dir: Path = DEFAULT_MIGRATIONS_DIR) -> MigrationResult:
    """Apply pending numbered `.sql` migrations inside transactional SQLite batches."""
    if not migrations_dir.exists():
        raise FileNotFoundError(f"Migrations directory does not exist: {migrations_dir}")

    sql_files = sorted(migrations_dir.glob("*.sql"), key=lambda path: path.name)
    applied_now: list[str] = []
    already_applied: list[str] = []

    raw_conn = engine.raw_connection()
    try:
        cursor = raw_conn.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                checksum_sha256 TEXT NOT NULL,
                applied_at TEXT NOT NULL
            )
            """
        )
        raw_conn.commit()

        cursor.execute("SELECT version, checksum_sha256 FROM schema_migrations")
        existing = {row[0]: row[1] for row in cursor.fetchall()}

        for sql_file in sql_files:
            version = sql_file.stem.split("_", 1)[0]
            sql_text = sql_file.read_text(encoding="utf-8")
            checksum = _sha256_text(sql_text)

            if version in existing:
                if existing[version] != checksum:
                    raise RuntimeError(
                        f"Checksum mismatch for already-applied migration '{sql_file.name}'. "
                        "Never mutate historical migrations; add a new migration file instead."
                    )
                already_applied.append(version)
                continue

            # Execute DDL/DML statements safely inside an atomic connection transaction.
            statements = [stmt.strip() for stmt in sql_text.split(";") if stmt.strip()]
            try:
                for stmt in statements:
                    cursor.execute(stmt)
                cursor.execute(
                    """
                    INSERT INTO schema_migrations (version, filename, checksum_sha256, applied_at)
                    VALUES (?, ?, ?, ?)
                    """,
                    (version, sql_file.name, checksum, _utc_now_iso()),
                )
                raw_conn.commit()
                applied_now.append(version)
            except sqlite3.Error as exc:
                raw_conn.rollback()
                raise RuntimeError(f"Failed applying migration '{sql_file.name}': {exc}") from exc
    finally:
        raw_conn.close()

    return MigrationResult(
        applied_versions=applied_now,
        already_applied_versions=already_applied,
        total_migrations=len(sql_files),
    )


def get_applied_migrations(engine: Engine) -> list[dict[str, str]]:
    """Return applied migration records ordered by version."""
    raw_conn = engine.raw_connection()
    try:
        cursor = raw_conn.cursor()
        cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='schema_migrations'"
        )
        if cursor.fetchone() is None:
            return []
        cursor.execute(
            "SELECT version, filename, checksum_sha256, applied_at FROM schema_migrations ORDER BY version ASC"
        )
        return [
            {
                "version": row[0],
                "filename": row[1],
                "checksum_sha256": row[2],
                "applied_at": row[3],
            }
            for row in cursor.fetchall()
        ]
    finally:
        raw_conn.close()
