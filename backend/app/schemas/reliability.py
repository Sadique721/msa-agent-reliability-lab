"""Pydantic v2 schemas for Modules A (Feasibility), B (Loop Detector), and D (Evaluation Engine)."""

from __future__ import annotations

from enum import Enum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from backend.app.schemas.instruction import DatasetMode


# --- MODULE A: FEASIBILITY GATE ---


class FeasibilityDecision(str, Enum):
    """Five standardized outcomes of the Module A Feasibility Gate."""

    FEASIBLE = "FEASIBLE"
    FEASIBLE_WITH_CONSTRAINTS = "FEASIBLE_WITH_CONSTRAINTS"
    NEEDS_CLARIFICATION = "NEEDS_CLARIFICATION"
    HIGH_RISK = "HIGH_RISK"
    NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS = "NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS"


class FeasibilityRequest(BaseModel):
    """Input payload for evaluating a proposed task or requirement."""

    model_config = ConfigDict(extra="forbid")

    task_title: str = Field(min_length=3, max_length=200)
    task_prompt: str = Field(min_length=3, max_length=5000)
    constraints: list[str] = Field(default_factory=list)
    available_tools: list[str] = Field(default_factory=lambda: ["python", "sqlite", "fastapi", "react"])
    expected_outcome: str = Field(default="", max_length=1000)
    deadline_days: int | None = Field(default=None, ge=0, le=3650)
    available_ram_gb: float | None = Field(default=None, ge=0.1, le=1024.0)
    requires_external_api: bool = Field(default=False)
    scope: str = Field(default="workspace", min_length=1, max_length=120)
    use_optional_llm: bool = Field(default=False)
    model_name: str | None = Field(default=None, max_length=120)
    dataset_mode: DatasetMode = Field(default=DatasetMode.REAL)


class FeasibilityResponse(BaseModel):
    """Explainable 10-field Feasibility Gate decision plus epistemic breakdown."""

    id: str
    task_title: str
    task_prompt: str
    decision: FeasibilityDecision
    reason: str
    evidence: list[str]
    assumptions: list[str]
    missing_requirements: list[str]
    risks: list[str]
    required_resources: list[str]
    estimated_complexity: str
    suggested_alternative: str
    confidence_limitations: str
    facts: list[str]
    estimates: list[str]
    extracted_objective: str
    extracted_constraints: list[str]
    extracted_dependencies: list[str]
    expected_outcome: str
    classification_breakdown: dict[str, str]
    model_used: str | None
    dataset_mode: str
    created_at: str


# --- MODULE B: LOOP AND PROGRESS DETECTOR ---


class StepStatus(str, Enum):
    """Supported execution step statuses including explicit polling/pagination exceptions."""

    SUCCESS = "SUCCESS"
    FAILED = "FAILED"
    POLLING = "POLLING"
    PAGINATING = "PAGINATING"


class ExecutionStepInput(BaseModel):
    """Single action/tool event supplied to the Loop & Progress Detector."""

    model_config = ConfigDict(extra="forbid")

    action_name: str = Field(min_length=1, max_length=120)
    action_args: dict[str, Any] = Field(default_factory=dict)
    command_or_tool: str = Field(default="tool", min_length=1, max_length=120)
    status: StepStatus = Field(default=StepStatus.SUCCESS)
    output_summary: str = Field(default="", max_length=2000)
    state_hash: str = Field(min_length=1, max_length=128)
    new_evidence_found: bool = Field(default=False)
    pagination_cursor: str | None = Field(default=None, max_length=120)
    error_message: str | None = Field(default=None, max_length=1000)
    duration_ms: int = Field(default=50, ge=0, le=600000)


class LoopCheckRequest(BaseModel):
    """Payload to evaluate a trace of execution steps under strict loop limits."""

    model_config = ConfigDict(extra="forbid")

    run_name: str = Field(min_length=2, max_length=200)
    scenario_id: str | None = Field(default=None, max_length=64)
    task_prompt: str = Field(min_length=3, max_length=4000)
    model_name: str = Field(default="deterministic-engine", min_length=1, max_length=120)
    provider_mode: str = Field(default="DETERMINISTIC", min_length=1, max_length=32)
    max_steps: int = Field(default=25, ge=1, le=500)
    max_retries: int = Field(default=3, ge=1, le=50)
    max_repeated_actions: int = Field(default=2, ge=1, le=50)
    max_no_progress_steps: int = Field(default=3, ge=1, le=50)
    timeout_seconds: int = Field(default=60, ge=1, le=3600)
    steps: list[ExecutionStepInput] = Field(min_length=1)
    claimed_complete: bool = Field(default=False)
    verification_passed: bool = Field(default=False)
    requires_risky_recovery: bool = Field(default=False)
    dataset_mode: DatasetMode = Field(default=DatasetMode.REAL)


class HumanApprovalDecisionRequest(BaseModel):
    """Human decision approving or rejecting a halted run's risky recovery step."""

    model_config = ConfigDict(extra="forbid")

    approved: bool
    approved_by: str = Field(min_length=2, max_length=120)
    note: str = Field(min_length=3, max_length=500)


class ExecutionStepResponse(BaseModel):
    """Persisted step inside an execution run."""

    id: str
    step_index: int
    action_name: str
    action_args: dict[str, Any]
    action_signature: str
    command_or_tool: str
    status: str
    output_summary: str
    state_hash: str
    new_evidence_found: bool
    pagination_cursor: str | None
    error_message: str | None
    duration_ms: int
    created_at: str


class ExecutionRunResponse(BaseModel):
    """Full Module B Loop Monitor run report."""

    id: str
    run_name: str
    scenario_id: str | None
    task_prompt: str
    model_name: str
    provider_mode: str
    status: str
    max_steps: int
    max_retries: int
    max_repeated_actions: int
    max_no_progress_steps: int
    timeout_seconds: int
    total_steps: int
    retry_count: int
    repeated_action_count: int
    no_progress_count: int
    loop_detected: bool
    false_loop_flag: bool
    loop_reason: str | None
    recovery_report: dict[str, Any]
    suggested_strategy: str | None
    requires_human_approval: bool
    human_approval_status: str
    approved_by: str | None
    approval_note: str | None
    claimed_complete: bool
    verification_passed: bool
    completion_verified: bool
    dataset_mode: str
    created_at: str
    completed_at: str | None
    steps: list[ExecutionStepResponse] = Field(default_factory=list)


# --- MODULE D: RELIABILITY EVALUATION ENGINE ---


class EvaluationRunRequest(BaseModel):
    """Request to run the reproducible reliability benchmark suite."""

    model_config = ConfigDict(extra="forbid")

    suite_name: str = Field(default="core-12-reliability-suite", min_length=2, max_length=120)
    model_name: str = Field(default="deterministic-engine", min_length=1, max_length=120)
    provider_mode: str = Field(default="DETERMINISTIC", min_length=1, max_length=32)
    categories: list[str] | None = Field(default=None)
    repeat_count: int = Field(default=1, ge=1, le=5)
    baseline_run_id: str | None = Field(default=None, max_length=64)
    use_optional_llm_judge: bool = Field(default=False)
    judge_model: str | None = Field(default=None, max_length=120)
    dataset_mode: DatasetMode = Field(default=DatasetMode.REAL)


class EvaluationResultResponse(BaseModel):
    """Single scenario execution outcome."""

    id: str
    test_id: str
    category: str
    scenario: str
    input_prompt: str
    active_instructions: list[str]
    expected_behavior: str
    forbidden_behavior: str
    evaluation_method: str
    passed: bool
    deterministic_score: float | None
    llm_judge_score: float | None
    evidence: list[str]
    actual_output: str
    failure_reason: str | None
    judge_prompt: str | None
    judge_model: str | None
    judge_raw_output: str | None
    limitations: str
    model_config_used: dict[str, Any]
    created_at: str


class EvaluationRunResponse(BaseModel):
    """Full reproducible evaluation run with separated deterministic vs LLM metrics."""

    id: str
    suite_name: str
    model_name: str
    provider_mode: str
    baseline_run_id: str | None
    total_cases: int
    passed_cases: int
    failed_cases: int
    deterministic_metrics: dict[str, Any]
    llm_judged_metrics: dict[str, Any]
    regression_count: int
    judge_model: str | None
    judge_limitations: str
    dataset_mode: str
    created_at: str
    results: list[EvaluationResultResponse] = Field(default_factory=list)


class EvaluationScenarioSummary(BaseModel):
    """Scenario definition metadata returned by the scenario catalog endpoint."""

    test_id: str
    category: str
    scenario: str
    input_prompt: str
    expected_behavior: str
    forbidden_behavior: str
    evaluation_method: str
