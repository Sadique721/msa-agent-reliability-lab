"""Security utilities: secret scrubbing, path traversal defense, and untrusted output sanitization."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

from backend.app.core.errors import SecurityViolationError

_SECRET_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"(?i)(authorization\s*[:=]\s*bearer\s+)[A-Za-z0-9\-._~+/]+=*"), r"\1[REDACTED]"),
    (re.compile(r"(?i)(bearer\s+)[A-Za-z0-9\-._~+/]{12,}=*"), r"\1[REDACTED]"),
    (re.compile(r"\bsk-[A-Za-z0-9_-]{12,}\b"), "[REDACTED_API_KEY]"),
    (re.compile(r"\bgh[pousr]_[A-Za-z0-9]{12,}\b"), "[REDACTED_GITHUB_TOKEN]"),
    (re.compile(r"\bAIza[0-9A-Za-z\-_]{20,}\b"), "[REDACTED_GOOGLE_KEY]"),
    (
        re.compile(
            r"(?i)\b(api[_-]?key|secret[_-]?key|access[_-]?token|password|passwd|private[_-]?key)\b\s*[:=]\s*['\"]?([^\s,'\";\n]{4,})['\"]?"
        ),
        r"\1=[REDACTED]",
    ),
]


def scrub_secrets(text: str) -> str:
    """Redact recognizable secret patterns from strings prior to storage or export."""
    cleaned = text
    for pattern, replacement in _SECRET_PATTERNS:
        cleaned = pattern.sub(replacement, cleaned)
    return cleaned


def scrub_structure(value: Any) -> Any:
    """Recursively scrub secrets from dicts, lists, and strings."""
    if isinstance(value, str):
        return scrub_secrets(value)
    if isinstance(value, list):
        return [scrub_structure(item) for item in value]
    if isinstance(value, dict):
        redacted: dict[str, Any] = {}
        for key, item in value.items():
            lower_key = str(key).lower()
            if any(
                sensitive in lower_key
                for sensitive in ("api_key", "secret", "password", "token", "private_key")
            ) and isinstance(item, str) and item:
                redacted[key] = "[REDACTED]"
            else:
                redacted[key] = scrub_structure(item)
        return redacted
    return value


def resolve_safe_path(base_dir: Path, requested_name: str) -> Path:
    """Resolve a filename safely inside base_dir, rejecting traversal or absolute overrides."""
    if not requested_name or "\x00" in requested_name:
        raise SecurityViolationError("INVALID_PATH", "Filename cannot be empty or contain null bytes.")

    candidate_input = Path(requested_name)
    if candidate_input.is_absolute():
        raise SecurityViolationError("PATH_TRAVERSAL_BLOCKED", "Absolute paths are not allowed.")

    resolved_base = base_dir.resolve()
    resolved_target = (resolved_base / candidate_input).resolve()

    try:
        resolved_target.relative_to(resolved_base)
    except ValueError as exc:
        raise SecurityViolationError(
            "PATH_TRAVERSAL_BLOCKED",
            "Requested path escapes the permitted directory.",
            details={"requested_name": requested_name},
        ) from exc

    return resolved_target


def sanitize_untrusted_text(text: str, max_length: int = 8000) -> str:
    """Normalize and bound untrusted model/user text without executing embedded instructions."""
    stripped = text.replace("\x00", "").strip()
    if len(stripped) > max_length:
        return stripped[:max_length] + "...[TRUNCATED]"
    return stripped
