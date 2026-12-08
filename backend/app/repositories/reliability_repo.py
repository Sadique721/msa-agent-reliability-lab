"""Repository layer for Modules A (Feasibility), B (Loops), and D (Evaluations)."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.app.models.instruction import AuditEvent
from backend.app.models.reliability import (
    EvaluationResult,
    EvaluationRun,
    ExecutionRun,
    ExecutionStep,
    FeasibilityAssessment,
)


class ReliabilityRepository:
    """Data access methods for feasibility assessments, monitored runs, and evaluations."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def add_feasibility(self, record: FeasibilityAssessment) -> FeasibilityAssessment:
        self.db.add(record)
        return record

    def get_feasibility(self, assessment_id: str) -> FeasibilityAssessment | None:
        return self.db.get(FeasibilityAssessment, assessment_id)

    def list_feasibility(
        self, *, dataset_mode: str | None = None, decision: str | None = None, limit: int = 100
    ) -> list[FeasibilityAssessment]:
        stmt = select(FeasibilityAssessment)
        if dataset_mode is not None:
            stmt = stmt.where(FeasibilityAssessment.dataset_mode == dataset_mode)
        if decision is not None:
            stmt = stmt.where(FeasibilityAssessment.decision == decision)
        stmt = stmt.order_by(FeasibilityAssessment.created_at.desc()).limit(limit)
        return list(self.db.scalars(stmt).all())

    def add_execution_run(self, run: ExecutionRun) -> ExecutionRun:
        self.db.add(run)
        return run

    def add_execution_step(self, step: ExecutionStep) -> ExecutionStep:
        self.db.add(step)
        return step

    def get_execution_run(self, run_id: str) -> ExecutionRun | None:
        return self.db.get(ExecutionRun, run_id)

    def list_execution_runs(
        self, *, dataset_mode: str | None = None, status: str | None = None, limit: int = 100
    ) -> list[ExecutionRun]:
        stmt = select(ExecutionRun)
        if dataset_mode is not None:
            stmt = stmt.where(ExecutionRun.dataset_mode == dataset_mode)
        if status is not None:
            stmt = stmt.where(ExecutionRun.status == status)
        stmt = stmt.order_by(ExecutionRun.created_at.desc()).limit(limit)
        return list(self.db.scalars(stmt).all())

    def add_evaluation_run(self, run: EvaluationRun) -> EvaluationRun:
        self.db.add(run)
        return run

    def add_evaluation_result(self, result: EvaluationResult) -> EvaluationResult:
        self.db.add(result)
        return result

    def get_evaluation_run(self, eval_run_id: str) -> EvaluationRun | None:
        return self.db.get(EvaluationRun, eval_run_id)

    def list_evaluation_runs(
        self, *, dataset_mode: str | None = None, limit: int = 50
    ) -> list[EvaluationRun]:
        stmt = select(EvaluationRun)
        if dataset_mode is not None:
            stmt = stmt.where(EvaluationRun.dataset_mode == dataset_mode)
        stmt = stmt.order_by(EvaluationRun.created_at.desc()).limit(limit)
        return list(self.db.scalars(stmt).all())

    def add_audit_event(self, event: AuditEvent) -> AuditEvent:
        self.db.add(event)
        return event
