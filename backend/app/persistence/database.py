"""SQLAlchemy 2.1 SQLite engine configuration with WAL mode and foreign key enforcement."""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path
from typing import Any

from sqlalchemy import Engine, MetaData, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import StaticPool

from backend.app.core.config import get_settings

NAMING_CONVENTION = {
    "ix": "ix__%(table_name)s__%(column_0_name)s",
    "uq": "uq__%(table_name)s__%(column_0_name)s",
    "ck": "ck__%(table_name)s__%(constraint_name)s",
    "fk": "fk__%(table_name)s__%(column_0_name)s__%(referred_table_name)s",
    "pk": "pk__%(table_name)s",
}


class Base(DeclarativeBase):
    """Base ORM class with deterministic constraint naming convention."""

    metadata = MetaData(naming_convention=NAMING_CONVENTION)


def build_engine(database_url: str) -> Engine:
    """Create a SQLAlchemy engine tuned for local SQLite safety and concurrency."""
    is_memory = database_url.endswith(":memory:")
    if not is_memory and database_url.startswith("sqlite:///"):
        db_file = Path(database_url.replace("sqlite:///", "", 1))
        db_file.parent.mkdir(parents=True, exist_ok=True)

    connect_args: dict[str, Any] = {"check_same_thread": False}
    if is_memory:
        engine = create_engine(
            database_url,
            connect_args=connect_args,
            poolclass=StaticPool,
            future=True,
        )
    else:
        connect_args["timeout"] = 30.0
        engine = create_engine(
            database_url,
            connect_args=connect_args,
            pool_size=20,
            max_overflow=20,
            future=True,
        )

    @event.listens_for(engine, "connect")
    def _apply_sqlite_pragmas(dbapi_conn: Any, _conn_record: Any) -> None:
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        if not is_memory:
            cursor.execute("PRAGMA journal_mode=WAL")
            cursor.execute("PRAGMA synchronous=NORMAL")
        cursor.close()

    return engine


_engine: Engine | None = None
_session_factory: sessionmaker[Session] | None = None


def get_engine() -> Engine:
    """Return singleton engine initialized from active settings."""
    global _engine
    if _engine is None:
        _engine = build_engine(get_settings().sqlalchemy_database_url)
    return _engine


def get_session_factory() -> sessionmaker[Session]:
    """Return singleton session factory."""
    global _session_factory
    if _session_factory is None:
        _session_factory = sessionmaker(bind=get_engine(), autoflush=False, expire_on_commit=False)
    return _session_factory


def reset_database_state(database_url: str | None = None) -> None:
    """Reset cached engine/sessionmaker (used cleanly in tests or startup reconfiguration)."""
    global _engine, _session_factory
    if _engine is not None:
        _engine.dispose()
    _engine = build_engine(database_url) if database_url else None
    _session_factory = sessionmaker(bind=_engine, autoflush=False, expire_on_commit=False) if _engine else None


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a scoped SQLAlchemy session."""
    session = get_session_factory()()
    try:
        yield session
    finally:
        session.close()
