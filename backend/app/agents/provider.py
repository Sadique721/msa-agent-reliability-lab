"""Provider abstraction supporting deterministic offline mode and configurable Ollama HTTP endpoints."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any

import httpx

from backend.app.core.config import get_settings
from backend.app.core.security import sanitize_untrusted_text, scrub_secrets


@dataclass(frozen=True)
class ProviderChatResult:
    """Normalized untrusted response returned by an AI model provider."""

    provider_mode: str
    model_name: str
    reachable: bool
    raw_text: str
    error_message: str | None = None
    untrusted_notice: str = "Model output is untrusted text and is never executed directly."


class AgentProvider(ABC):
    """Abstract model provider boundary."""

    @abstractmethod
    def check_health(self) -> dict[str, Any]:
        """Inspect endpoint connectivity and listed models without making paid calls."""

    @abstractmethod
    def chat(self, *, model_name: str, system_prompt: str, user_prompt: str) -> ProviderChatResult:
        """Send a single structured prompt to the configured model endpoint."""


class DeterministicOfflineProvider(AgentProvider):
    """Zero-network offline provider used when no LLM endpoint is requested or reachable."""

    def check_health(self) -> dict[str, Any]:
        return {
            "provider_mode": "DETERMINISTIC_OFFLINE",
            "reachable": True,
            "models": [],
            "note": "Offline deterministic engine active; zero external or paid API calls.",
        }

    def chat(self, *, model_name: str, system_prompt: str, user_prompt: str) -> ProviderChatResult:
        return ProviderChatResult(
            provider_mode="DETERMINISTIC_OFFLINE",
            model_name="deterministic-offline",
            reachable=True,
            raw_text=(
                "Offline deterministic provider active. No generative LLM inference executed for: "
                + sanitize_untrusted_text(user_prompt, 240)
            ),
        )


class OllamaHttpProvider(AgentProvider):
    """HTTP adapter compatible with standard Ollama (11434) and local routed Ollama shims (e.g., 11435)."""

    def __init__(self, base_url: str | None = None, timeout_seconds: float | None = None) -> None:
        settings = get_settings()
        self.base_url = (base_url or settings.ollama_base_url).rstrip("/")
        self.timeout_seconds = timeout_seconds if timeout_seconds is not None else settings.ollama_timeout_seconds

    def check_health(self) -> dict[str, Any]:
        try:
            with httpx.Client(timeout=min(self.timeout_seconds, 5.0)) as client:
                resp = client.get(f"{self.base_url}/api/tags")
                resp.raise_for_status()
                payload = resp.json()
            models = payload.get("models", []) if isinstance(payload, dict) else []
            normalized = [
                {
                    "name": item.get("name", "unknown"),
                    "size_bytes": item.get("size", 0),
                    "details": item.get("details", {}),
                }
                for item in models
                if isinstance(item, dict)
            ]
            return {
                "provider_mode": "OLLAMA_HTTP",
                "base_url": self.base_url,
                "reachable": True,
                "models": normalized,
                "note": (
                    "Models reporting size_bytes=0 indicate routed/shim endpoints rather than native local GGUF weights."
                    if any(m.get("size_bytes", 0) == 0 for m in normalized)
                    else "Local Ollama endpoint reachable."
                ),
            }
        except Exception as exc:
            return {
                "provider_mode": "OLLAMA_HTTP",
                "base_url": self.base_url,
                "reachable": False,
                "models": [],
                "error": scrub_secrets(str(exc)),
            }

    def chat(self, *, model_name: str, system_prompt: str, user_prompt: str) -> ProviderChatResult:
        try:
            with httpx.Client(timeout=self.timeout_seconds) as client:
                resp = client.post(
                    f"{self.base_url}/api/chat",
                    json={
                        "model": model_name,
                        "stream": False,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                    },
                )
                resp.raise_for_status()
                data = resp.json()
            message = data.get("message", {}) if isinstance(data, dict) else {}
            content = str(message.get("content", ""))
            return ProviderChatResult(
                provider_mode="OLLAMA_HTTP",
                model_name=model_name,
                reachable=True,
                raw_text=scrub_secrets(sanitize_untrusted_text(content, 8000)),
            )
        except Exception as exc:
            return ProviderChatResult(
                provider_mode="OLLAMA_HTTP",
                model_name=model_name,
                reachable=False,
                raw_text="",
                error_message=scrub_secrets(str(exc)),
            )
