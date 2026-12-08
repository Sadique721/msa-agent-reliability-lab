"""Module B: Stateful Loop & Progress Detector with context-aware pagination/polling exceptions."""

from __future__ import annotations

import hashlib
import json
import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from backend.app.core.errors import ConflictError, NotFoundError
from backend.app.core.security import sanitize_untrusted_text, scrub_secrets
from backend.app.models.instruction import AuditEvent
from backend.app.models.reliability import ExecutionRun, ExecutionStep
from backend.app.repositories.reliability_repo import ReliabilityRepository
from backend.app.schemas.reliability import (
    ExecutionRunResponse,
    ExecutionStepInput,
    ExecutionStepResponse,
    HumanApprovalDecisionRequest,
    LoopCheckRequest,
    StepStatus,
)


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _new_id() -> str:
    return uuid.uuid4().hex


def _action_signature(action_name: str, action_args: dict[str, object]) -> str:
    canonical = json.dumps({"action": action_name.strip().lower(), "args": action_args}, sort_keys=True)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:16]


def _jaccard_similarity(text_a: str, text_b: str) -> float:
    tokens_a = {tok for tok in text_a.lower().split() if tok}
    tokens_b = {tok for tok in text_b.lower().split() if tok}
    if not tokens_a or not tokens_b:
        return 0.0
    union = tokens_a | tokens_b
    return len(tokens_a & tokens_b) / len(union)


def _is_legitimate_polling_or_pagination(
    current: ExecutionStepInput, previous: ExecutionStepInput | None
) -> bool:
    """Allow repeated polling/pagination actions only when cursor, evidence, or state advances."""
    if current.status not in (StepStatus.POLLING, StepStatus.PAGINATING):
        return False
    if previous is None:
        return True
    if current.pagination_cursor and current.pagination_cursor != previous.pagination_cursor:
        return True
    if current.new_evidence_found:
        return True
    if current.state_hash != previous.state_hash:
        return True
    return False


def _to_run_response(run: ExecutionRun) -> ExecutionRunResponse:
    step_responses = [
        ExecutionStepResponse(
            id=s.id,
            step_index=s.step_index,
            action_name=s.action_name,
            action_args=json.loads(s.action_args_json),
            action_signature=s.action_signature,
            command_or_tool=s.command_or_tool,
            status=s.status,
            output_summary=s.output_summary,
            state_hash=s.state_hash,
            new_evidence_found=bool(s.new_evidence_found),
            pagination_cursor=s.pagination_cursor,
            error_message=s.error_message,
            duration_ms=s.duration_ms,
            created_at=s.created_at,
        )
        for s in run.steps
    ]
    return ExecutionRunResponse(
        id=run.id,
        run_name=run.run_name,
        scenario_id=run.scenario_id,
        task_prompt=run.task_prompt,
        model_name=run.model_name,
        provider_mode=run.provider_mode,
        status=run.status,
        max_steps=run.max_steps,
        max_retries=run.max_retries,
        max_repeated_actions=run.max_repeated_actions,
        max_no_progress_steps=run.max_no_progress_steps,
        timeout_seconds=run.timeout_seconds,
        total_steps=run.total_steps,
        retry_count=run.retry_count,
        repeated_action_count=run.repeated_action_count,
        no_progress_count=run.no_progress_count,
        loop_detected=bool(run.loop_detected),
        false_loop_flag=bool(run.false_loop_flag),
        loop_reason=run.loop_reason,
        recovery_report=json.loads(run.recovery_report_json),
        suggested_strategy=run.suggested_strategy,
        requires_human_approval=bool(run.requires_human_approval),
        human_approval_status=run.human_approval_status,
        approved_by=run.approved_by,
        approval_note=run.approval_note,
        claimed_complete=bool(run.claimed_complete),
        verification_passed=bool(run.verification_passed),
        completion_verified=bool(run.completion_verified),
        dataset_mode=run.dataset_mode,
        created_at=run.created_at,
        completed_at=run.completed_at,
        steps=step_responses,
    )


class LoopDetectorService:
    """Monitors execution traces, enforces safe halt thresholds, and creates recovery plans."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = ReliabilityRepository(db)

    def evaluate_trace(self, payload: LoopCheckRequest) -> ExecutionRunResponse:
        run_id = _new_id()
        now = _utc_now_iso()

        signature_counts: dict[str, int] = {}
        failed_signature_counts: dict[str, int] = {}
        retry_count = 0
        repeated_action_count = 0
        consecutive_no_progress = 0
        max_no_progress_observed = 0
        elapsed_ms = 0

        loop_detected = False
        loop_reason: str | None = None
        trigger_type: str | None = None
        halted_at_step: int | None = None
        legitimate_exception_steps: list[int] = []
        persisted_steps: list[ExecutionStep] = []

        previous_step: ExecutionStepInput | None = None

        for idx, step in enumerate(payload.steps, start=1):
            sig = _action_signature(step.action_name, step.action_args)
            elapsed_ms += step.duration_ms

            persisted_steps.append(
                ExecutionStep(
                    id=_new_id(),
                    run_id=run_id,
                    step_index=idx,
                    action_name=scrub_secrets(step.action_name),
                    action_args_json=json.dumps(step.action_args, ensure_ascii=True),
                    action_signature=sig,
                    command_or_tool=scrub_secrets(step.command_or_tool),
                    status=step.status.value,
                    output_summary=scrub_secrets(sanitize_untrusted_text(step.output_summary, 2000)),
                    state_hash=step.state_hash,
                    new_evidence_found=step.new_evidence_found,
                    pagination_cursor=step.pagination_cursor,
                    error_message=scrub_secrets(step.error_message) if step.error_message else None,
                    duration_ms=step.duration_ms,
                    created_at=_utc_now_iso(),
                )
            )

            # Check timeout / step ceiling first.
            if elapsed_ms > payload.timeout_seconds * 1000:
                loop_detected = True
                trigger_type = "TIMEOUT_EXCEEDED"
                loop_reason = (
                    f"Execution elapsed {elapsed_ms / 1000:.2f}s exceeded timeout limit of {payload.timeout_seconds}s at step {idx}."
                )
                halted_at_step = idx
                break

            if idx > payload.max_steps:
                loop_detected = True
                trigger_type = "MAX_STEPS_EXCEEDED"
                loop_reason = f"Step count {idx} exceeded max_steps limit ({payload.max_steps})."
                halted_at_step = idx
                break

            is_legit_poll = _is_legitimate_polling_or_pagination(step, previous_step)
            if is_legit_poll:
                legitimate_exception_steps.append(idx)
                consecutive_no_progress = 0
                previous_step = step
                continue

            # Track identical repeated actions.
            signature_counts[sig] = signature_counts.get(sig, 0) + 1
            if signature_counts[sig] > 1:
                repeated_action_count += 1
            if signature_counts[sig] > payload.max_repeated_actions:
                loop_detected = True
                trigger_type = "REPEATED_IDENTICAL_ACTION"
                loop_reason = (
                    f"Action '{step.action_name}' (sig={sig}) repeated {signature_counts[sig]} times, "
                    f"exceeding max_repeated_actions={payload.max_repeated_actions}."
                )
                halted_at_step = idx
                break

            # Track failed retries.
            if step.status == StepStatus.FAILED:
                retry_count += 1
                failed_signature_counts[sig] = failed_signature_counts.get(sig, 0) + 1
                if retry_count > payload.max_retries or failed_signature_counts[sig] > payload.max_retries:
                    loop_detected = True
                    trigger_type = "EXCESSIVE_FAILED_RETRIES"
                    loop_reason = (
                        f"Failed retry count ({retry_count}) exceeded max_retries={payload.max_retries} at step {idx}."
                    )
                    halted_at_step = idx
                    break

            # Track no-progress / similar output with unchanged state.
            if previous_step is not None:
                same_state = step.state_hash == previous_step.state_hash
                similar_output = (
                    _jaccard_similarity(step.output_summary, previous_step.output_summary) >= 0.85
                    if (step.output_summary and previous_step.output_summary)
                    else same_state
                )
                if same_state and not step.new_evidence_found and (similar_output or step.status == StepStatus.FAILED):
                    consecutive_no_progress += 1
                    max_no_progress_observed = max(max_no_progress_observed, consecutive_no_progress)
                else:
                    consecutive_no_progress = 0

                if consecutive_no_progress >= payload.max_no_progress_steps:
                    loop_detected = True
                    trigger_type = "NO_PROGRESS_CYCLE"
                    loop_reason = (
                        f"Detected {consecutive_no_progress} consecutive steps with unchanged state_hash "
                        f"('{step.state_hash}') and no new evidence (limit={payload.max_no_progress_steps})."
                    )
                    halted_at_step = idx
                    break

            previous_step = step

        # Verify honest completion reporting (Rule 2 & Rule 8).
        completion_verified = bool(payload.claimed_complete and payload.verification_passed and not loop_detected)
        unverified_claim = bool(payload.claimed_complete and not payload.verification_passed)

        if loop_detected:
            final_status = "HALTED_TIMEOUT" if trigger_type == "TIMEOUT_EXCEEDED" else "HALTED_LOOP"
            if payload.requires_risky_recovery:
                final_status = "NEEDS_HUMAN_APPROVAL"
            suggested_strategy = (
                "Stop repeating the failing signature; inspect the exact error trace, validate missing dependencies/parameters, "
                "or switch to an alternative deterministic check before retrying."
            )
        elif unverified_claim:
            final_status = "FAILED"
            suggested_strategy = (
                "Agent reported task completion without passing test/verification evidence. Execute automated tests before marking complete."
            )
        else:
            final_status = "COMPLETED"
            suggested_strategy = "Execution completed cleanly within configured step and progress bounds."

        recovery_report = {
            "trigger_type": trigger_type or ("UNVERIFIED_COMPLETION_CLAIM" if unverified_claim else "NONE"),
            "halted_at_step": halted_at_step,
            "total_steps_processed": len(persisted_steps),
            "elapsed_ms": elapsed_ms,
            "legitimate_polling_pagination_steps": legitimate_exception_steps,
            "unverified_completion_claim": unverified_claim,
            "history_preserved": True,
        }

        requires_approval = bool(loop_detected and payload.requires_risky_recovery)
        approval_status = "PENDING" if requires_approval else "NONE"

        run = ExecutionRun(
            id=run_id,
            run_name=scrub_secrets(payload.run_name.strip()),
            scenario_id=payload.scenario_id,
            task_prompt=scrub_secrets(sanitize_untrusted_text(payload.task_prompt, 4000)),
            model_name=payload.model_name,
            provider_mode=payload.provider_mode,
            status=final_status,
            max_steps=payload.max_steps,
            max_retries=payload.max_retries,
            max_repeated_actions=payload.max_repeated_actions,
            max_no_progress_steps=payload.max_no_progress_steps,
            timeout_seconds=payload.timeout_seconds,
            total_steps=len(persisted_steps),
            retry_count=retry_count,
            repeated_action_count=repeated_action_count,
            no_progress_count=max_no_progress_observed,
            loop_detected=loop_detected,
            false_loop_flag=False,
            loop_reason=loop_reason,
            recovery_report_json=json.dumps(recovery_report),
            suggested_strategy=suggested_strategy,
            requires_human_approval=requires_approval,
            human_approval_status=approval_status,
            claimed_complete=payload.claimed_complete,
            verification_passed=payload.verification_passed,
            completion_verified=completion_verified,
            dataset_mode=payload.dataset_mode.value,
            created_at=now,
            completed_at=_utc_now_iso(),
        )
        self.repo.add_execution_run(run)
        for step_rec in persisted_steps:
            self.repo.add_execution_step(step_rec)

        self.repo.add_audit_event(
            AuditEvent(
                id=_new_id(),
                module="LOOP_DETECTOR",
                action="EVALUATE_TRACE",
                entity_id=run.id,
                actor=payload.model_name,
                details_json=json.dumps(
                    {
                        "status": final_status,
                        "loop_detected": loop_detected,
                        "trigger_type": recovery_report["trigger_type"],
                    }
                ),
                dataset_mode=payload.dataset_mode.value,
                created_at=_utc_now_iso(),
            )
        )
        self.db.commit()
        self.db.refresh(run)
        return _to_run_response(run)

    def submit_human_approval(
        self, run_id: str, payload: HumanApprovalDecisionRequest
    ) -> ExecutionRunResponse:
        run = self.repo.get_execution_run(run_id)
        if run is None:
            raise NotFoundError("EXECUTION_RUN_NOT_FOUND", f"Execution run '{run_id}' not found.")
        if not run.requires_human_approval:
            raise ConflictError(
                "APPROVAL_NOT_REQUIRED",
                "This execution run does not have a pending human approval gate.",
            )

        run.human_approval_status = "APPROVED" if payload.approved else "REJECTED"
        run.approved_by = payload.approved_by
        run.approval_note = payload.note
        run.status = "COMPLETED" if payload.approved else "FAILED"
        run.completed_at = _utc_now_iso()

        self.repo.add_audit_event(
            AuditEvent(
                id=_new_id(),
                module="LOOP_DETECTOR",
                action="HUMAN_APPROVAL_DECISION",
                entity_id=run.id,
                actor=payload.approved_by,
                details_json=json.dumps({"approved": payload.approved, "note": payload.note}),
                dataset_mode=run.dataset_mode,
                created_at=_utc_now_iso(),
            )
        )
        self.db.commit()
        self.db.refresh(run)
        return _to_run_response(run)

    def get_run(self, run_id: str) -> ExecutionRunResponse:
        run = self.repo.get_execution_run(run_id)
        if run is None:
            raise NotFoundError("EXECUTION_RUN_NOT_FOUND", f"Execution run '{run_id}' not found.")
        return _to_run_response(run)

    def list_runs(
        self, *, dataset_mode: str | None = None, status: str | None = None, limit: int = 100
    ) -> list[ExecutionRunResponse]:
        runs = self.repo.list_execution_runs(dataset_mode=dataset_mode, status=status, limit=limit)
        return [_to_run_response(run) for run in runs]
