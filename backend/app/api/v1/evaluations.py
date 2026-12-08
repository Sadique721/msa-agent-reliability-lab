"""FastAPI endpoints for Module D: Reliability Evaluation Engine and Model Provider Inspection."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session

from backend.app.agents.provider import DeterministicOfflineProvider, OllamaHttpProvider
from backend.app.core.rate_limit import limiter
from backend.app.persistence.database import get_db
from backend.app.reliability.evaluator import ReliabilityEvaluationService
from backend.app.schemas.instruction import DatasetMode
from backend.app.schemas.reliability import (
    EvaluationRunRequest,
    EvaluationRunResponse,
    EvaluationScenarioSummary,
)

router = APIRouter(prefix="/evaluations", tags=["Evaluation Studio"])


def _service(db: Session = Depends(get_db)) -> ReliabilityEvaluationService:
    return ReliabilityEvaluationService(db)


@router.get("/scenarios", response_model=list[EvaluationScenarioSummary])
def list_scenarios(
    svc: ReliabilityEvaluationService = Depends(_service),
) -> list[EvaluationScenarioSummary]:
    """Return the reproducible 12-category evaluation scenario catalog."""
    return svc.list_scenarios()


@router.get("/providers/status")
def check_provider_status(probe_ollama: bool = Query(default=False)) -> dict[str, Any]:
    """Report deterministic provider status and optionally probe configured Ollama HTTP endpoint."""
    offline_info = DeterministicOfflineProvider().check_health()
    if not probe_ollama:
        return {
            "offline_provider": offline_info,
            "ollama_provider": {
                "probed": False,
                "note": "Pass probe_ollama=true to test live OLLAMA_BASE_URL connectivity.",
            },
        }
    return {
        "offline_provider": offline_info,
        "ollama_provider": OllamaHttpProvider().check_health(),
    }


@router.post("/run", response_model=EvaluationRunResponse, status_code=201)
@limiter.limit("30/minute")
def run_evaluation_suite(
    request: Request,
    payload: EvaluationRunRequest,
    svc: ReliabilityEvaluationService = Depends(_service),
) -> EvaluationRunResponse:
    """Execute reproducible evaluation scenarios and compute separated deterministic vs LLM metrics."""
    _ = request
    return svc.run_suite(payload)


@router.get("/runs", response_model=list[EvaluationRunResponse])
def list_evaluation_runs(
    dataset_mode: DatasetMode | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    svc: ReliabilityEvaluationService = Depends(_service),
) -> list[EvaluationRunResponse]:
    """List historical evaluation runs."""
    return svc.list_runs(
        dataset_mode=dataset_mode.value if dataset_mode else None,
        limit=limit,
    )


@router.get("/runs/{eval_run_id}", response_model=EvaluationRunResponse)
def get_evaluation_run(
    eval_run_id: str,
    svc: ReliabilityEvaluationService = Depends(_service),
) -> EvaluationRunResponse:
    """Get a full evaluation run with scenario-level evidence."""
    return svc.get_run(eval_run_id)
