"""Structured application exceptions and HTTP error handlers."""

from __future__ import annotations

from typing import Any

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


class LabError(Exception):
    """Base domain exception with deterministic code, HTTP status, and details."""

    def __init__(
        self,
        code: str,
        message: str,
        status_code: int = 400,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details or {}


class NotFoundError(LabError):
    """Raised when a requested entity does not exist."""

    def __init__(self, code: str, message: str, details: dict[str, Any] | None = None) -> None:
        super().__init__(code=code, message=message, status_code=404, details=details)


class ConflictError(LabError):
    """Raised when an operation violates state, duplicate, or approval invariants."""

    def __init__(self, code: str, message: str, details: dict[str, Any] | None = None) -> None:
        super().__init__(code=code, message=message, status_code=409, details=details)


class ApprovalRequiredError(LabError):
    """Raised when a destructive or sensitive operation lacks explicit human confirmation."""

    def __init__(self, code: str, message: str, details: dict[str, Any] | None = None) -> None:
        super().__init__(code=code, message=message, status_code=403, details=details)


class SecurityViolationError(LabError):
    """Raised when input violates path traversal or security boundaries."""

    def __init__(self, code: str, message: str, details: dict[str, Any] | None = None) -> None:
        super().__init__(code=code, message=message, status_code=400, details=details)


def register_exception_handlers(app: FastAPI) -> None:
    """Attach structured JSON exception handlers to FastAPI app."""

    @app.exception_handler(LabError)
    async def handle_lab_error(_request: Request, exc: LabError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "code": exc.code,
                    "message": exc.message,
                    "details": exc.details,
                }
            },
        )
