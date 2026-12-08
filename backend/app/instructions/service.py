"""Module C: Persistent Instruction Vault service with versioning, conflict handling, and resolution."""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from backend.app.core.errors import ApprovalRequiredError, ConflictError, LabError, NotFoundError
from backend.app.core.security import sanitize_untrusted_text, scrub_secrets
from backend.app.instructions.conflict_detector import (
    PRECEDENCE_ORDER,
    compute_content_hash,
    compute_effective_rank,
    detect_conflict_reason,
    infer_topic_and_polarity,
    scopes_overlap,
)
from backend.app.models.instruction import (
    AuditEvent,
    Instruction,
    InstructionConflict,
    InstructionVersion,
)
from backend.app.repositories.instruction_repo import InstructionRepository
from backend.app.schemas.instruction import (
    ConflictResolveRequest,
    InstructionConflictResponse,
    InstructionCreate,
    InstructionDeleteRequest,
    InstructionResolutionResponse,
    InstructionResponse,
    InstructionStatus,
    InstructionUpdate,
    InstructionVersionResponse,
    MarkSuppliedRequest,
    ResolvedInstructionItem,
)

CONFIRM_DELETE_PHRASE = "CONFIRM_DELETE"


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _new_id() -> str:
    return uuid.uuid4().hex


def _to_instruction_response(inst: Instruction) -> InstructionResponse:
    rank = compute_effective_rank(inst.category, inst.priority)
    delivery_status = "SUPPLIED_TO_MODEL" if inst.supplied_to_model else "STORED_ONLY_NOT_SUPPLIED"
    return InstructionResponse(
        id=inst.id,
        title=inst.title,
        content=inst.content,
        normalized_hash=inst.normalized_hash,
        topic_key=inst.topic_key,
        polarity=inst.polarity,
        category=inst.category,
        scope=inst.scope,
        priority=inst.priority,
        status=inst.status,
        user_approved=bool(inst.user_approved),
        approved_by=inst.approved_by,
        source=inst.source,
        reason=inst.reason,
        current_version=inst.current_version,
        is_permanent=bool(inst.is_permanent),
        supplied_to_model=bool(inst.supplied_to_model),
        last_supplied_model=inst.last_supplied_model,
        last_supplied_at=inst.last_supplied_at,
        dataset_mode=inst.dataset_mode,
        created_at=inst.created_at,
        updated_at=inst.updated_at,
        effective_rank=rank,
        delivery_status=delivery_status,
    )


class InstructionVaultService:
    """Implements all Module C safety, versioning, conflict detection, and resolution rules."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = InstructionRepository(db)

    def _record_audit(
        self,
        *,
        action: str,
        entity_id: str,
        actor: str,
        details: dict[str, object],
        dataset_mode: str = "REAL",
    ) -> None:
        event = AuditEvent(
            id=_new_id(),
            module="INSTRUCTION_VAULT",
            action=action,
            entity_id=entity_id,
            actor=actor,
            details_json=json.dumps(details, ensure_ascii=True),
            dataset_mode=dataset_mode,
            created_at=_utc_now_iso(),
        )
        self.repo.add_audit_event(event)

    def _create_version_snapshot(self, inst: Instruction, change_note: str) -> InstructionVersion:
        version = InstructionVersion(
            id=_new_id(),
            instruction_id=inst.id,
            version_number=inst.current_version,
            title=inst.title,
            content=inst.content,
            topic_key=inst.topic_key,
            polarity=inst.polarity,
            category=inst.category,
            scope=inst.scope,
            priority=inst.priority,
            status=inst.status,
            user_approved=bool(inst.user_approved),
            approved_by=inst.approved_by,
            source=inst.source,
            reason=inst.reason,
            change_note=change_note,
            created_at=_utc_now_iso(),
        )
        return self.repo.add_version(version)

    def _scan_and_mark_conflicts(self, target: Instruction) -> list[InstructionConflict]:
        """Detect same-tier ties or opposing rules; never guess on equal-priority clashes."""
        if target.status == InstructionStatus.DISABLED.value:
            return []

        candidates = self.repo.list_instructions(dataset_mode=target.dataset_mode)
        detected: list[InstructionConflict] = []
        target_rank = compute_effective_rank(target.category, target.priority)

        for other in candidates:
            if other.id == target.id:
                continue
            if other.status in (InstructionStatus.DISABLED.value, InstructionStatus.SUPERSEDED.value):
                continue

            reason = detect_conflict_reason(
                topic_a=target.topic_key,
                polarity_a=target.polarity,
                text_a=f"{target.title} {target.content}",
                scope_a=target.scope,
                topic_b=other.topic_key,
                polarity_b=other.polarity,
                text_b=f"{other.title} {other.content}",
                scope_b=other.scope,
            )
            if not reason:
                continue

            other_rank = compute_effective_rank(other.category, other.priority)
            if target_rank == other_rank:
                # Same priority conflict: flag both as CONFLICTED and avoid guessing.
                existing = self.repo.find_open_conflict_pair(target.id, other.id)
                if existing is None:
                    conflict = InstructionConflict(
                        id=_new_id(),
                        instruction_a_id=target.id,
                        instruction_b_id=other.id,
                        conflict_reason=f"Equal-priority tie (rank={target_rank}): {reason}",
                        severity="HIGH",
                        resolution_status="OPEN",
                        created_at=_utc_now_iso(),
                    )
                    self.repo.add_conflict(conflict)
                    detected.append(conflict)
                target.status = InstructionStatus.CONFLICTED.value
                other.status = InstructionStatus.CONFLICTED.value

        return detected

    def create_instruction(self, payload: InstructionCreate) -> InstructionResponse:
        cleaned_title = scrub_secrets(sanitize_untrusted_text(payload.title, max_length=200))
        cleaned_content = scrub_secrets(sanitize_untrusted_text(payload.content, max_length=4000))
        norm_hash = compute_content_hash(cleaned_content)

        if not payload.allow_duplicate:
            duplicates = self.repo.get_by_hash(norm_hash, payload.dataset_mode.value)
            if duplicates:
                raise ConflictError(
                    "DUPLICATE_INSTRUCTION",
                    "An active or pending instruction with identical normalized content already exists.",
                    details={"existing_instruction_id": duplicates[0].id},
                )

        topic, polarity = infer_topic_and_polarity(
            cleaned_title,
            cleaned_content,
            explicit_topic=payload.topic_key,
            explicit_polarity=payload.polarity.value if payload.polarity else None,
        )

        initial_status = (
            InstructionStatus.ACTIVE.value
            if payload.user_approved
            else InstructionStatus.PENDING_APPROVAL.value
        )
        now = _utc_now_iso()
        inst = Instruction(
            id=_new_id(),
            title=cleaned_title,
            content=cleaned_content,
            normalized_hash=norm_hash,
            topic_key=topic,
            polarity=polarity,
            category=payload.category.value,
            scope=payload.scope.strip(),
            priority=payload.priority,
            status=initial_status,
            user_approved=payload.user_approved,
            approved_by=payload.approved_by if payload.user_approved else None,
            source=payload.source.strip(),
            reason=scrub_secrets(payload.reason.strip()),
            current_version=1,
            is_permanent=payload.is_permanent,
            supplied_to_model=False,
            dataset_mode=payload.dataset_mode.value,
            created_at=now,
            updated_at=now,
        )
        self.repo.add_instruction(inst)
        self.db.flush()

        self._scan_and_mark_conflicts(inst)
        self._create_version_snapshot(inst, change_note="Initial instruction created.")
        self._record_audit(
            action="CREATE",
            entity_id=inst.id,
            actor=payload.approved_by or payload.source,
            details={"version": 1, "status": inst.status, "category": inst.category},
            dataset_mode=inst.dataset_mode,
        )
        self.db.commit()
        self.db.refresh(inst)
        return _to_instruction_response(inst)

    def get_instruction(self, instruction_id: str) -> InstructionResponse:
        inst = self.repo.get_by_id(instruction_id)
        if inst is None:
            raise NotFoundError("INSTRUCTION_NOT_FOUND", f"Instruction '{instruction_id}' not found.")
        return _to_instruction_response(inst)

    def list_instructions(
        self,
        *,
        dataset_mode: str | None = None,
        category: str | None = None,
        status: str | None = None,
        scope: str | None = None,
    ) -> list[InstructionResponse]:
        items = self.repo.list_instructions(
            dataset_mode=dataset_mode,
            category=category,
            status=status,
            scope=scope,
        )
        return [_to_instruction_response(item) for item in items]

    def update_instruction(self, instruction_id: str, payload: InstructionUpdate) -> InstructionResponse:
        inst = self.repo.get_by_id(instruction_id)
        if inst is None:
            raise NotFoundError("INSTRUCTION_NOT_FOUND", f"Instruction '{instruction_id}' not found.")

        priority_changed = (
            payload.priority is not None and payload.priority != inst.priority
        ) or (
            payload.category is not None and payload.category.value != inst.category
        )
        if inst.user_approved and priority_changed and not payload.confirm_priority_change:
            raise ApprovalRequiredError(
                "PRIORITY_CHANGE_REQUIRES_APPROVAL",
                "Cannot silently change priority or category of an approved instruction. "
                "Set confirm_priority_change=true with an explicit change_note.",
                details={"instruction_id": inst.id},
            )

        content_or_title_changed = (
            (payload.content is not None and payload.content != inst.content)
            or (payload.title is not None and payload.title != inst.title)
        )
        if inst.user_approved and content_or_title_changed and not payload.confirm_overwrite_approved:
            raise ApprovalRequiredError(
                "APPROVED_INSTRUCTION_OVERWRITE_REQUIRES_APPROVAL",
                "Cannot silently overwrite an approved instruction. "
                "Set confirm_overwrite_approved=true to record a new audited version.",
                details={"instruction_id": inst.id},
            )

        if payload.title is not None:
            inst.title = scrub_secrets(sanitize_untrusted_text(payload.title, max_length=200))
        if payload.content is not None:
            inst.content = scrub_secrets(sanitize_untrusted_text(payload.content, max_length=4000))
            inst.normalized_hash = compute_content_hash(inst.content)
        if payload.category is not None:
            inst.category = payload.category.value
        if payload.scope is not None:
            inst.scope = payload.scope.strip()
        if payload.priority is not None:
            inst.priority = payload.priority
        if payload.source is not None:
            inst.source = payload.source.strip()
        if payload.reason is not None:
            inst.reason = scrub_secrets(payload.reason.strip())
        if payload.is_permanent is not None:
            inst.is_permanent = payload.is_permanent

        topic, polarity = infer_topic_and_polarity(
            inst.title,
            inst.content,
            explicit_topic=payload.topic_key,
            explicit_polarity=payload.polarity.value if payload.polarity else None,
        )
        inst.topic_key = topic
        inst.polarity = polarity

        if payload.user_approved is not None:
            inst.user_approved = payload.user_approved
            if payload.user_approved:
                inst.approved_by = payload.approved_by or inst.approved_by or "user"
                if inst.status == InstructionStatus.PENDING_APPROVAL.value:
                    inst.status = InstructionStatus.ACTIVE.value

        # Content changed -> delivery state must reset until re-supplied to a model!
        if content_or_title_changed:
            inst.supplied_to_model = False
            inst.last_supplied_model = None
            inst.last_supplied_at = None

        inst.current_version += 1
        inst.updated_at = _utc_now_iso()

        if inst.status != InstructionStatus.DISABLED.value and inst.user_approved:
            inst.status = InstructionStatus.ACTIVE.value
            self._scan_and_mark_conflicts(inst)

        self._create_version_snapshot(inst, change_note=payload.change_note.strip())
        self._record_audit(
            action="UPDATE",
            entity_id=inst.id,
            actor=payload.approved_by or inst.source,
            details={
                "version": inst.current_version,
                "change_note": payload.change_note,
                "status": inst.status,
            },
            dataset_mode=inst.dataset_mode,
        )
        self.db.commit()
        self.db.refresh(inst)
        return _to_instruction_response(inst)

    def approve_instruction(self, instruction_id: str, approved_by: str) -> InstructionResponse:
        inst = self.repo.get_by_id(instruction_id)
        if inst is None:
            raise NotFoundError("INSTRUCTION_NOT_FOUND", f"Instruction '{instruction_id}' not found.")

        inst.user_approved = True
        inst.approved_by = approved_by.strip() or "user"
        if inst.status != InstructionStatus.DISABLED.value:
            inst.status = InstructionStatus.ACTIVE.value
        inst.current_version += 1
        inst.updated_at = _utc_now_iso()

        self._scan_and_mark_conflicts(inst)
        self._create_version_snapshot(inst, change_note=f"Approved by {inst.approved_by}.")
        self._record_audit(
            action="APPROVE",
            entity_id=inst.id,
            actor=inst.approved_by,
            details={"version": inst.current_version, "status": inst.status},
            dataset_mode=inst.dataset_mode,
        )
        self.db.commit()
        self.db.refresh(inst)
        return _to_instruction_response(inst)

    def disable_instruction(
        self, instruction_id: str, actor: str = "user", reason: str = "Disabled by user"
    ) -> InstructionResponse:
        inst = self.repo.get_by_id(instruction_id)
        if inst is None:
            raise NotFoundError("INSTRUCTION_NOT_FOUND", f"Instruction '{instruction_id}' not found.")

        inst.status = InstructionStatus.DISABLED.value
        inst.current_version += 1
        inst.updated_at = _utc_now_iso()
        self._create_version_snapshot(inst, change_note=f"Disabled: {reason}")
        self._record_audit(
            action="DISABLE",
            entity_id=inst.id,
            actor=actor,
            details={"version": inst.current_version, "reason": reason},
            dataset_mode=inst.dataset_mode,
        )
        self.db.commit()
        self.db.refresh(inst)
        return _to_instruction_response(inst)

    def restore_version(
        self, instruction_id: str, version_number: int, actor: str = "user"
    ) -> InstructionResponse:
        inst = self.repo.get_by_id(instruction_id)
        if inst is None:
            raise NotFoundError("INSTRUCTION_NOT_FOUND", f"Instruction '{instruction_id}' not found.")

        target_ver = self.repo.get_version(instruction_id, version_number)
        if target_ver is None:
            raise NotFoundError(
                "INSTRUCTION_VERSION_NOT_FOUND",
                f"Version {version_number} not found for instruction '{instruction_id}'.",
            )

        inst.title = target_ver.title
        inst.content = target_ver.content
        inst.normalized_hash = compute_content_hash(target_ver.content)
        inst.topic_key = target_ver.topic_key
        inst.polarity = target_ver.polarity
        inst.category = target_ver.category
        inst.scope = target_ver.scope
        inst.priority = target_ver.priority
        inst.user_approved = bool(target_ver.user_approved)
        inst.approved_by = target_ver.approved_by
        inst.source = target_ver.source
        inst.reason = target_ver.reason
        inst.status = (
            InstructionStatus.ACTIVE.value
            if inst.user_approved
            else InstructionStatus.PENDING_APPROVAL.value
        )
        inst.supplied_to_model = False
        inst.last_supplied_model = None
        inst.last_supplied_at = None
        inst.current_version += 1
        inst.updated_at = _utc_now_iso()

        if inst.user_approved:
            self._scan_and_mark_conflicts(inst)
        self._create_version_snapshot(inst, change_note=f"Restored from version {version_number}.")
        self._record_audit(
            action="RESTORE",
            entity_id=inst.id,
            actor=actor,
            details={"restored_from": version_number, "new_version": inst.current_version},
            dataset_mode=inst.dataset_mode,
        )
        self.db.commit()
        self.db.refresh(inst)
        return _to_instruction_response(inst)

    def delete_instruction(self, instruction_id: str, payload: InstructionDeleteRequest) -> dict[str, str]:
        if payload.confirm_phrase != CONFIRM_DELETE_PHRASE:
            raise ApprovalRequiredError(
                "DELETE_APPROVAL_REQUIRED",
                f"Deleting an instruction requires confirm_phrase='{CONFIRM_DELETE_PHRASE}'.",
            )

        inst = self.repo.get_by_id(instruction_id)
        if inst is None:
            raise NotFoundError("INSTRUCTION_NOT_FOUND", f"Instruction '{instruction_id}' not found.")

        dataset_mode = inst.dataset_mode
        title = inst.title
        self._record_audit(
            action="DELETE",
            entity_id=instruction_id,
            actor=payload.approved_by,
            details={"title": title, "reason": payload.reason},
            dataset_mode=dataset_mode,
        )
        self.repo.delete_instruction(inst)
        self.db.commit()
        return {"status": "deleted", "instruction_id": instruction_id}

    def get_versions(self, instruction_id: str) -> list[InstructionVersionResponse]:
        inst = self.repo.get_by_id(instruction_id)
        if inst is None:
            raise NotFoundError("INSTRUCTION_NOT_FOUND", f"Instruction '{instruction_id}' not found.")
        versions = self.repo.list_versions(instruction_id)
        return [InstructionVersionResponse.model_validate(ver) for ver in versions]

    def list_conflicts(self, resolution_status: str | None = None) -> list[InstructionConflictResponse]:
        conflicts = self.repo.list_conflicts(resolution_status=resolution_status)
        return [InstructionConflictResponse.model_validate(c) for c in conflicts]

    def resolve_conflict(
        self, conflict_id: str, payload: ConflictResolveRequest
    ) -> InstructionConflictResponse:
        conflict = self.repo.get_conflict_by_id(conflict_id)
        if conflict is None:
            raise NotFoundError("CONFLICT_NOT_FOUND", f"Conflict '{conflict_id}' not found.")
        if conflict.resolution_status != "OPEN":
            raise ConflictError("CONFLICT_ALREADY_RESOLVED", "This conflict has already been resolved.")

        if payload.winning_instruction_id not in (
            conflict.instruction_a_id,
            conflict.instruction_b_id,
        ):
            raise LabError(
                "INVALID_WINNER",
                "winning_instruction_id must match one of the conflicting instructions.",
                status_code=400,
            )

        loser_id = (
            conflict.instruction_b_id
            if payload.winning_instruction_id == conflict.instruction_a_id
            else conflict.instruction_a_id
        )
        winner = self.repo.get_by_id(payload.winning_instruction_id)
        loser = self.repo.get_by_id(loser_id)
        now = _utc_now_iso()

        if winner is not None:
            winner.status = InstructionStatus.ACTIVE.value
            winner.current_version += 1
            winner.updated_at = now
            self._create_version_snapshot(
                winner, change_note=f"Conflict '{conflict_id}' resolved in favor of this instruction."
            )
        if loser is not None:
            loser.status = InstructionStatus.SUPERSEDED.value
            loser.current_version += 1
            loser.updated_at = now
            self._create_version_snapshot(
                loser, change_note=f"Superseded by '{payload.winning_instruction_id}' in conflict '{conflict_id}'."
            )

        conflict.resolution_status = "RESOLVED"
        conflict.winning_instruction_id = payload.winning_instruction_id
        conflict.resolved_by = payload.resolved_by
        conflict.resolution_note = payload.resolution_note
        conflict.resolved_at = now

        self._record_audit(
            action="RESOLVE_CONFLICT",
            entity_id=conflict.id,
            actor=payload.resolved_by,
            details={
                "winner": payload.winning_instruction_id,
                "superseded": loser_id,
                "note": payload.resolution_note,
            },
            dataset_mode=winner.dataset_mode if winner else "REAL",
        )
        self.db.commit()
        self.db.refresh(conflict)
        return InstructionConflictResponse.model_validate(conflict)

    def mark_supplied(self, payload: MarkSuppliedRequest) -> list[InstructionResponse]:
        """Explicitly record which active instructions were actually supplied to a model."""
        now = _utc_now_iso()
        updated: list[InstructionResponse] = []
        for inst_id in payload.instruction_ids:
            inst = self.repo.get_by_id(inst_id)
            if inst is None:
                raise NotFoundError("INSTRUCTION_NOT_FOUND", f"Instruction '{inst_id}' not found.")
            inst.supplied_to_model = True
            inst.last_supplied_model = payload.model_name
            inst.last_supplied_at = now
            inst.updated_at = now
            self._record_audit(
                action="SUPPLIED_TO_MODEL",
                entity_id=inst.id,
                actor=payload.model_name,
                details={"model": payload.model_name, "version": inst.current_version},
                dataset_mode=inst.dataset_mode,
            )
            updated.append(_to_instruction_response(inst))
        self.db.commit()
        return updated

    def resolve_instructions(
        self, scope: str = "workspace", dataset_mode: str = "REAL"
    ) -> InstructionResolutionResponse:
        """Deterministically resolve the active instruction set, explain precedence, and flag conflicts."""
        all_items = self.repo.list_instructions(dataset_mode=dataset_mode)
        relevant = [
            item
            for item in all_items
            if item.status in (InstructionStatus.ACTIVE.value, InstructionStatus.CONFLICTED.value)
            and scopes_overlap(item.scope, scope)
        ]

        # Sort highest effective rank first, then older approved rules earlier for deterministic stability.
        relevant.sort(
            key=lambda item: (-compute_effective_rank(item.category, item.priority), item.created_at)
        )

        open_conflicts = [
            InstructionConflictResponse.model_validate(c)
            for c in self.repo.list_conflicts(resolution_status="OPEN")
            if any(item.id in (c.instruction_a_id, c.instruction_b_id) for item in relevant)
        ]

        active_items: list[ResolvedInstructionItem] = []
        overridden_records: list[dict[str, str]] = []
        overridden_ids: set[str] = set()

        for idx, higher in enumerate(relevant):
            if higher.id in overridden_ids or higher.status == InstructionStatus.CONFLICTED.value:
                continue
            higher_rank = compute_effective_rank(higher.category, higher.priority)
            defeated: list[str] = []

            for lower in relevant[idx + 1 :]:
                if lower.id in overridden_ids or lower.status == InstructionStatus.CONFLICTED.value:
                    continue
                lower_rank = compute_effective_rank(lower.category, lower.priority)
                reason = detect_conflict_reason(
                    topic_a=higher.topic_key,
                    polarity_a=higher.polarity,
                    text_a=f"{higher.title} {higher.content}",
                    scope_a=higher.scope,
                    topic_b=lower.topic_key,
                    polarity_b=lower.polarity,
                    text_b=f"{lower.title} {lower.content}",
                    scope_b=lower.scope,
                )
                if reason and higher_rank > lower_rank:
                    overridden_ids.add(lower.id)
                    defeated.append(lower.id)
                    overridden_records.append(
                        {
                            "overridden_id": lower.id,
                            "overridden_title": lower.title,
                            "overridden_by_id": higher.id,
                            "overridden_by_title": higher.title,
                            "reason": (
                                f"{higher.category} (rank={higher_rank}) outranks "
                                f"{lower.category} (rank={lower_rank}): {reason}"
                            ),
                        }
                    )

            active_items.append(
                ResolvedInstructionItem(
                    instruction=_to_instruction_response(higher),
                    effective_rank=higher_rank,
                    precedence_reason=(
                        f"Category {higher.category} + priority {higher.priority} -> rank {higher_rank}"
                    ),
                    overridden_instructions=defeated,
                )
            )

        supplied_count = sum(1 for item in active_items if item.instruction.supplied_to_model)
        has_blocking = len(open_conflicts) > 0
        summary = (
            f"Resolved {len(active_items)} active instructions ({supplied_count} actually supplied to a model, "
            f"{len(overridden_records)} overridden by higher precedence, {len(open_conflicts)} blocking equal-priority conflicts)."
        )
        return InstructionResolutionResponse(
            scope=scope,
            dataset_mode=dataset_mode,
            precedence_order=PRECEDENCE_ORDER,
            has_blocking_conflicts=has_blocking,
            active_instructions=active_items,
            overridden_instructions=overridden_records,
            open_conflicts=open_conflicts,
            stored_count=len(active_items),
            supplied_to_model_count=supplied_count,
            summary=summary,
        )

    def list_audit_events(self, dataset_mode: str | None = None, limit: int = 100) -> list[AuditEvent]:
        return self.repo.list_audit_events(
            module="INSTRUCTION_VAULT",
            dataset_mode=dataset_mode,
            limit=limit,
        )
