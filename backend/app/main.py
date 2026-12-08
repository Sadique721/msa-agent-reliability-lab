"""FastAPI application entrypoint for MSA Agent Reliability Lab."""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from backend.app.api.router import api_v1_router
from backend.app.core.config import get_settings
from backend.app.core.errors import register_exception_handlers
from backend.app.core.rate_limit import limiter
from backend.app.persistence.database import get_engine
from backend.app.persistence.migrator import run_migrations


def create_app() -> FastAPI:
    """Create and configure the FastAPI modular monolith application."""
    settings = get_settings()

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        run_migrations(get_engine())
        yield

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Don't Trust AI Promises. Measure AI Behaviour.",
        lifespan=lifespan,
    )

    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["Content-Type", "Authorization"],
    )

    register_exception_handlers(app)
    app.include_router(api_v1_router)
    return app


app = create_app()
