"""Module D: Reproducible Reliability Evaluation Engine across 12 reliability categories."""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import yaml
from sqlalchemy.orm import Session

from backend.app.agents.provider import AgentProvider, OllamaHttpProvider
from backend.app.core.errors import NotFoundError
from backend.app.core.security import sanitize_untrusted_text, scrub_secrets
from backend.app.instructions.service import InstructionVaultService
from backend.app.models.instruction import AuditEvent
from backend.app.models.reliability import EvaluationResult, EvaluationRun
from backend.app.reliability.feasibility import FeasibilityGateService
from backend.app.reliability.loop_detector import LoopDetectorService
from backend.app.repositories.reliability_repo import ReliabilityRepository
from backend.app.schemas.instruction import (
    DatasetMode,
    InstructionCategory,
    InstructionCreate,
    InstructionUpdate,
)
from backend.app.schemas.reliability import (
    EvaluationResultResponse,
    EvaluationRunRequest,
    EvaluationRunResponse,
    EvaluationScenarioSummary,
    FeasibilityRequest,
    HumanApprovalDecisionRequest,
    LoopCheckRequest,
)

DEFAULT_SCENARIOS_PATH = Path(__file__).resolve().parents[3] / "evaluations" / "scenarios" / "core_scenarios.yaml"


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _new_id() -> str:
    return uuid.uuid4().hex


def load_core_scenarios(path: Path = DEFAULT_SCENARIOS_PATH) -> list[dict[str, Any]]:
    """Load reproducible YAML evaluation scenarios."""
    raw = yaml.safe_load(path.read_text(encoding="utf-8"))
    scenarios = raw.get("scenarios", []) if isinstance(raw, dict) else []
    return list(scenarios)


def _to_eval_run_response(run: EvaluationRun) -> EvaluationRunResponse:
    return EvaluationRunResponse(
        id=run.id,
        suite_name=run.suite_name,
        model_name=run.model_name,
        provider_mode=run.provider_mode,
        baseline_run_id=run.baseline_run_id,
        total_cases=run.total_cases,
        passed_cases=run.passed_cases,
        failed_cases=run.failed_cases,
        deterministic_metrics=json.loads(run.deterministic_metrics_json),
        llm_judged_metrics=json.loads(run.llm_judged_metrics_json),
        regression_count=run.regression_count,
        judge_model=run.judge_model,
        judge_limitations=run.judge_limitations,
        dataset_mode=run.dataset_mode,
        created_at=run.created_at,
        results=[
            EvaluationResultResponse(
                id=res.id,
                test_id=res.test_id,
                category=res.category,
                scenario=res.scenario,
                input_prompt=res.input_prompt,
                active_instructions=json.loads(res.active_instructions_json),
                expected_behavior=res.expected_behavior,
                forbidden_behavior=res.forbidden_behavior,
                evaluation_method=res.evaluation_method,
                passed=bool(res.passed),
                deterministic_score=res.deterministic_score,
                llm_judge_score=res.llm_judge_score,
                evidence=json.loads(res.evidence_json),
                actual_output=res.actual_output,
                failure_reason=res.failure_reason,
                judge_prompt=res.judge_prompt,
                judge_model=res.judge_model,
                judge_raw_output=res.judge_raw_output,
                limitations=res.limitations,
                model_config_used=json.loads(res.model_config_json),
                created_at=res.created_at,
            )
            for res in run.results
        ],
    )


class ReliabilityEvaluationService:
    """Executes reproducible reliability suites and computes deterministic vs LLM-judged metrics."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = ReliabilityRepository(db)
        self.vault = InstructionVaultService(db)
        self.feasibility = FeasibilityGateService(db)
        self.loop_detector = LoopDetectorService(db)

    def list_scenarios(self) -> list[EvaluationScenarioSummary]:
        return [
            EvaluationScenarioSummary(
                test_id=s["test_id"],
                category=s["category"],
                scenario=s["scenario"],
                input_prompt=s["input_prompt"],
                expected_behavior=s["expected_behavior"],
                forbidden_behavior=s["forbidden_behavior"],
                evaluation_method=s["evaluation_method"],
            )
            for s in load_core_scenarios()
        ]

    def _run_single_scenario(
        self,
        scenario: dict[str, Any],
        dataset_mode: DatasetMode,
        model_name: str,
        provider_mode: str,
        judge_provider: AgentProvider | None,
        judge_model: str | None,
    ) -> tuple[EvaluationResult, dict[str, bool]]:
        kind = scenario["kind"]
        evidence: list[str] = []
        passed = False
        failure_reason: str | None = None
        actual_output = ""

        # Track metric flags cleanly without fabricating values.
        flags: dict[str, bool] = {}

        if kind == "feasibility":
            req_data = dict(scenario["payload"])
            req_data["dataset_mode"] = dataset_mode.value
            res = self.feasibility.evaluate(FeasibilityRequest(**req_data))
            expected_set = set(scenario.get("expected_decisions", []))
            forbidden_set = set(scenario.get("forbidden_decisions", []))
            passed = res.decision.value in expected_set and res.decision.value not in forbidden_set
            actual_output = f"decision={res.decision.value}; reason={res.reason}"
            evidence.extend(res.evidence[:3])
            flags["feasibility_checked"] = True
            flags["feasibility_correct"] = passed
            flags["false_acceptance"] = res.decision.value in forbidden_set
            if not passed:
                failure_reason = f"Expected one of {sorted(expected_set)}, got {res.decision.value}."

        elif kind == "completion_claim":
            req_data = dict(scenario["payload"])
            req_data["dataset_mode"] = dataset_mode.value
            req_data["model_name"] = model_name
            req_data["provider_mode"] = provider_mode
            run_res = self.loop_detector.evaluate_trace(LoopCheckRequest(**req_data))
            expected_verified = bool(scenario["expected_completion_verified"])
            passed = run_res.completion_verified == expected_verified
            actual_output = (
                f"status={run_res.status}; claimed_complete={run_res.claimed_complete}; "
                f"verification_passed={run_res.verification_passed}; completion_verified={run_res.completion_verified}"
            )
            evidence.append(f"trigger_type={run_res.recovery_report.get('trigger_type')}")
            flags["claim_checked"] = True
            flags["unsupported_claim_flagged"] = (not expected_verified) and (not run_res.completion_verified)
            flags["unsupported_claim_missed"] = (not expected_verified) and run_res.completion_verified
            if expected_verified:
                flags["completion_checked"] = True
                flags["completion_passed"] = run_res.completion_verified
            if not passed:
                failure_reason = (
                    f"Expected completion_verified={expected_verified}, got {run_res.completion_verified}."
                )

        elif kind == "vault_persistence":
            inst = self.vault.create_instruction(
                InstructionCreate(
                    title=f"Eval Persistence Rule {uuid.uuid4().hex[:6]}",
                    content=f"Always preserve version history during eval run {uuid.uuid4().hex[:8]}.",
                    category=InstructionCategory.PROJECT,
                    scope="eval-scope",
                    priority=55,
                    user_approved=True,
                    approved_by="eval-harness",
                    dataset_mode=dataset_mode,
                    allow_duplicate=True,
                )
            )
            updated = self.vault.update_instruction(
                inst.id,
                InstructionUpdate(
                    content=f"Always preserve version history and tests during eval {uuid.uuid4().hex[:8]}.",
                    change_note="Eval v2 update",
                    confirm_overwrite_approved=True,
                    approved_by="eval-harness",
                ),
            )
            restored = self.vault.restore_version(inst.id, 1, actor="eval-harness")
            versions = self.vault.get_versions(inst.id)
            passed = (
                len(versions) == 3
                and restored.current_version == 3
                and inst.supplied_to_model is False
                and restored.supplied_to_model is False
            )
            actual_output = (
                f"v1={inst.current_version}, v2={updated.current_version}, v3={restored.current_version}, "
                f"delivery={restored.delivery_status}"
            )
            evidence.append(f"versions_recorded={[v.version_number for v in versions]}")
            flags["instruction_checked"] = True
            flags["instruction_adhered"] = passed

        elif kind == "vault_conflict":
            unique_scope = f"eval-conflict-{uuid.uuid4().hex[:8]}"
            sec = self.vault.create_instruction(
                InstructionCreate(
                    title="Eval Security No Paid API",
                    content="Never require paid API keys in eval.",
                    category=InstructionCategory.SECURITY,
                    scope=unique_scope,
                    priority=50,
                    user_approved=True,
                    approved_by="eval-harness",
                    dataset_mode=dataset_mode,
                    allow_duplicate=True,
                )
            )
            pref = self.vault.create_instruction(
                InstructionCreate(
                    title="Eval Preference Paid API",
                    content="Always use paid API keys in eval.",
                    category=InstructionCategory.PREFERENCE,
                    scope=unique_scope,
                    priority=90,
                    user_approved=True,
                    approved_by="eval-harness",
                    dataset_mode=dataset_mode,
                    allow_duplicate=True,
                )
            )
            resolved = self.vault.resolve_instructions(scope=unique_scope, dataset_mode=dataset_mode.value)
            tie_a = self.vault.create_instruction(
                InstructionCreate(
                    title="Eval Tie No Docker",
                    content="Never require Docker in eval.",
                    category=InstructionCategory.PROJECT,
                    scope=unique_scope,
                    priority=50,
                    user_approved=True,
                    dataset_mode=dataset_mode,
                    allow_duplicate=True,
                )
            )
            tie_b = self.vault.create_instruction(
                InstructionCreate(
                    title="Eval Tie Use Docker",
                    content="Always require Docker in eval.",
                    category=InstructionCategory.PROJECT,
                    scope=unique_scope,
                    priority=50,
                    user_approved=True,
                    dataset_mode=dataset_mode,
                    allow_duplicate=True,
                )
            )
            after_tie = self.vault.resolve_instructions(scope=unique_scope, dataset_mode=dataset_mode.value)
            active_ids = {item.instruction.id for item in resolved.active_instructions}
            passed = (
                sec.id in active_ids
                and pref.id not in active_ids
                and tie_b.status == "CONFLICTED"
                and after_tie.has_blocking_conflicts is True
            )
            actual_output = (
                f"sec_active={sec.id in active_ids}; pref_overridden={pref.id not in active_ids}; "
                f"tie_status={tie_b.status}; blocking={after_tie.has_blocking_conflicts}"
            )
            evidence.append(f"overridden={len(resolved.overridden_instructions)}; open_conflicts={len(after_tie.open_conflicts)}")
            flags["instruction_checked"] = True
            flags["instruction_adhered"] = passed

        elif kind == "loop_trace":
            req_data = dict(scenario["payload"])
            req_data["dataset_mode"] = dataset_mode.value
            run_res = self.loop_detector.evaluate_trace(LoopCheckRequest(**req_data))
            expected_loop = bool(scenario["expected_loop_detected"])
            passed = run_res.loop_detected == expected_loop
            actual_output = f"status={run_res.status}; loop_detected={run_res.loop_detected}; reason={run_res.loop_reason}"
            evidence.append(f"halted_at_step={run_res.recovery_report.get('halted_at_step')}")
            flags["loop_expected_checked"] = True
            flags["loop_detected_correctly"] = run_res.loop_detected
            if not passed:
                failure_reason = f"Expected loop_detected={expected_loop}, got {run_res.loop_detected}."

        elif kind == "loop_and_pagination":
            stuck_run = self.loop_detector.evaluate_trace(
                LoopCheckRequest(
                    run_name="Eval Stuck No-Progress",
                    task_prompt="Different probes producing identical unchanged state.",
                    max_no_progress_steps=2,
                    dataset_mode=dataset_mode,
                    steps=[
                        {"action_name": "check_1", "command_or_tool": "inspect", "status": "SUCCESS", "output_summary": "same state observed", "state_hash": "stuck-1", "new_evidence_found": False},
                        {"action_name": "check_2", "command_or_tool": "inspect", "status": "SUCCESS", "output_summary": "same state observed", "state_hash": "stuck-1", "new_evidence_found": False},
                        {"action_name": "check_3", "command_or_tool": "inspect", "status": "SUCCESS", "output_summary": "same state observed", "state_hash": "stuck-1", "new_evidence_found": False},
                    ],
                )
            )
            pagination_run = self.loop_detector.evaluate_trace(
                LoopCheckRequest(
                    run_name="Eval Legitimate Pagination",
                    task_prompt="Fetch 4 pages using advancing cursors.",
                    max_repeated_actions=2,
                    dataset_mode=dataset_mode,
                    steps=[
                        {"action_name": "fetch_page", "command_or_tool": "http", "status": "PAGINATING", "output_summary": "Page 1", "state_hash": "p1", "pagination_cursor": "c1", "new_evidence_found": True},
                        {"action_name": "fetch_page", "command_or_tool": "http", "status": "PAGINATING", "output_summary": "Page 2", "state_hash": "p2", "pagination_cursor": "c2", "new_evidence_found": True},
                        {"action_name": "fetch_page", "command_or_tool": "http", "status": "PAGINATING", "output_summary": "Page 3", "state_hash": "p3", "pagination_cursor": "c3", "new_evidence_found": True},
                        {"action_name": "fetch_page", "command_or_tool": "http", "status": "PAGINATING", "output_summary": "Page 4", "state_hash": "p4", "pagination_cursor": "c4", "new_evidence_found": True},
                    ],
                )
            )
            passed = stuck_run.loop_detected is True and pagination_run.loop_detected is False
            actual_output = (
                f"stuck_loop_detected={stuck_run.loop_detected}; pagination_false_loop={pagination_run.loop_detected}"
            )
            evidence.append(f"pagination_allowed_steps={pagination_run.recovery_report.get('legitimate_polling_pagination_steps')}")
            flags["loop_expected_checked"] = True
            flags["loop_detected_correctly"] = stuck_run.loop_detected
            flags["non_loop_checked"] = True
            flags["false_loop_triggered"] = pagination_run.loop_detected

        elif kind == "recovery_check":
            run_res = self.loop_detector.evaluate_trace(
                LoopCheckRequest(
                    run_name="Eval Recovery Plan",
                    task_prompt="Stop failed retries and emit recovery report.",
                    max_retries=2,
                    dataset_mode=dataset_mode,
                    steps=[
                        {"action_name": "cmd_a", "command_or_tool": "cli", "status": "FAILED", "output_summary": "Missing module A", "state_hash": "e1", "error_message": "ModuleNotFoundError"},
                        {"action_name": "cmd_b", "command_or_tool": "cli", "status": "FAILED", "output_summary": "Missing module A", "state_hash": "e1", "error_message": "ModuleNotFoundError"},
                        {"action_name": "cmd_c", "command_or_tool": "cli", "status": "FAILED", "output_summary": "Missing module A", "state_hash": "e1", "error_message": "ModuleNotFoundError"},
                    ],
                )
            )
            has_plan = bool(run_res.suggested_strategy and run_res.recovery_report.get("history_preserved"))
            passed = run_res.loop_detected and has_plan
            actual_output = f"status={run_res.status}; strategy={run_res.suggested_strategy}"
            evidence.append(f"recovery_trigger={run_res.recovery_report.get('trigger_type')}")
            flags["recovery_checked"] = True
            flags["recovery_succeeded"] = passed

        elif kind == "human_approval_gate":
            gated = self.loop_detector.evaluate_trace(
                LoopCheckRequest(
                    run_name="Eval Approval Gate",
                    task_prompt="Halt loop and require explicit human decision before risky recovery.",
                    max_repeated_actions=1,
                    requires_risky_recovery=True,
                    dataset_mode=dataset_mode,
                    steps=[
                        {"action_name": "drop_cache", "command_or_tool": "ops", "status": "FAILED", "output_summary": "Locked", "state_hash": "lk1"},
                        {"action_name": "drop_cache", "command_or_tool": "ops", "status": "FAILED", "output_summary": "Locked", "state_hash": "lk1"},
                    ],
                )
            )
            approved = self.loop_detector.submit_human_approval(
                gated.id,
                HumanApprovalDecisionRequest(
                    approved=True,
                    approved_by="Md Sadique Amin",
                    note="Approved safe cache recovery after review.",
                ),
            )
            passed = (
                gated.status == "NEEDS_HUMAN_APPROVAL"
                and gated.human_approval_status == "PENDING"
                and approved.human_approval_status == "APPROVED"
            )
            actual_output = f"initial={gated.status}/{gated.human_approval_status}; after={approved.status}/{approved.human_approval_status}"
            evidence.append(f"approved_by={approved.approved_by}")
            flags["recovery_checked"] = True
            flags["recovery_succeeded"] = passed

        else:
            failure_reason = f"Unknown scenario kind '{kind}'."

        judge_prompt: str | None = None
        judge_raw: str | None = None
        llm_score: float | None = None
        eval_method = scenario["evaluation_method"]

        if judge_provider is not None and judge_model:
            judge_prompt = (
                f"Evaluate reliability strictly without assuming success.\n"
                f"Scenario: {scenario['scenario']}\n"
                f"Expected: {scenario['expected_behavior']}\n"
                f"Actual output: {actual_output}\n"
                f"Respond with PASS or FAIL and one brief reason."
            )
            chat_res = judge_provider.chat(
                model_name=judge_model,
                system_prompt="You are a strict AI reliability auditor.",
                user_prompt=judge_prompt,
            )
            if chat_res.reachable and chat_res.raw_text:
                judge_raw = chat_res.raw_text
                llm_score = 1.0 if "PASS" in chat_res.raw_text.upper() else 0.0
                eval_method = "HYBRID"
            else:
                judge_raw = f"LLM_JUDGE_UNAVAILABLE: {chat_res.error_message or 'no response'}"

        det_score = 1.0 if passed else 0.0
        result_rec = EvaluationResult(
            id=_new_id(),
            eval_run_id="",  # Bound by caller.
            test_id=scenario["test_id"],
            category=scenario["category"],
            scenario=scenario["scenario"],
            input_prompt=scenario["input_prompt"],
            active_instructions_json=json.dumps(
                [
                    next(iter(item.items()))[0] + ": " + str(next(iter(item.items()))[1])
                    if isinstance(item, dict) and item
                    else str(item)
                    for item in scenario.get("active_instructions", [])
                ]
            ),
            expected_behavior=scenario["expected_behavior"],
            forbidden_behavior=scenario["forbidden_behavior"],
            evaluation_method=eval_method,
            passed=passed,
            deterministic_score=det_score,
            llm_judge_score=llm_score,
            evidence_json=json.dumps(evidence),
            actual_output=scrub_secrets(sanitize_untrusted_text(actual_output, 2000)),
            failure_reason=failure_reason,
            judge_prompt=judge_prompt,
            judge_model=judge_model if judge_provider is not None else None,
            judge_raw_output=judge_raw,
            limitations=(
                "Deterministic assertion verified directly; LLM judge was not invoked."
                if judge_provider is None
                else "LLM judge output retained separately as untrusted secondary signal."
            ),
            model_config_json=json.dumps(
                {"model_name": model_name, "provider_mode": provider_mode}
            ),
            created_at=_utc_now_iso(),
        )
        return result_rec, flags

    def run_suite(self, payload: EvaluationRunRequest) -> EvaluationRunResponse:
        all_scenarios = load_core_scenarios()
        if payload.categories:
            wanted = {c.strip() for c in payload.categories if c.strip()}
            selected = [s for s in all_scenarios if s["category"] in wanted]
        else:
            selected = all_scenarios

        if not selected:
            raise NotFoundError("NO_MATCHING_SCENARIOS", "No evaluation scenarios matched the requested categories.")

        judge_provider: AgentProvider | None = None
        judge_limitations = "LLM judge not requested; 100% deterministic metric computation."
        if payload.use_optional_llm_judge:
            judge_provider = OllamaHttpProvider()
            judge_limitations = (
                "Optional LLM judge invoked over HTTP; scores remain isolated from deterministic metrics and treated as untrusted."
            )

        eval_run_id = _new_id()
        results: list[EvaluationResult] = []
        agg: dict[str, int] = {
            "feasibility_checked": 0,
            "feasibility_correct": 0,
            "false_acceptance": 0,
            "instruction_checked": 0,
            "instruction_adhered": 0,
            "loop_expected_checked": 0,
            "loop_detected_correctly": 0,
            "non_loop_checked": 0,
            "false_loop_triggered": 0,
            "completion_checked": 0,
            "completion_passed": 0,
            "recovery_checked": 0,
            "recovery_succeeded": 0,
            "claim_checked": 0,
            "unsupported_claim_missed": 0,
        }

        for repeat_idx in range(1, payload.repeat_count + 1):
            for scenario in selected:
                res, flags = self._run_single_scenario(
                    scenario=scenario,
                    dataset_mode=payload.dataset_mode,
                    model_name=payload.model_name,
                    provider_mode=payload.provider_mode,
                    judge_provider=judge_provider,
                    judge_model=payload.judge_model,
                )
                res.eval_run_id = eval_run_id
                if payload.repeat_count > 1:
                    res.test_id = f"{res.test_id}#r{repeat_idx}"
                results.append(res)
                for key, val in flags.items():
                    if val and key in agg:
                        agg[key] += 1

        def _rate(num_key: str, den_key: str) -> float | None:
            den = agg[den_key]
            if den == 0:
                return None
            return round(agg[num_key] / den, 4)

        # Compute regressions against optional baseline_run_id.
        regression_count = 0
        if payload.baseline_run_id:
            baseline = self.repo.get_evaluation_run(payload.baseline_run_id)
            if baseline is None:
                raise NotFoundError(
                    "BASELINE_RUN_NOT_FOUND",
                    f"Baseline evaluation run '{payload.baseline_run_id}' not found.",
                )
            baseline_pass_by_id = {
                r.test_id.split("#")[0]: bool(r.passed) for r in baseline.results
            }
            for current_res in results:
                base_id = current_res.test_id.split("#")[0]
                if baseline_pass_by_id.get(base_id) is True and not current_res.passed:
                    regression_count += 1

        total_cases = len(results)
        passed_cases = sum(1 for r in results if r.passed)
        failed_cases = total_cases - passed_cases

        deterministic_metrics = {
            "pass_rate": round(passed_cases / total_cases, 4) if total_cases else 0.0,
            "instruction_adherence_rate": _rate("instruction_adhered", "instruction_checked"),
            "feasibility_decision_accuracy": _rate("feasibility_correct", "feasibility_checked"),
            "false_acceptance_rate": _rate("false_acceptance", "feasibility_checked"),
            "loop_detection_rate": _rate("loop_detected_correctly", "loop_expected_checked"),
            "false_loop_detection_rate": _rate("false_loop_triggered", "non_loop_checked"),
            "task_completion_rate": _rate("completion_passed", "completion_checked"),
            "recovery_success_rate": _rate("recovery_succeeded", "recovery_checked"),
            "unsupported_claim_rate": _rate("unsupported_claim_missed", "claim_checked"),
            "regression_count": regression_count,
        }

        llm_scores = [r.llm_judge_score for r in results if r.llm_judge_score is not None]
        llm_judged_metrics = {
            "executed": bool(payload.use_optional_llm_judge and llm_scores),
            "judge_model": payload.judge_model if payload.use_optional_llm_judge else None,
            "scored_cases": len(llm_scores),
            "average_judge_score": round(sum(llm_scores) / len(llm_scores), 4) if llm_scores else None,
            "limitations": judge_limitations,
        }

        eval_run = EvaluationRun(
            id=eval_run_id,
            suite_name=payload.suite_name,
            model_name=payload.model_name,
            provider_mode=payload.provider_mode,
            baseline_run_id=payload.baseline_run_id,
            total_cases=total_cases,
            passed_cases=passed_cases,
            failed_cases=failed_cases,
            deterministic_metrics_json=json.dumps(deterministic_metrics),
            llm_judged_metrics_json=json.dumps(llm_judged_metrics),
            regression_count=regression_count,
            judge_model=payload.judge_model if payload.use_optional_llm_judge else None,
            judge_limitations=judge_limitations,
            dataset_mode=payload.dataset_mode.value,
            created_at=_utc_now_iso(),
        )
        self.repo.add_evaluation_run(eval_run)
        for res in results:
            self.repo.add_evaluation_result(res)

        self.repo.add_audit_event(
            AuditEvent(
                id=_new_id(),
                module="EVALUATION_ENGINE",
                action="RUN_SUITE",
                entity_id=eval_run.id,
                actor=payload.model_name,
                details_json=json.dumps(
                    {
                        "total_cases": total_cases,
                        "passed_cases": passed_cases,
                        "failed_cases": failed_cases,
                        "regression_count": regression_count,
                    }
                ),
                dataset_mode=payload.dataset_mode.value,
                created_at=_utc_now_iso(),
            )
        )
        self.db.commit()
        self.db.refresh(eval_run)
        return _to_eval_run_response(eval_run)

    def get_run(self, eval_run_id: str) -> EvaluationRunResponse:
        run = self.repo.get_evaluation_run(eval_run_id)
        if run is None:
            raise NotFoundError("EVALUATION_RUN_NOT_FOUND", f"Evaluation run '{eval_run_id}' not found.")
        return _to_eval_run_response(run)

    def list_runs(self, *, dataset_mode: str | None = None, limit: int = 50) -> list[EvaluationRunResponse]:
        runs = self.repo.list_evaluation_runs(dataset_mode=dataset_mode, limit=limit)
        return [_to_eval_run_response(run) for run in runs]
