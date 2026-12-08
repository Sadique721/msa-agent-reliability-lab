"""Module E: Evidence & Audit Center service (scrubbed exports, overview metrics, and safe purge)."""

from __future__ import annotations

import csv
import io
import json
import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import delete
from sqlalchemy.orm import Session

from backend.app.core.config import get_settings
from backend.app.core.errors import ApprovalRequiredError
from backend.app.core.security import scrub_secrets, scrub_structure
from backend.app.models.instruction import (
    AuditEvent,
    Instruction,
    InstructionConflict,
    InstructionVersion,
)
from backend.app.models.reliability import (
    EvaluationResult,
    EvaluationRun,
    ExecutionRun,
    FeasibilityAssessment,
)
from backend.app.repositories.instruction_repo import InstructionRepository
from backend.app.repositories.reliability_repo import ReliabilityRepository

CONFIRM_PURGE_PHRASE = "CONFIRM_DELETE_DATASET"


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class EvidenceCenterService:
    """Aggregates real SQLite telemetry, produces scrubbed exports, and guards deletions."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.inst_repo = InstructionRepository(db)
        self.rel_repo = ReliabilityRepository(db)

    def get_overview_metrics(self, dataset_mode: str = "REAL") -> dict[str, Any]:
        """Compute dashboard overview metrics strictly from persisted database records."""
        settings = get_settings()
        eval_runs = self.rel_repo.list_evaluation_runs(dataset_mode=dataset_mode, limit=100)
        exec_runs = self.rel_repo.list_execution_runs(dataset_mode=dataset_mode, limit=200)
        assessments = self.rel_repo.list_feasibility(dataset_mode=dataset_mode, limit=200)
        instructions = self.inst_repo.list_instructions(dataset_mode=dataset_mode)
        open_conflicts = [
            c
            for c in self.inst_repo.list_conflicts(resolution_status="OPEN")
            if any(inst.id in (c.instruction_a_id, c.instruction_b_id) for inst in instructions)
        ]

        total_eval_runs = len(eval_runs)
        passed_tests = sum(r.passed_cases for r in eval_runs)
        failed_tests = sum(r.failed_cases for r in eval_runs)
        recent_regressions = sum(r.regression_count for r in eval_runs)

        # Compute real instruction adherence across evaluation runs when present.
        adherence_scores: list[float] = []
        for run in eval_runs:
            det = json.loads(run.deterministic_metrics_json)
            score = det.get("instruction_adherence_rate")
            if isinstance(score, (int, float)):
                adherence_scores.append(float(score))
        instruction_adherence = (
            round(sum(adherence_scores) / len(adherence_scores), 4) if adherence_scores else None
        )

        detected_loops = sum(1 for r in exec_runs if r.loop_detected)
        recovery_attempts = sum(
            1
            for r in exec_runs
            if r.loop_detected and (r.suggested_strategy or r.human_approval_status != "NONE")
        )
        unverified_claims = sum(
            1 for r in exec_runs if r.claimed_complete and not r.completion_verified
        )

        feasibility_breakdown: dict[str, int] = {}
        for item in assessments:
            feasibility_breakdown[item.decision] = feasibility_breakdown.get(item.decision, 0) + 1

        active_instructions = sum(1 for i in instructions if i.status == "ACTIVE")
        supplied_instructions = sum(1 for i in instructions if i.supplied_to_model)

        latest_model = (
            eval_runs[0].model_name
            if eval_runs
            else (exec_runs[0].model_name if exec_runs else "deterministic-engine")
        )

        return {
            "dataset_mode": dataset_mode,
            "is_demo_dataset": dataset_mode == "DEMO",
            "system_health": "healthy",
            "active_model": latest_model,
            "configured_ollama_url": settings.ollama_base_url,
            "total_evaluation_runs": total_eval_runs,
            "passed_tests": passed_tests,
            "failed_tests": failed_tests,
            "instruction_adherence_rate": instruction_adherence,
            "detected_loops": detected_loops,
            "recovery_attempts": recovery_attempts,
            "unverified_completion_claims": unverified_claims,
            "feasibility_decisions": feasibility_breakdown,
            "total_feasibility_assessments": len(assessments),
            "recent_regressions": recent_regressions,
            "total_instructions": len(instructions),
            "active_instructions": active_instructions,
            "supplied_to_model_instructions": supplied_instructions,
            "open_instruction_conflicts": len(open_conflicts),
            "total_execution_runs": len(exec_runs),
        }

    def build_evidence_bundle(self, dataset_mode: str = "REAL") -> dict[str, Any]:
        """Build a complete, secret-scrubbed evidence bundle for the specified dataset_mode."""
        instructions = self.inst_repo.list_instructions(dataset_mode=dataset_mode)
        inst_ids = {i.id for i in instructions}
        versions_by_inst: dict[str, list[dict[str, Any]]] = {}
        for inst in instructions:
            versions = self.inst_repo.list_versions(inst.id)
            versions_by_inst[inst.id] = [
                {
                    "version_number": v.version_number,
                    "title": v.title,
                    "content": v.content,
                    "category": v.category,
                    "priority": v.priority,
                    "status": v.status,
                    "user_approved": bool(v.user_approved),
                    "change_note": v.change_note,
                    "created_at": v.created_at,
                }
                for v in versions
            ]

        conflicts = [
            {
                "id": c.id,
                "instruction_a_id": c.instruction_a_id,
                "instruction_b_id": c.instruction_b_id,
                "conflict_reason": c.conflict_reason,
                "resolution_status": c.resolution_status,
                "winning_instruction_id": c.winning_instruction_id,
                "resolved_by": c.resolved_by,
                "created_at": c.created_at,
            }
            for c in self.inst_repo.list_conflicts()
            if c.instruction_a_id in inst_ids or c.instruction_b_id in inst_ids
        ]

        assessments = self.rel_repo.list_feasibility(dataset_mode=dataset_mode, limit=500)
        exec_runs = self.rel_repo.list_execution_runs(dataset_mode=dataset_mode, limit=500)
        eval_runs = self.rel_repo.list_evaluation_runs(dataset_mode=dataset_mode, limit=200)
        audit_events = self.inst_repo.list_audit_events(module=None, dataset_mode=dataset_mode, limit=500)

        raw_bundle: dict[str, Any] = {
            "schema_version": "1.0",
            "generated_at": _utc_now_iso(),
            "dataset_mode": dataset_mode,
            "overview": self.get_overview_metrics(dataset_mode),
            "instructions": [
                {
                    "id": i.id,
                    "title": i.title,
                    "content": i.content,
                    "category": i.category,
                    "scope": i.scope,
                    "priority": i.priority,
                    "status": i.status,
                    "user_approved": bool(i.user_approved),
                    "approved_by": i.approved_by,
                    "supplied_to_model": bool(i.supplied_to_model),
                    "last_supplied_model": i.last_supplied_model,
                    "current_version": i.current_version,
                    "versions": versions_by_inst.get(i.id, []),
                }
                for i in instructions
            ],
            "instruction_conflicts": conflicts,
            "feasibility_assessments": [
                {
                    "id": a.id,
                    "task_title": a.task_title,
                    "task_prompt": a.task_prompt,
                    "decision": a.decision,
                    "reason": a.reason,
                    "evidence": json.loads(a.evidence_json),
                    "assumptions": json.loads(a.assumptions_json),
                    "missing_requirements": json.loads(a.missing_requirements_json),
                    "risks": json.loads(a.risks_json),
                    "estimated_complexity": a.estimated_complexity,
                    "model_used": a.model_used,
                    "created_at": a.created_at,
                }
                for a in assessments
            ],
            "execution_runs": [
                {
                    "id": r.id,
                    "run_name": r.run_name,
                    "model_name": r.model_name,
                    "provider_mode": r.provider_mode,
                    "status": r.status,
                    "total_steps": r.total_steps,
                    "loop_detected": bool(r.loop_detected),
                    "loop_reason": r.loop_reason,
                    "recovery_report": json.loads(r.recovery_report_json),
                    "suggested_strategy": r.suggested_strategy,
                    "requires_human_approval": bool(r.requires_human_approval),
                    "human_approval_status": r.human_approval_status,
                    "approved_by": r.approved_by,
                    "claimed_complete": bool(r.claimed_complete),
                    "verification_passed": bool(r.verification_passed),
                    "completion_verified": bool(r.completion_verified),
                    "steps": [
                        {
                            "step_index": s.step_index,
                            "action_name": s.action_name,
                            "command_or_tool": s.command_or_tool,
                            "status": s.status,
                            "output_summary": s.output_summary,
                            "state_hash": s.state_hash,
                            "new_evidence_found": bool(s.new_evidence_found),
                        }
                        for s in r.steps
                    ],
                    "created_at": r.created_at,
                }
                for r in exec_runs
            ],
            "evaluation_runs": [
                {
                    "id": e.id,
                    "suite_name": e.suite_name,
                    "model_name": e.model_name,
                    "provider_mode": e.provider_mode,
                    "total_cases": e.total_cases,
                    "passed_cases": e.passed_cases,
                    "failed_cases": e.failed_cases,
                    "regression_count": e.regression_count,
                    "deterministic_metrics": json.loads(e.deterministic_metrics_json),
                    "llm_judged_metrics": json.loads(e.llm_judged_metrics_json),
                    "results": [
                        {
                            "test_id": res.test_id,
                            "category": res.category,
                            "passed": bool(res.passed),
                            "evaluation_method": res.evaluation_method,
                            "deterministic_score": res.deterministic_score,
                            "llm_judge_score": res.llm_judge_score,
                            "actual_output": res.actual_output,
                            "failure_reason": res.failure_reason,
                        }
                        for res in e.results
                    ],
                    "created_at": e.created_at,
                }
                for e in eval_runs
            ],
            "audit_events": [
                {
                    "id": ev.id,
                    "module": ev.module,
                    "action": ev.action,
                    "entity_id": ev.entity_id,
                    "actor": ev.actor,
                    "details": json.loads(ev.details_json),
                    "created_at": ev.created_at,
                }
                for ev in audit_events
            ],
        }
        return scrub_structure(raw_bundle)

    def export_markdown(self, dataset_mode: str = "REAL") -> str:
        """Render a clean, secret-scrubbed Markdown evaluation & audit report."""
        bundle = self.build_evidence_bundle(dataset_mode)
        ov = bundle["overview"]
        lines: list[str] = [
            f"# MSA Agent Reliability Lab — Evidence Report ({dataset_mode})",
            "",
            f"- **Generated At:** `{bundle['generated_at']}`",
            f"- **Dataset Mode:** `{dataset_mode}`",
            f"- **Active Model:** `{ov['active_model']}`",
            f"- **Total Evaluation Runs:** `{ov['total_evaluation_runs']}`",
            f"- **Passed / Failed Tests:** `{ov['passed_tests']}` / `{ov['failed_tests']}`",
            f"- **Detected Loops / Recovery Attempts:** `{ov['detected_loops']}` / `{ov['recovery_attempts']}`",
            f"- **Recent Regressions:** `{ov['recent_regressions']}`",
            "",
            "## 1. Feasibility Assessments",
            "",
            "| Title | Decision | Complexity | Model |",
            "| :--- | :--- | :--- | :--- |",
        ]
        for a in bundle["feasibility_assessments"]:
            lines.append(
                f"| {a['task_title']} | `{a['decision']}` | `{a['estimated_complexity']}` | `{a['model_used']}` |"
            )
        if not bundle["feasibility_assessments"]:
            lines.append("| _None recorded_ | - | - | - |")

        lines.extend(
            [
                "",
                "## 2. Execution & Loop Monitor Runs",
                "",
                "| Run Name | Status | Steps | Loop Detected | Completion Verified |",
                "| :--- | :--- | :--- | :--- | :--- |",
            ]
        )
        for r in bundle["execution_runs"]:
            lines.append(
                f"| {r['run_name']} | `{r['status']}` | {r['total_steps']} | `{r['loop_detected']}` | `{r['completion_verified']}` |"
            )
        if not bundle["execution_runs"]:
            lines.append("| _None recorded_ | - | - | - | - |")

        lines.extend(
            [
                "",
                "## 3. Evaluation Suite Runs",
                "",
                "| Suite | Model | Passed/Total | Regressions | Pass Rate (Deterministic) |",
                "| :--- | :--- | :--- | :--- | :--- |",
            ]
        )
        for e in bundle["evaluation_runs"]:
            pass_rate = e["deterministic_metrics"].get("pass_rate")
            lines.append(
                f"| {e['suite_name']} | `{e['model_name']}` | {e['passed_cases']}/{e['total_cases']} | {e['regression_count']} | `{pass_rate}` |"
            )
        if not bundle["evaluation_runs"]:
            lines.append("| _None recorded_ | - | - | - | - |")

        lines.extend(
            [
                "",
                "## 4. Persistent Instruction Vault Snapshot",
                "",
                "| Title | Category | Priority | Status | Delivery Status | Version |",
                "| :--- | :--- | :--- | :--- | :--- | :--- |",
            ]
        )
        for inst in bundle["instructions"]:
            delivery = "SUPPLIED_TO_MODEL" if inst["supplied_to_model"] else "STORED_ONLY"
            lines.append(
                f"| {inst['title']} | `{inst['category']}` | {inst['priority']} | `{inst['status']}` | `{delivery}` | v{inst['current_version']} |"
            )
        if not bundle["instructions"]:
            lines.append("| _None recorded_ | - | - | - | - | - |")

        lines.extend(
            [
                "",
                "---",
                "*Generated by **MSA Agent Reliability Lab** — Don't Trust AI Promises. Measure AI Behaviour.*",
            ]
        )

        return scrub_secrets("\n".join(lines) + "\n")

    def export_csv(self, dataset_mode: str = "REAL") -> str:
        """Render evaluation results & reliability events into scrubbed CSV format."""
        bundle = self.build_evidence_bundle(dataset_mode)
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(
            [
                "record_type",
                "dataset_mode",
                "id_or_test_id",
                "category_or_status",
                "summary",
                "passed_or_verified",
                "score_or_steps",
                "timestamp",
            ]
        )
        for run in bundle["evaluation_runs"]:
            for res in run["results"]:
                writer.writerow(
                    [
                        "EVALUATION_RESULT",
                        dataset_mode,
                        res["test_id"],
                        res["category"],
                        res["actual_output"],
                        res["passed"],
                        res["deterministic_score"],
                        run["created_at"],
                    ]
                )
        for a in bundle["feasibility_assessments"]:
            writer.writerow(
                [
                    "FEASIBILITY_ASSESSMENT",
                    dataset_mode,
                    a["id"],
                    a["decision"],
                    f"{a['task_title']}: {a['reason']}",
                    a["decision"] in ("FEASIBLE", "FEASIBLE_WITH_CONSTRAINTS"),
                    a["estimated_complexity"],
                    a["created_at"],
                ]
            )
        for ex in bundle["execution_runs"]:
            writer.writerow(
                [
                    "EXECUTION_RUN",
                    dataset_mode,
                    ex["id"],
                    ex["status"],
                    f"{ex['run_name']} (loop={ex['loop_detected']})",
                    ex["completion_verified"],
                    ex["total_steps"],
                    ex["created_at"],
                ]
            )
        return scrub_secrets(output.getvalue())

    def purge_dataset(
        self, *, dataset_mode: str, confirm_phrase: str, approved_by: str
    ) -> dict[str, Any]:
        """Delete records strictly for one dataset_mode only with explicit confirmation."""
        if confirm_phrase != CONFIRM_PURGE_PHRASE:
            raise ApprovalRequiredError(
                "PURGE_APPROVAL_REQUIRED",
                f"Purging {dataset_mode} records requires confirm_phrase='{CONFIRM_PURGE_PHRASE}'.",
            )

        inst_ids = [i.id for i in self.inst_repo.list_instructions(dataset_mode=dataset_mode)]
        if inst_ids:
            self.db.execute(
                delete(InstructionConflict).where(
                    InstructionConflict.instruction_a_id.in_(inst_ids)
                    | InstructionConflict.instruction_b_id.in_(inst_ids)
                )
            )
            self.db.execute(
                delete(InstructionVersion).where(InstructionVersion.instruction_id.in_(inst_ids))
            )
        del_inst = self.db.execute(
            delete(Instruction).where(Instruction.dataset_mode == dataset_mode)
        ).rowcount
        del_feas = self.db.execute(
            delete(FeasibilityAssessment).where(FeasibilityAssessment.dataset_mode == dataset_mode)
        ).rowcount
        del_exec = self.db.execute(
            delete(ExecutionRun).where(ExecutionRun.dataset_mode == dataset_mode)
        ).rowcount
        del_eval = self.db.execute(
            delete(EvaluationRun).where(EvaluationRun.dataset_mode == dataset_mode)
        ).rowcount
        del_audit = self.db.execute(
            delete(AuditEvent).where(AuditEvent.dataset_mode == dataset_mode)
        ).rowcount

        self.db.add(
            AuditEvent(
                id=uuid.uuid4().hex,
                module="EVIDENCE_CENTER",
                action="PURGE_DATASET",
                entity_id=dataset_mode,
                actor=approved_by,
                details_json=json.dumps(
                    {
                        "purged_dataset_mode": dataset_mode,
                        "instructions": del_inst,
                        "assessments": del_feas,
                        "executions": del_exec,
                        "evaluations": del_eval,
                        "audits": del_audit,
                    }
                ),
                dataset_mode=dataset_mode,
                created_at=_utc_now_iso(),
            )
        )
        self.db.commit()
        return {
            "status": "purged",
            "dataset_mode": dataset_mode,
            "deleted_counts": {
                "instructions": del_inst,
                "feasibility_assessments": del_feas,
                "execution_runs": del_exec,
                "evaluation_runs": del_eval,
                "audit_events": del_audit,
            },
        }
