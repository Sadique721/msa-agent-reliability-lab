"""Repository layer for Module C (Persistent Instruction Vault) and Audit Events."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.app.models.instruction import (
    AuditEvent,
    Instruction,
    InstructionConflict,
    InstructionVersion,
)


class InstructionRepository:
    """Encapsulates all SQLite persistence operations for Instruction Vault."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def add_instruction(self, instruction: Instruction) -> Instruction:
        self.db.add(instruction)
        return instruction

    def add_version(self, version: InstructionVersion) -> InstructionVersion:
        self.db.add(version)
        return version

    def add_conflict(self, conflict: InstructionConflict) -> InstructionConflict:
        self.db.add(conflict)
        return conflict

    def add_audit_event(self, event: AuditEvent) -> AuditEvent:
        self.db.add(event)
        return event

    def get_by_id(self, instruction_id: str) -> Instruction | None:
        return self.db.get(Instruction, instruction_id)

    def get_by_hash(self, normalized_hash: str, dataset_mode: str) -> list[Instruction]:
        stmt = (
            select(Instruction)
            .where(
                Instruction.normalized_hash == normalized_hash,
                Instruction.dataset_mode == dataset_mode,
                Instruction.status != "DISABLED",
            )
            .order_by(Instruction.created_at.asc())
        )
        return list(self.db.scalars(stmt).all())

    def list_instructions(
        self,
        *,
        dataset_mode: str | None = None,
        category: str | None = None,
        status: str | None = None,
        scope: str | None = None,
    ) -> list[Instruction]:
        stmt = select(Instruction)
        if dataset_mode is not None:
            stmt = stmt.where(Instruction.dataset_mode == dataset_mode)
        if category is not None:
            stmt = stmt.where(Instruction.category == category)
        if status is not None:
            stmt = stmt.where(Instruction.status == status)
        if scope is not None:
            stmt = stmt.where(Instruction.scope == scope)
        stmt = stmt.order_by(Instruction.created_at.desc())
        return list(self.db.scalars(stmt).all())

    def list_versions(self, instruction_id: str) -> list[InstructionVersion]:
        stmt = (
            select(InstructionVersion)
            .where(InstructionVersion.instruction_id == instruction_id)
            .order_by(InstructionVersion.version_number.asc())
        )
        return list(self.db.scalars(stmt).all())

    def get_version(self, instruction_id: str, version_number: int) -> InstructionVersion | None:
        stmt = select(InstructionVersion).where(
            InstructionVersion.instruction_id == instruction_id,
            InstructionVersion.version_number == version_number,
        )
        return self.db.scalar(stmt)

    def get_conflict_by_id(self, conflict_id: str) -> InstructionConflict | None:
        return self.db.get(InstructionConflict, conflict_id)

    def list_conflicts(self, resolution_status: str | None = None) -> list[InstructionConflict]:
        stmt = select(InstructionConflict)
        if resolution_status is not None:
            stmt = stmt.where(InstructionConflict.resolution_status == resolution_status)
        stmt = stmt.order_by(InstructionConflict.created_at.desc())
        return list(self.db.scalars(stmt).all())

    def find_open_conflict_pair(self, id_a: str, id_b: str) -> InstructionConflict | None:
        stmt = select(InstructionConflict).where(
            InstructionConflict.resolution_status == "OPEN",
            (
                (InstructionConflict.instruction_a_id == id_a)
                & (InstructionConflict.instruction_b_id == id_b)
            )
            | (
                (InstructionConflict.instruction_a_id == id_b)
                & (InstructionConflict.instruction_b_id == id_a)
            ),
        )
        return self.db.scalar(stmt)

    def list_conflicts_for_instruction(
        self, instruction_id: str, resolution_status: str | None = "OPEN"
    ) -> list[InstructionConflict]:
        stmt = select(InstructionConflict).where(
            (InstructionConflict.instruction_a_id == instruction_id)
            | (InstructionConflict.instruction_b_id == instruction_id)
        )
        if resolution_status is not None:
            stmt = stmt.where(InstructionConflict.resolution_status == resolution_status)
        return list(self.db.scalars(stmt).all())

    def list_audit_events(
        self, module: str | None = None, dataset_mode: str | None = None, limit: int = 100
    ) -> list[AuditEvent]:
        stmt = select(AuditEvent)
        if module is not None:
            stmt = stmt.where(AuditEvent.module == module)
        if dataset_mode is not None:
            stmt = stmt.where(AuditEvent.dataset_mode == dataset_mode)
        stmt = stmt.order_by(AuditEvent.created_at.desc()).limit(limit)
        return list(self.db.scalars(stmt).all())

    def delete_instruction(self, instruction: Instruction) -> None:
        self.db.delete(instruction)
