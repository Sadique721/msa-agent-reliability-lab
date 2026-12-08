"""FastAPI endpoints for Module B: Loop & Progress Detector."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session

from backend.app.core.rate_limit import limiter
from backend.app.persistence.database import get_db
from backend.app.reliability.loop_detector import LoopDetectorService
from backend.app.schemas.instruction import DatasetMode
from backend.app.schemas.reliability import (
    ExecutionRunResponse,
    HumanApprovalDecisionRequest,
    LoopCheckRequest,
)

router = APIRouter(prefix="/loops", tags=["Loop Monitor"])


def _service(db: Session = Depends(get_db)) -> LoopDetectorService:
    return LoopDetectorService(db)


@router.post("/evaluate", response_model=ExecutionRunResponse, status_code=201)
@limiter.limit("60/minute")
def evaluate_execution_trace(
    request: Request,
    payload: LoopCheckRequest,
    svc: LoopDetectorService = Depends(_service),
) -> ExecutionRunResponse:
    """Evaluate an agent execution trace, enforce halt thresholds, and preserve history."""
    _ = request
    return svc.evaluate_trace(payload)


@router.get("/runs", response_model=list[ExecutionRunResponse])
def list_execution_runs(
    dataset_mode: DatasetMode | None = Query(default=None),
    status: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    svc: LoopDetectorService = Depends(_service),
) -> list[ExecutionRunResponse]:
    """List monitored execution runs."""
    return svc.list_runs(
        dataset_mode=dataset_mode.value if dataset_mode else None,
        status=status,
        limit=limit,
    )


@router.get("/runs/{run_id}", response_model=ExecutionRunResponse)
def get_execution_run(
    run_id: str,
    svc: LoopDetectorService = Depends(_service),
) -> ExecutionRunResponse:
    """Retrieve a monitored execution run with full step trace."""
    return svc.get_run(run_id)


@router.post("/runs/{run_id}/approval", response_model=ExecutionRunResponse)
def decide_human_approval(
    run_id: str,
    payload: HumanApprovalDecisionRequest,
    svc: LoopDetectorService = Depends(_service),
) -> ExecutionRunResponse:
    """Approve or reject a halted run's pending risky recovery step."""
    return svc.submit_human_approval(run_id, payload)
