"""FastAPI endpoints for Module E (Evidence & Audit Center), Overview metrics, and Demo seeding."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from backend.app.instructions.service import InstructionVaultService
from backend.app.persistence.database import get_db
from backend.app.schemas.instruction import AuditEventResponse, DatasetMode
from backend.app.services.demo_seed import seed_demo_dataset
from backend.app.services.evidence_service import EvidenceCenterService

router = APIRouter(prefix="/evidence", tags=["Evidence Center"])


class PurgeDatasetRequest(BaseModel):
    """Explicit confirmation payload required to purge dataset records."""

    model_config = ConfigDict(extra="forbid")

    dataset_mode: DatasetMode
    approved_by: str = Field(min_length=2, max_length=120)
    confirm_phrase: str = Field(min_length=1, max_length=64)


class DemoSeedRequest(BaseModel):
    """Optional flag to reset existing DEMO records cleanly."""

    model_config = ConfigDict(extra="forbid")
    reset_existing: bool = False


def _service(db: Session = Depends(get_db)) -> EvidenceCenterService:
    return EvidenceCenterService(db)


@router.get("/overview")
def get_overview(
    dataset_mode: DatasetMode = Query(default=DatasetMode.REAL),
    svc: EvidenceCenterService = Depends(_service),
) -> dict[str, Any]:
    """Return real database-backed dashboard overview metrics isolated by dataset_mode."""
    return svc.get_overview_metrics(dataset_mode=dataset_mode.value)


@router.get("/audit-events", response_model=list[AuditEventResponse])
def list_all_audit_events(
    dataset_mode: DatasetMode | None = Query(default=None),
    limit: int = Query(default=150, ge=1, le=500),
    db: Session = Depends(get_db),
) -> list[AuditEventResponse]:
    """List cross-module audit events."""
    events = InstructionVaultService(db).repo.list_audit_events(
        module=None,
        dataset_mode=dataset_mode.value if dataset_mode else None,
        limit=limit,
    )
    return [AuditEventResponse.model_validate(evt) for evt in events]


@router.get("/export/json")
def export_json_bundle(
    dataset_mode: DatasetMode = Query(default=DatasetMode.REAL),
    svc: EvidenceCenterService = Depends(_service),
) -> Response:
    """Export secret-scrubbed JSON evidence archive."""
    bundle = svc.build_evidence_bundle(dataset_mode.value)
    import json

    body = json.dumps(bundle, indent=2, ensure_ascii=True)
    return Response(
        content=body,
        media_type="application/json",
        headers={
            "Content-Disposition": f'attachment; filename="msa-reliability-evidence-{dataset_mode.value.lower()}.json"'
        },
    )


@router.get("/export/markdown")
def export_markdown_report(
    dataset_mode: DatasetMode = Query(default=DatasetMode.REAL),
    svc: EvidenceCenterService = Depends(_service),
) -> Response:
    """Export secret-scrubbed Markdown evaluation & audit report."""
    md = svc.export_markdown(dataset_mode.value)
    return Response(
        content=md,
        media_type="text/markdown; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="msa-reliability-report-{dataset_mode.value.lower()}.md"'
        },
    )


@router.get("/export/csv")
def export_csv_report(
    dataset_mode: DatasetMode = Query(default=DatasetMode.REAL),
    svc: EvidenceCenterService = Depends(_service),
) -> Response:
    """Export secret-scrubbed CSV evidence table."""
    csv_text = svc.export_csv(dataset_mode.value)
    return Response(
        content=csv_text,
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="msa-reliability-evidence-{dataset_mode.value.lower()}.csv"'
        },
    )


@router.post("/purge")
def purge_dataset(
    payload: PurgeDatasetRequest,
    svc: EvidenceCenterService = Depends(_service),
) -> dict[str, Any]:
    """Delete records strictly for one dataset_mode after explicit confirmation."""
    return svc.purge_dataset(
        dataset_mode=payload.dataset_mode.value,
        confirm_phrase=payload.confirm_phrase,
        approved_by=payload.approved_by,
    )


@router.post("/demo/seed")
def seed_demo(
    payload: DemoSeedRequest | None = None,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Seed clearly labeled DEMO fixtures without mixing with REAL records."""
    reset = payload.reset_existing if payload else False
    return seed_demo_dataset(db, reset_existing=reset)
