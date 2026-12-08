"""FastAPI endpoints for Module A: Feasibility Gate."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session

from backend.app.core.rate_limit import limiter
from backend.app.persistence.database import get_db
from backend.app.reliability.feasibility import FeasibilityGateService
from backend.app.schemas.instruction import DatasetMode
from backend.app.schemas.reliability import (
    FeasibilityDecision,
    FeasibilityRequest,
    FeasibilityResponse,
)

router = APIRouter(prefix="/feasibility", tags=["Feasibility Gate"])


def _service(db: Session = Depends(get_db)) -> FeasibilityGateService:
    return FeasibilityGateService(db)


@router.post("/assess", response_model=FeasibilityResponse, status_code=201)
@limiter.limit("60/minute")
def assess_feasibility(
    request: Request,
    payload: FeasibilityRequest,
    svc: FeasibilityGateService = Depends(_service),
) -> FeasibilityResponse:
    """Evaluate technical feasibility using deterministic rules and active Vault constraints."""
    _ = request
    return svc.evaluate(payload)


@router.get("/assessments", response_model=list[FeasibilityResponse])
def list_assessments(
    dataset_mode: DatasetMode | None = Query(default=None),
    decision: FeasibilityDecision | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    svc: FeasibilityGateService = Depends(_service),
) -> list[FeasibilityResponse]:
    """List saved feasibility assessments."""
    return svc.list_assessments(
        dataset_mode=dataset_mode.value if dataset_mode else None,
        decision=decision.value if decision else None,
        limit=limit,
    )


@router.get("/assessments/{assessment_id}", response_model=FeasibilityResponse)
def get_assessment(
    assessment_id: str,
    svc: FeasibilityGateService = Depends(_service),
) -> FeasibilityResponse:
    """Fetch a single feasibility assessment by ID."""
    return svc.get_assessment(assessment_id)
