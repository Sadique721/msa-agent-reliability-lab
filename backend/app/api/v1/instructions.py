"""FastAPI endpoints for Module C: Persistent Instruction Vault."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from backend.app.instructions.service import InstructionVaultService
from backend.app.persistence.database import get_db
from backend.app.schemas.instruction import (
    AuditEventResponse,
    ConflictResolveRequest,
    DatasetMode,
    InstructionCategory,
    InstructionConflictResponse,
    InstructionCreate,
    InstructionDeleteRequest,
    InstructionResolutionResponse,
    InstructionResponse,
    InstructionStatus,
    InstructionUpdate,
    InstructionVersionResponse,
    MarkSuppliedRequest,
)

router = APIRouter(prefix="/instructions", tags=["Instruction Vault"])


class ApproveRequest(BaseModel):
    """Explicit approval payload for pending instructions."""

    model_config = ConfigDict(extra="forbid")
    approved_by: str = Field(default="user", min_length=1, max_length=120)


class DisableRequest(BaseModel):
    """Disable request payload preserving version history."""

    model_config = ConfigDict(extra="forbid")
    actor: str = Field(default="user", min_length=1, max_length=120)
    reason: str = Field(default="Disabled by user", min_length=2, max_length=500)


class RestoreRequest(BaseModel):
    """Restore request payload."""

    model_config = ConfigDict(extra="forbid")
    actor: str = Field(default="user", min_length=1, max_length=120)


def _vault(db: Session = Depends(get_db)) -> InstructionVaultService:
    return InstructionVaultService(db)


@router.get("", response_model=list[InstructionResponse])
def list_instructions(
    dataset_mode: DatasetMode | None = Query(default=None),
    category: InstructionCategory | None = Query(default=None),
    status: InstructionStatus | None = Query(default=None),
    scope: str | None = Query(default=None),
    vault: InstructionVaultService = Depends(_vault),
) -> list[InstructionResponse]:
    """List instructions filtered by dataset mode, category, status, or scope."""
    return vault.list_instructions(
        dataset_mode=dataset_mode.value if dataset_mode else None,
        category=category.value if category else None,
        status=status.value if status else None,
        scope=scope,
    )


@router.post("", response_model=InstructionResponse, status_code=201)
def create_instruction(
    payload: InstructionCreate,
    vault: InstructionVaultService = Depends(_vault),
) -> InstructionResponse:
    """Create a new versioned instruction with duplicate and conflict checks."""
    return vault.create_instruction(payload)


@router.get("/resolve", response_model=InstructionResolutionResponse)
def resolve_instructions(
    scope: str = Query(default="workspace"),
    dataset_mode: DatasetMode = Query(default=DatasetMode.REAL),
    vault: InstructionVaultService = Depends(_vault),
) -> InstructionResolutionResponse:
    """Return deterministic resolved instruction precedence before execution."""
    return vault.resolve_instructions(scope=scope, dataset_mode=dataset_mode.value)


@router.get("/conflicts", response_model=list[InstructionConflictResponse])
def list_conflicts(
    resolution_status: str | None = Query(default=None),
    vault: InstructionVaultService = Depends(_vault),
) -> list[InstructionConflictResponse]:
    """List open or historical equal-priority instruction conflicts."""
    return vault.list_conflicts(resolution_status=resolution_status)


@router.post("/conflicts/{conflict_id}/resolve", response_model=InstructionConflictResponse)
def resolve_conflict(
    conflict_id: str,
    payload: ConflictResolveRequest,
    vault: InstructionVaultService = Depends(_vault),
) -> InstructionConflictResponse:
    """Resolve an equal-priority conflict via explicit user decision."""
    return vault.resolve_conflict(conflict_id, payload)


@router.post("/mark-supplied", response_model=list[InstructionResponse])
def mark_supplied(
    payload: MarkSuppliedRequest,
    vault: InstructionVaultService = Depends(_vault),
) -> list[InstructionResponse]:
    """Mark specific instructions as actually supplied to an active model prompt."""
    return vault.mark_supplied(payload)


@router.get("/audit", response_model=list[AuditEventResponse])
def list_vault_audit_events(
    dataset_mode: DatasetMode | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    vault: InstructionVaultService = Depends(_vault),
) -> list[AuditEventResponse]:
    """Return Instruction Vault audit events."""
    events = vault.list_audit_events(
        dataset_mode=dataset_mode.value if dataset_mode else None,
        limit=limit,
    )
    return [AuditEventResponse.model_validate(evt) for evt in events]


@router.get("/{instruction_id}", response_model=InstructionResponse)
def get_instruction(
    instruction_id: str,
    vault: InstructionVaultService = Depends(_vault),
) -> InstructionResponse:
    """Retrieve a single instruction by ID."""
    return vault.get_instruction(instruction_id)


@router.put("/{instruction_id}", response_model=InstructionResponse)
def update_instruction(
    instruction_id: str,
    payload: InstructionUpdate,
    vault: InstructionVaultService = Depends(_vault),
) -> InstructionResponse:
    """Update an instruction cleanly while preserving full immutable version history."""
    return vault.update_instruction(instruction_id, payload)


@router.post("/{instruction_id}/approve", response_model=InstructionResponse)
def approve_instruction(
    instruction_id: str,
    payload: ApproveRequest,
    vault: InstructionVaultService = Depends(_vault),
) -> InstructionResponse:
    """Approve a pending instruction."""
    return vault.approve_instruction(instruction_id, approved_by=payload.approved_by)


@router.post("/{instruction_id}/disable", response_model=InstructionResponse)
def disable_instruction(
    instruction_id: str,
    payload: DisableRequest,
    vault: InstructionVaultService = Depends(_vault),
) -> InstructionResponse:
    """Disable an instruction without erasing version history."""
    return vault.disable_instruction(instruction_id, actor=payload.actor, reason=payload.reason)


@router.post("/{instruction_id}/restore/{version_number}", response_model=InstructionResponse)
def restore_instruction_version(
    instruction_id: str,
    version_number: int,
    payload: RestoreRequest | None = None,
    vault: InstructionVaultService = Depends(_vault),
) -> InstructionResponse:
    """Restore an older snapshot as a new audited version."""
    actor = payload.actor if payload else "user"
    return vault.restore_version(instruction_id, version_number, actor=actor)


@router.get("/{instruction_id}/versions", response_model=list[InstructionVersionResponse])
def get_instruction_versions(
    instruction_id: str,
    vault: InstructionVaultService = Depends(_vault),
) -> list[InstructionVersionResponse]:
    """Return full version history for an instruction."""
    return vault.get_versions(instruction_id)


@router.post("/{instruction_id}/delete")
def delete_instruction_with_approval(
    instruction_id: str,
    payload: InstructionDeleteRequest,
    vault: InstructionVaultService = Depends(_vault),
) -> dict[str, str]:
    """Delete an instruction only when explicit approval phrase is supplied."""
    return vault.delete_instruction(instruction_id, payload)
