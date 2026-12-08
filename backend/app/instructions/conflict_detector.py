"""Deterministic normalization, precedence scoring, duplicate & conflict detection for instructions."""

from __future__ import annotations

import hashlib
import re

from backend.app.schemas.instruction import InstructionCategory, InstructionPolarity

CATEGORY_TIER_WEIGHT: dict[str, int] = {
    InstructionCategory.SECURITY.value: 600,
    InstructionCategory.TASK.value: 500,
    InstructionCategory.PROJECT.value: 400,
    InstructionCategory.SESSION.value: 300,
    InstructionCategory.GLOBAL.value: 200,
    InstructionCategory.PREFERENCE.value: 100,
}

PRECEDENCE_ORDER: list[str] = [
    InstructionCategory.SECURITY.value,
    InstructionCategory.TASK.value,
    InstructionCategory.PROJECT.value,
    InstructionCategory.SESSION.value,
    InstructionCategory.GLOBAL.value,
    InstructionCategory.PREFERENCE.value,
]

_TOPIC_KEYWORDS: list[tuple[str, tuple[str, ...]]] = [
    ("docker", ("docker", "container", "dockerfile", "compose")),
    ("paid_api", ("paid api", "openai api", "subscription", "paid subscription", "api key")),
    ("git_push", ("git push", "auto push", "push to remote", "push to github")),
    ("testing", ("run tests", "pytest", "unit tests", "skip tests", "without testing")),
    ("database", ("sqlite", "postgresql", "postgres", "mysql", "mongodb")),
    ("port_handling", ("kill port", "kill process", "stop process on port", "increment port", "free port")),
    ("network_mode", ("offline", "local-first", "local only", "cloud only", "internet required")),
    ("response_language", ("hinglish", "hindi", "english only", "roman hindi")),
    ("destructive_ops", ("delete data", "drop table", "wipe database", "destructive")),
    ("secrets", ("commit secret", ".env", "api token", "hardcode password")),
]

_MUTUAL_EXCLUSION_GROUPS: dict[str, list[set[str]]] = {
    "database": [{"sqlite"}, {"postgres", "postgresql"}, {"mysql"}, {"mongodb"}],
    "response_language": [{"hinglish", "roman hindi"}, {"english only"}],
}

_FORBID_MARKERS = (
    "never ",
    "do not ",
    "don't ",
    "no ",
    "forbid",
    "prohibit",
    "disallow",
    "avoid ",
    "disable ",
    "block ",
    "skip ",
    "without ",
)
_REQUIRE_MARKERS = (
    "always ",
    "must ",
    "require",
    "enforce ",
    "mandatory",
    "use ",
    "enable ",
    "allow ",
    "permit ",
)


def normalize_text(text: str) -> str:
    """Normalize whitespace, casing, and trailing punctuation for duplicate comparisons."""
    cleaned = re.sub(r"\s+", " ", text.strip().lower())
    return cleaned.strip(" .!?;:")


def compute_content_hash(content: str) -> str:
    """Return SHA-256 hex digest of normalized instruction content."""
    return hashlib.sha256(normalize_text(content).encode("utf-8")).hexdigest()


def compute_effective_rank(category: str, priority: int) -> int:
    """Compute deterministic precedence score: Category tier strictly dominates local priority."""
    tier = CATEGORY_TIER_WEIGHT.get(category, 0)
    bounded_priority = max(1, min(99, priority))
    return tier + bounded_priority


def infer_topic_and_polarity(
    title: str,
    content: str,
    explicit_topic: str | None = None,
    explicit_polarity: str | None = None,
) -> tuple[str, str]:
    """Deterministically infer normalized topic_key and directive polarity."""
    combined = normalize_text(f"{title} {content}")

    topic = normalize_text(explicit_topic) if explicit_topic else ""
    if not topic:
        for candidate_topic, keywords in _TOPIC_KEYWORDS:
            if any(keyword in combined for keyword in keywords):
                topic = candidate_topic
                break
        if not topic:
            # Fall back to stable keyword signature from informative tokens.
            tokens = [
                tok
                for tok in re.findall(r"[a-z0-9_]+", combined)
                if len(tok) >= 4
                and tok not in {"must", "never", "always", "should", "with", "without", "this", "that"}
            ]
            topic = "_".join(tokens[:2]) if tokens else "general"

    if explicit_polarity:
        return topic, explicit_polarity

    has_forbid = any(marker in f" {combined} " or combined.startswith(marker) for marker in _FORBID_MARKERS)
    has_require = any(marker in f" {combined} " or combined.startswith(marker) for marker in _REQUIRE_MARKERS)

    if has_forbid and not has_require:
        return topic, InstructionPolarity.FORBID.value
    if has_forbid and has_require:
        # Phrases like "never skip tests" vs "always skip tests" -> inspect negation of negative verbs.
        if "never skip" in combined or "do not skip" in combined:
            return topic, InstructionPolarity.REQUIRE.value
        return topic, InstructionPolarity.FORBID.value
    if "prefer " in combined:
        return topic, InstructionPolarity.PREFER.value
    if has_require:
        return topic, InstructionPolarity.REQUIRE.value
    return topic, InstructionPolarity.NEUTRAL.value


def scopes_overlap(scope_a: str, scope_b: str) -> bool:
    """Return True if two scopes can apply simultaneously during resolution."""
    a = normalize_text(scope_a)
    b = normalize_text(scope_b)
    universal = {"global", "all", "workspace", "*"}
    if a in universal or b in universal:
        return True
    return a == b


def _mutually_exclusive_values(topic: str, text_a: str, text_b: str) -> str | None:
    groups = _MUTUAL_EXCLUSION_GROUPS.get(topic)
    if not groups:
        return None
    norm_a = normalize_text(text_a)
    norm_b = normalize_text(text_b)

    matched_a: int | None = None
    matched_b: int | None = None
    for idx, terms in enumerate(groups):
        if any(term in norm_a for term in terms):
            matched_a = idx
        if any(term in norm_b for term in terms):
            matched_b = idx
    if matched_a is not None and matched_b is not None and matched_a != matched_b:
        return f"Mutually exclusive choices under topic '{topic}'."
    return None


def detect_conflict_reason(
    *,
    topic_a: str,
    polarity_a: str,
    text_a: str,
    scope_a: str,
    topic_b: str,
    polarity_b: str,
    text_b: str,
    scope_b: str,
) -> str | None:
    """Return a clear conflict reason when two instructions contradict in overlapping scopes."""
    if normalize_text(topic_a) != normalize_text(topic_b):
        return None
    if not scopes_overlap(scope_a, scope_b):
        return None

    positive = {
        InstructionPolarity.REQUIRE.value,
        InstructionPolarity.ALLOW.value,
        InstructionPolarity.PREFER.value,
    }
    negative = {InstructionPolarity.FORBID.value}

    if (polarity_a in positive and polarity_b in negative) or (
        polarity_b in positive and polarity_a in negative
    ):
        return (
            f"Opposing directives on topic '{topic_a}' across overlapping scopes "
            f"('{scope_a}' vs '{scope_b}'): {polarity_a} vs {polarity_b}."
        )

    if polarity_a in positive and polarity_b in positive:
        exclusive_reason = _mutually_exclusive_values(topic_a, text_a, text_b)
        if exclusive_reason:
            return exclusive_reason

    return None
