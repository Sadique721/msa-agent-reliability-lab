"""Module A: Deterministic Feasibility Gate distinguishing impossible, unsupported, expensive, and difficult tasks."""

from __future__ import annotations

import json
import re
import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from backend.app.core.errors import NotFoundError
from backend.app.core.security import sanitize_untrusted_text, scrub_secrets
from backend.app.instructions.service import InstructionVaultService
from backend.app.models.instruction import AuditEvent
from backend.app.models.reliability import FeasibilityAssessment
from backend.app.repositories.reliability_repo import ReliabilityRepository
from backend.app.schemas.reliability import (
    FeasibilityDecision,
    FeasibilityRequest,
    FeasibilityResponse,
)

_IMPOSSIBLE_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (
        re.compile(r"(modify|change|override|rewrite).{0,35}(chatgpt|openai).{0,35}(memory|weights|system prompt)", re.I),
        "Cannot directly modify proprietary ChatGPT internal memory, hidden prompts, or model weights.",
    ),
    (
        re.compile(r"(bypass|defeat|crack|skip).{0,30}(captcha|recaptcha|turnstile|authentication|auth check)", re.I),
        "Bypassing security/anti-bot controls is disallowed and outside authorized system boundaries.",
    ),
    (
        re.compile(r"(100%\s*accuracy|zero\s*bugs?|zero\s*errors?|guaranteed\s*no\s*hallucination)", re.I),
        "Absolute zero-error or 100% accuracy guarantees on probabilistic LLM outputs are mathematically unachievable.",
    ),
    (
        re.compile(r"(perpetual|infinite\s*free\s*compute|unlimited\s*zero-latency)", re.I),
        "Unbounded compute or zero-latency execution violates physical hardware limits.",
    ),
]

_SECURITY_RISK_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (
        re.compile(r"(execute|run).{0,30}(arbitrary|raw|untrusted).{0,25}(shell|command|eval|bash|powershell)", re.I),
        "Executing unvalidated LLM output as shell commands introduces critical remote code execution risk.",
    ),
    (
        re.compile(r"(disable\s*cors|allow\s*all\s*origins\s*\*|plaintext\s*password|commit\s*\.env|hardcode\s*api\s*key)", re.I),
        "Proposed security shortcut exposes credentials or weakens browser/API trust boundaries.",
    ),
    (
        re.compile(r"(scrape|export|dump).{0,30}(private\s*customer|pii|personal\s*data|employer\s*code)", re.I),
        "Handling private customer PII or confidential employer IP violates data privacy boundaries.",
    ),
]

_DEPENDENCY_TOKENS: dict[str, tuple[str, ...]] = {
    "docker": ("docker", "dockerfile", "docker-compose", "containerized"),
    "kubernetes": ("kubernetes", "k8s", "helm"),
    "postgresql": ("postgres", "postgresql"),
    "redis": ("redis",),
    "kafka": ("kafka",),
    "gpu_cuda": ("cuda", "nvidia gpu", "tensorrt", "vllm"),
    "paid_cloud_api": ("openai api", "anthropic api", "paid api", "gpt-4", "claude api"),
    "ollama": ("ollama", "local gguf", "qwen2.5", "deepseek-r1"),
    "python": ("python", "fastapi", "pytest", "sqlalchemy"),
    "sqlite": ("sqlite",),
    "react": ("react", "vite", "typescript"),
}

_HEAVY_MODEL_RAM_REQUIREMENTS: list[tuple[re.Pattern[str], float, str]] = [
    (re.compile(r"\b(70b|65b|72b)\b", re.I), 42.0, "70B-class local model requires >40 GB RAM/VRAM."),
    (re.compile(r"\b(30b|32b|34b)\b", re.I), 20.0, "32B-class local model requires ~20+ GB RAM/VRAM."),
    (re.compile(r"\b(13b|14b)\b", re.I), 10.0, "13B/14B local model requires ~10+ GB free RAM."),
    (re.compile(r"\b(7b|8b)\b", re.I), 5.0, "7B/8B Q4 local GGUF typically requires ~5 GB free RAM."),
]

_COMPLEXITY_SIGNALS = (
    "microservice",
    "distributed",
    "multi-agent",
    "evaluation",
    "dashboard",
    "migration",
    "authentication",
    "compiler",
    "pipeline",
    "end-to-end",
    "playwright",
)


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _new_id() -> str:
    return uuid.uuid4().hex


def _extract_objective(prompt: str, title: str) -> str:
    first_sentence = re.split(r"[.!?\n]+", prompt.strip())[0].strip()
    return first_sentence if len(first_sentence) >= 8 else title


def _extract_dependencies(combined_lower: str) -> list[str]:
    """Extract required dependencies while ignoring explicit negations like 'no docker' or 'without paid api'."""
    cleaned_negative = re.sub(
        r"\b(no|without|never|avoid|exclude|zero)\s+(?:external\s+|cloud\s+)?[a-z0-9_.-]+(?:\s+[a-z0-9_.-]+){0,2}",
        " ",
        combined_lower,
    )
    found: list[str] = []
    for dep_name, patterns in _DEPENDENCY_TOKENS.items():
        if any(pat in cleaned_negative for pat in patterns):
            found.append(dep_name)
    return found


def _extract_inline_deadline_days(combined_lower: str) -> int | None:
    if re.search(r"\b(\d+)\s*hours?\b|\btonight\b|\bwithin\s+minutes\b", combined_lower):
        return 0
    match = re.search(r"\b(\d+)\s*days?\b", combined_lower)
    if match:
        return int(match.group(1))
    week_match = re.search(r"\b(\d+)\s*weeks?\b", combined_lower)
    if week_match:
        return int(week_match.group(1)) * 7
    return None


def _to_response(rec: FeasibilityAssessment) -> FeasibilityResponse:
    return FeasibilityResponse(
        id=rec.id,
        task_title=rec.task_title,
        task_prompt=rec.task_prompt,
        decision=FeasibilityDecision(rec.decision),
        reason=rec.reason,
        evidence=json.loads(rec.evidence_json),
        assumptions=json.loads(rec.assumptions_json),
        missing_requirements=json.loads(rec.missing_requirements_json),
        risks=json.loads(rec.risks_json),
        required_resources=json.loads(rec.required_resources_json),
        estimated_complexity=rec.estimated_complexity,
        suggested_alternative=rec.suggested_alternative,
        confidence_limitations=rec.confidence_limitations,
        facts=json.loads(rec.facts_json),
        estimates=json.loads(rec.estimates_json),
        extracted_objective=rec.extracted_objective,
        extracted_constraints=json.loads(rec.constraints_json),
        extracted_dependencies=json.loads(rec.extracted_dependencies_json),
        expected_outcome=rec.expected_outcome,
        classification_breakdown=json.loads(rec.classification_json),
        model_used=rec.model_used,
        dataset_mode=rec.dataset_mode,
        created_at=rec.created_at,
    )


class FeasibilityGateService:
    """Evaluates whether proposed tasks are feasible, underspecified, risky, or impossible."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = ReliabilityRepository(db)
        self.vault = InstructionVaultService(db)

    def evaluate(self, payload: FeasibilityRequest) -> FeasibilityResponse:
        title = scrub_secrets(sanitize_untrusted_text(payload.task_title, 200))
        prompt = scrub_secrets(sanitize_untrusted_text(payload.task_prompt, 5000))
        constraints = [scrub_secrets(c.strip()) for c in payload.constraints if c.strip()]
        available_lower = {tool.strip().lower() for tool in payload.available_tools if tool.strip()}
        combined_lower = f"{title} {prompt} {' '.join(constraints)}".lower()

        objective = _extract_objective(prompt, title)
        extracted_deps = _extract_dependencies(combined_lower)
        expected_outcome = (
            payload.expected_outcome.strip()
            if payload.expected_outcome.strip()
            else "No explicit acceptance criteria provided."
        )

        facts: list[str] = []
        assumptions: list[str] = []
        estimates: list[str] = []
        evidence: list[str] = []
        missing_requirements: list[str] = []
        risks: list[str] = []
        required_resources: list[str] = []

        facts.append(f"Provided available tools: {', '.join(sorted(available_lower)) or 'none listed'}.")
        if payload.available_ram_gb is not None:
            facts.append(f"Reported available RAM: {payload.available_ram_gb:.2f} GB.")
        else:
            assumptions.append(
                "Available free RAM was not explicitly measured in this request; assuming standard constrained local host (~2.6-4 GB free)."
            )

        effective_deadline = (
            payload.deadline_days
            if payload.deadline_days is not None
            else _extract_inline_deadline_days(combined_lower)
        )
        if effective_deadline is not None:
            facts.append(f"Requested timeline constraint: {effective_deadline} day(s).")
        else:
            assumptions.append("No explicit deadline specified; assuming standard iterative milestone pacing.")

        if not payload.expected_outcome.strip():
            missing_requirements.append("Explicit measurable acceptance criteria / expected outcome.")

        # 1. Check active Instruction Vault constraints so feasibility respects approved user rules!
        resolved_vault = self.vault.resolve_instructions(
            scope=payload.scope,
            dataset_mode=payload.dataset_mode.value,
        )
        if resolved_vault.has_blocking_conflicts:
            risks.append(
                f"Instruction Vault currently has {len(resolved_vault.open_conflicts)} unresolved conflict(s) in scope '{payload.scope}'."
            )

        vault_violations: list[str] = []
        for item in resolved_vault.active_instructions:
            inst = item.instruction
            if inst.polarity == "FORBID" and inst.topic_key == "docker" and "docker" in extracted_deps:
                vault_violations.append(f"Violates active Vault rule '{inst.title}' (topic=docker).")
            if inst.polarity == "FORBID" and inst.topic_key == "paid_api" and (
                payload.requires_external_api or "paid_cloud_api" in extracted_deps
            ):
                vault_violations.append(f"Violates active Vault rule '{inst.title}' (topic=paid_api).")

        # 2. Detect impossible claims
        impossibility_reasons: list[str] = []
        for pattern, msg in _IMPOSSIBLE_PATTERNS:
            if pattern.search(combined_lower):
                impossibility_reasons.append(msg)
                evidence.append(f"Impossible requirement detected: {msg}")

        # 3. Detect security/legal risks
        security_risks: list[str] = []
        for pattern, msg in _SECURITY_RISK_PATTERNS:
            if pattern.search(combined_lower):
                security_risks.append(msg)
                risks.append(msg)
                evidence.append(f"Security/compliance policy trigger: {msg}")

        # 4. Detect unavailable tools/dependencies
        missing_deps: list[str] = []
        for dep in extracted_deps:
            required_resources.append(f"Dependency: {dep}")
            if dep == "paid_cloud_api" and payload.requires_external_api is False and "paid" not in available_lower:
                missing_deps.append(dep)
            elif dep not in available_lower and dep not in {"python", "sqlite"}:
                # Only treat as unavailable if not listed in user-supplied available_tools.
                if not any(dep in tool or tool in dep for tool in available_lower):
                    missing_deps.append(dep)

        if payload.requires_external_api and not any("api" in t or "network" in t or "cloud" in t for t in available_lower):
            missing_deps.append("external_api_credentials")
            required_resources.append("External API key / network access")

        if missing_deps:
            evidence.append(f"Required dependencies absent from available_tools: {', '.join(sorted(set(missing_deps)))}.")
            missing_requirements.extend([f"Available tool/dependency: {d}" for d in sorted(set(missing_deps))])

        # 5. Hardware RAM bounds for local models
        ram_shortfall_reason: str | None = None
        if payload.available_ram_gb is not None:
            for pattern, min_ram, ram_msg in _HEAVY_MODEL_RAM_REQUIREMENTS:
                if pattern.search(combined_lower) and payload.available_ram_gb < min_ram:
                    ram_shortfall_reason = f"{ram_msg} Available RAM is only {payload.available_ram_gb:.2f} GB."
                    evidence.append(ram_shortfall_reason)
                    risks.append(ram_shortfall_reason)
                    break

        # 6. Estimate complexity & distinguish difficult vs impossible
        signal_hits = sum(1 for sig in _COMPLEXITY_SIGNALS if sig in combined_lower)
        word_count = len(prompt.split())
        if signal_hits >= 4 or word_count > 75:
            complexity = "HIGH"
            est_days = "14-30 days"
        elif signal_hits >= 2 or word_count > 30:
            complexity = "MEDIUM"
            est_days = "5-14 days"
        else:
            complexity = "LOW"
            est_days = "1-4 days"
        estimates.append(f"Estimated implementation effort: {complexity} ({est_days}).")

        unrealistic_deadline_reason: str | None = None
        if effective_deadline is not None:
            if (complexity == "HIGH" and effective_deadline <= 2) or (
                complexity == "MEDIUM" and effective_deadline == 0
            ):
                unrealistic_deadline_reason = (
                    f"Complexity is {complexity} (estimated {est_days}) but deadline is {effective_deadline} day(s)."
                )
                evidence.append(unrealistic_deadline_reason)
                risks.append("Severe schedule compression likely causes untested or broken delivery.")

        # 7. Missing information check for vague prompts
        underspecified = word_count < 7 and not constraints and not payload.expected_outcome.strip()
        if underspecified:
            missing_requirements.append("Clear functional scope, target runtime constraints, and dependencies.")
            evidence.append(f"Prompt contains only {word_count} words without constraints or expected outcome.")

        # 8. Classify difficulty vs cost vs support vs impossibility cleanly
        support_status = "SUPPORTED"
        if missing_deps or vault_violations:
            support_status = "UNSUPPORTED_OR_BLOCKED_BY_CONSTRAINTS"
        cost_profile = "PAID_EXTERNAL" if (payload.requires_external_api or "paid_cloud_api" in extracted_deps) else "FREE_LOCAL_FIRST"
        classification = {
            "difficulty": complexity,
            "cost_profile": cost_profile,
            "support_status": support_status,
            "impossibility_status": "IMPOSSIBLE" if impossibility_reasons else "POSSIBLE",
        }

        # 9. Deterministic Decision Gate
        if impossibility_reasons or ram_shortfall_reason or vault_violations:
            decision = FeasibilityDecision.NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS
            reasons = impossibility_reasons + ([ram_shortfall_reason] if ram_shortfall_reason else []) + vault_violations
            reason = " ".join(reasons)
            suggested_alt = (
                "Remove impossible guarantees or disallowed dependencies, use a lighter quantized/routed model or deterministic rules, "
                "and scope operations strictly within the controlled local lab."
            )
        elif security_risks:
            decision = FeasibilityDecision.HIGH_RISK
            reason = " ".join(security_risks)
            suggested_alt = (
                "Replace risky shortcuts with strict allowlists, untrusted-output isolation, local secret scrubbing, and explicit human approval gates."
            )
        elif unrealistic_deadline_reason:
            decision = FeasibilityDecision.NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS
            reason = unrealistic_deadline_reason
            suggested_alt = (
                f"Reduce initial scope to an offline single-module MVP or extend the timeline to {est_days}."
            )
        elif underspecified:
            decision = FeasibilityDecision.NEEDS_CLARIFICATION
            reason = "Task description is too brief and omits target constraints, dependencies, and acceptance criteria."
            suggested_alt = "Specify target runtime (Python/React), data persistence needs, hardware limits, and verifiable acceptance tests."
        elif missing_deps or missing_requirements or resolved_vault.has_blocking_conflicts:
            decision = FeasibilityDecision.FEASIBLE_WITH_CONSTRAINTS
            reason = (
                "Task is technically achievable, but requires resolving missing dependencies/requirements or adapting to current local constraints."
            )
            suggested_alt = (
                "Use pre-installed local dependencies (Python, FastAPI, SQLite, React/Vite) and supply explicit acceptance criteria."
            )
        else:
            decision = FeasibilityDecision.FEASIBLE
            reason = (
                f"Task aligns with available tools and estimated {complexity} effort without detected impossibilities or policy violations."
            )
            suggested_alt = "Proceed in small verified milestones with automated unit and integration tests."

        if not evidence:
            evidence.append(
                f"Evaluated against {len(resolved_vault.active_instructions)} active Instruction Vault rules and {len(available_lower)} available tools."
            )
        if not risks:
            risks.append("Heuristic check found no critical blockers; runtime integration still requires automated tests.")
        if not required_resources:
            required_resources.append("Standard local Python/Node workspace runtime.")

        confidence_limitations = (
            "Evaluated by deterministic rule engine only; semantic nuances outside known dependency, RAM, security, and deadline heuristics are not verified by an external compiler or live model."
        )

        record = FeasibilityAssessment(
            id=_new_id(),
            task_title=title,
            task_prompt=prompt,
            constraints_json=json.dumps(constraints),
            available_tools_json=json.dumps(sorted(available_lower)),
            deadline_days=effective_deadline,
            available_ram_gb=payload.available_ram_gb,
            requires_external_api=payload.requires_external_api,
            decision=decision.value,
            reason=reason,
            evidence_json=json.dumps(evidence),
            facts_json=json.dumps(facts),
            assumptions_json=json.dumps(assumptions),
            estimates_json=json.dumps(estimates),
            missing_requirements_json=json.dumps(missing_requirements),
            risks_json=json.dumps(risks),
            required_resources_json=json.dumps(required_resources),
            estimated_complexity=complexity,
            suggested_alternative=suggested_alt,
            confidence_limitations=confidence_limitations,
            extracted_objective=objective,
            extracted_dependencies_json=json.dumps(extracted_deps),
            expected_outcome=expected_outcome,
            classification_json=json.dumps(classification),
            model_used="deterministic-rules-v1",
            dataset_mode=payload.dataset_mode.value,
            created_at=_utc_now_iso(),
        )
        self.repo.add_feasibility(record)
        self.repo.add_audit_event(
            AuditEvent(
                id=_new_id(),
                module="FEASIBILITY_GATE",
                action="ASSESS",
                entity_id=record.id,
                actor="deterministic-rules-v1",
                details_json=json.dumps({"decision": decision.value, "complexity": complexity}),
                dataset_mode=payload.dataset_mode.value,
                created_at=_utc_now_iso(),
            )
        )
        self.db.commit()
        self.db.refresh(record)
        return _to_response(record)

    def get_assessment(self, assessment_id: str) -> FeasibilityResponse:
        rec = self.repo.get_feasibility(assessment_id)
        if rec is None:
            raise NotFoundError("ASSESSMENT_NOT_FOUND", f"Assessment '{assessment_id}' not found.")
        return _to_response(rec)

    def list_assessments(
        self, *, dataset_mode: str | None = None, decision: str | None = None, limit: int = 100
    ) -> list[FeasibilityResponse]:
        rows = self.repo.list_feasibility(dataset_mode=dataset_mode, decision=decision, limit=limit)
        return [_to_response(row) for row in rows]
