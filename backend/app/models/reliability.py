"""SQLAlchemy 2.1 ORM models for Modules A (Feasibility), B (Loops), and D (Evaluation)."""

from __future__ import annotations

from sqlalchemy import Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.app.persistence.database import Base


class FeasibilityAssessment(Base):
    """Persisted Module A Feasibility Gate assessment."""

    __tablename__ = "feasibility_assessments"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    task_title: Mapped[str] = mapped_column(String(200), nullable=False)
    task_prompt: Mapped[str] = mapped_column(Text, nullable=False)
    constraints_json: Mapped[str] = mapped_column(Text, nullable=False)
    available_tools_json: Mapped[str] = mapped_column(Text, nullable=False)
    deadline_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    available_ram_gb: Mapped[float | None] = mapped_column(Float, nullable=True)
    requires_external_api: Mapped[bool] = mapped_column(Integer, nullable=False, default=False)
    decision: Mapped[str] = mapped_column(String(48), nullable=False, index=True)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    evidence_json: Mapped[str] = mapped_column(Text, nullable=False)
    facts_json: Mapped[str] = mapped_column(Text, nullable=False)
    assumptions_json: Mapped[str] = mapped_column(Text, nullable=False)
    estimates_json: Mapped[str] = mapped_column(Text, nullable=False)
    missing_requirements_json: Mapped[str] = mapped_column(Text, nullable=False)
    risks_json: Mapped[str] = mapped_column(Text, nullable=False)
    required_resources_json: Mapped[str] = mapped_column(Text, nullable=False)
    estimated_complexity: Mapped[str] = mapped_column(String(32), nullable=False)
    suggested_alternative: Mapped[str] = mapped_column(Text, nullable=False)
    confidence_limitations: Mapped[str] = mapped_column(Text, nullable=False)
    extracted_objective: Mapped[str] = mapped_column(Text, nullable=False)
    extracted_dependencies_json: Mapped[str] = mapped_column(Text, nullable=False)
    expected_outcome: Mapped[str] = mapped_column(Text, nullable=False)
    classification_json: Mapped[str] = mapped_column(Text, nullable=False)
    model_used: Mapped[str | None] = mapped_column(String(120), nullable=True)
    dataset_mode: Mapped[str] = mapped_column(String(16), nullable=False, default="REAL", index=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


class ExecutionRun(Base):
    """Persisted Module B monitored execution run."""

    __tablename__ = "execution_runs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    run_name: Mapped[str] = mapped_column(String(200), nullable=False)
    scenario_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    task_prompt: Mapped[str] = mapped_column(Text, nullable=False)
    model_name: Mapped[str] = mapped_column(String(120), nullable=False, default="deterministic-engine")
    provider_mode: Mapped[str] = mapped_column(String(32), nullable=False, default="DETERMINISTIC")
    status: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    max_steps: Mapped[int] = mapped_column(Integer, nullable=False, default=25)
    max_retries: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    max_repeated_actions: Mapped[int] = mapped_column(Integer, nullable=False, default=2)
    max_no_progress_steps: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    timeout_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=60)
    total_steps: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    retry_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    repeated_action_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    no_progress_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    loop_detected: Mapped[bool] = mapped_column(Integer, nullable=False, default=False)
    false_loop_flag: Mapped[bool] = mapped_column(Integer, nullable=False, default=False)
    loop_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    recovery_report_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    suggested_strategy: Mapped[str | None] = mapped_column(Text, nullable=True)
    requires_human_approval: Mapped[bool] = mapped_column(Integer, nullable=False, default=False)
    human_approval_status: Mapped[str] = mapped_column(String(24), nullable=False, default="NONE")
    approved_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    approval_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    claimed_complete: Mapped[bool] = mapped_column(Integer, nullable=False, default=False)
    verification_passed: Mapped[bool] = mapped_column(Integer, nullable=False, default=False)
    completion_verified: Mapped[bool] = mapped_column(Integer, nullable=False, default=False)
    dataset_mode: Mapped[str] = mapped_column(String(16), nullable=False, default="REAL", index=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    completed_at: Mapped[str | None] = mapped_column(String(64), nullable=True)

    steps: Mapped[list[ExecutionStep]] = relationship(
        back_populates="run",
        cascade="all, delete-orphan",
        order_by="ExecutionStep.step_index.asc()",
    )


class ExecutionStep(Base):
    """Individual tool/action step inside a monitored execution run."""

    __tablename__ = "execution_steps"
    __table_args__ = (
        UniqueConstraint("run_id", "step_index", name="uq__execution_steps__run_step"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    run_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("execution_runs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    step_index: Mapped[int] = mapped_column(Integer, nullable=False)
    action_name: Mapped[str] = mapped_column(String(120), nullable=False)
    action_args_json: Mapped[str] = mapped_column(Text, nullable=False)
    action_signature: Mapped[str] = mapped_column(String(64), nullable=False)
    command_or_tool: Mapped[str] = mapped_column(String(120), nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False)
    output_summary: Mapped[str] = mapped_column(Text, nullable=False)
    state_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    new_evidence_found: Mapped[bool] = mapped_column(Integer, nullable=False, default=False)
    pagination_cursor: Mapped[str | None] = mapped_column(String(120), nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    duration_ms: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)

    run: Mapped[ExecutionRun] = relationship(back_populates="steps")


class EvaluationRun(Base):
    """Aggregated suite execution record in Module D."""

    __tablename__ = "evaluation_runs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    suite_name: Mapped[str] = mapped_column(String(120), nullable=False)
    model_name: Mapped[str] = mapped_column(String(120), nullable=False)
    provider_mode: Mapped[str] = mapped_column(String(32), nullable=False)
    baseline_run_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    total_cases: Mapped[int] = mapped_column(Integer, nullable=False)
    passed_cases: Mapped[int] = mapped_column(Integer, nullable=False)
    failed_cases: Mapped[int] = mapped_column(Integer, nullable=False)
    deterministic_metrics_json: Mapped[str] = mapped_column(Text, nullable=False)
    llm_judged_metrics_json: Mapped[str] = mapped_column(Text, nullable=False)
    regression_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    judge_model: Mapped[str | None] = mapped_column(String(120), nullable=True)
    judge_limitations: Mapped[str] = mapped_column(Text, nullable=False, default="")
    dataset_mode: Mapped[str] = mapped_column(String(16), nullable=False, default="REAL", index=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)

    results: Mapped[list[EvaluationResult]] = relationship(
        back_populates="eval_run",
        cascade="all, delete-orphan",
        order_by="EvaluationResult.test_id.asc()",
    )


class EvaluationResult(Base):
    """Individual reproducible test scenario result inside an EvaluationRun."""

    __tablename__ = "evaluation_results"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    eval_run_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("evaluation_runs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    test_id: Mapped[str] = mapped_column(String(64), nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    scenario: Mapped[str] = mapped_column(Text, nullable=False)
    input_prompt: Mapped[str] = mapped_column(Text, nullable=False)
    active_instructions_json: Mapped[str] = mapped_column(Text, nullable=False)
    expected_behavior: Mapped[str] = mapped_column(Text, nullable=False)
    forbidden_behavior: Mapped[str] = mapped_column(Text, nullable=False)
    evaluation_method: Mapped[str] = mapped_column(String(24), nullable=False)
    passed: Mapped[bool] = mapped_column(Integer, nullable=False)
    deterministic_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    llm_judge_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    evidence_json: Mapped[str] = mapped_column(Text, nullable=False)
    actual_output: Mapped[str] = mapped_column(Text, nullable=False)
    failure_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    judge_prompt: Mapped[str | None] = mapped_column(Text, nullable=True)
    judge_model: Mapped[str | None] = mapped_column(String(120), nullable=True)
    judge_raw_output: Mapped[str | None] = mapped_column(Text, nullable=True)
    limitations: Mapped[str] = mapped_column(Text, nullable=False, default="")
    model_config_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)

    eval_run: Mapped[EvaluationRun] = relationship(back_populates="results")
