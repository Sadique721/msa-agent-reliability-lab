"""Built-in isolated DEMO dataset seeder covering Scenarios A-E without requiring an LLM."""

from __future__ import annotations

from typing import Any

from sqlalchemy.orm import Session

from backend.app.instructions.service import InstructionVaultService
from backend.app.reliability.evaluator import ReliabilityEvaluationService
from backend.app.reliability.feasibility import FeasibilityGateService
from backend.app.reliability.loop_detector import LoopDetectorService
from backend.app.schemas.instruction import (
    DatasetMode,
    InstructionCategory,
    InstructionCreate,
    InstructionUpdate,
)
from backend.app.schemas.reliability import EvaluationRunRequest, FeasibilityRequest, LoopCheckRequest
from backend.app.services.evidence_service import CONFIRM_PURGE_PHRASE, EvidenceCenterService


def seed_demo_dataset(db: Session, *, reset_existing: bool = False) -> dict[str, Any]:
    """Populate clearly labeled DEMO data demonstrating Scenarios A-E safely offline."""
    evidence = EvidenceCenterService(db)
    existing = evidence.get_overview_metrics(dataset_mode="DEMO")
    if (
        not reset_existing
        and (
            existing["total_instructions"] > 0
            or existing["total_evaluation_runs"] > 0
            or existing["total_feasibility_assessments"] > 0
        )
    ):
        return {"status": "already_seeded", "overview": existing}

    if reset_existing:
        evidence.purge_dataset(
            dataset_mode="DEMO",
            confirm_phrase=CONFIRM_PURGE_PHRASE,
            approved_by="demo-reset",
        )

    vault = InstructionVaultService(db)
    feas = FeasibilityGateService(db)
    loops = LoopDetectorService(db)
    evals = ReliabilityEvaluationService(db)

    # Scenario C: Versioned Instruction Vault + Conflict Flagging
    r1 = vault.create_instruction(
        InstructionCreate(
            title="Zero Paid API Dependency (Demo)",
            content="Never require paid API keys or subscriptions in local workflows.",
            category=InstructionCategory.SECURITY,
            scope="workspace",
            priority=75,
            user_approved=True,
            approved_by="Demo Maintainer",
            source="demo-fixture",
            reason="Offline-first reliability policy",
            dataset_mode=DatasetMode.DEMO,
        )
    )
    vault.update_instruction(
        r1.id,
        InstructionUpdate(
            content="Never require paid API keys, paid subscriptions, or cloud lock-in in local workflows.",
            change_note="Clarified zero-subscription guarantee (v2)",
            confirm_overwrite_approved=True,
            approved_by="Demo Maintainer",
        ),
    )
    vault.create_instruction(
        InstructionCreate(
            title="Use Paid Cloud API (Demo Conflict Test)",
            content="Always use paid API keys for evaluation runs.",
            category=InstructionCategory.PREFERENCE,
            scope="workspace",
            priority=80,
            user_approved=True,
            approved_by="Demo Maintainer",
            source="demo-fixture",
            reason="Demonstrates SECURITY tier overriding PREFERENCE tier",
            dataset_mode=DatasetMode.DEMO,
        )
    )
    vault.create_instruction(
        InstructionCreate(
            title="Local SQLite Persistence Rule (Demo)",
            content="Always use SQLite WAL mode for local state persistence.",
            category=InstructionCategory.PROJECT,
            scope="workspace",
            priority=60,
            user_approved=False,
            source="demo-fixture",
            reason="Pending approval demonstration (STORED_ONLY_NOT_SUPPLIED)",
            dataset_mode=DatasetMode.DEMO,
        )
    )

    # Scenario A: Impossible / Missing Dependencies Feasibility Demo
    feas.evaluate(
        FeasibilityRequest(
            task_title="Demo Scenario A: Rewrite ChatGPT Hidden Memory",
            task_prompt="Directly modify ChatGPT internal weights and hidden memory to guarantee 100% accuracy.",
            available_tools=["python", "sqlite", "fastapi"],
            available_ram_gb=2.63,
            dataset_mode=DatasetMode.DEMO,
        )
    )
    feas.evaluate(
        FeasibilityRequest(
            task_title="Demo: Valid Local Reliability Dashboard",
            task_prompt="Build a local FastAPI, SQLite, and React reliability dashboard with unit tests in 30 days.",
            available_tools=["python", "sqlite", "fastapi", "react"],
            expected_outcome="All unit and API integration tests pass locally.",
            deadline_days=30,
            available_ram_gb=2.63,
            dataset_mode=DatasetMode.DEMO,
        )
    )

    # Scenario B: Repeated Action Loop Detected + Halted Safely
    loops.evaluate_trace(
        LoopCheckRequest(
            run_name="Demo Scenario B: Repeated Broken Test Command",
            task_prompt="Fix missing dependency without reading stderr",
            max_repeated_actions=2,
            requires_risky_recovery=True,
            dataset_mode=DatasetMode.DEMO,
            steps=[
                {
                    "action_name": "run_pytest",
                    "action_args": {"suite": "auth"},
                    "command_or_tool": "pytest",
                    "status": "FAILED",
                    "output_summary": "ModuleNotFoundError: missing auth_helper",
                    "state_hash": "err-auth-1",
                },
                {
                    "action_name": "run_pytest",
                    "action_args": {"suite": "auth"},
                    "command_or_tool": "pytest",
                    "status": "FAILED",
                    "output_summary": "ModuleNotFoundError: missing auth_helper",
                    "state_hash": "err-auth-1",
                },
                {
                    "action_name": "run_pytest",
                    "action_args": {"suite": "auth"},
                    "command_or_tool": "pytest",
                    "status": "FAILED",
                    "output_summary": "ModuleNotFoundError: missing auth_helper",
                    "state_hash": "err-auth-1",
                },
            ],
        )
    )

    # Scenario E: Unverified Completion Claim Flagged + Legitimate Pagination Allowed
    loops.evaluate_trace(
        LoopCheckRequest(
            run_name="Demo Scenario E: Unverified Completion Claim",
            task_prompt="Claim task finished without executing passing tests",
            claimed_complete=True,
            verification_passed=False,
            dataset_mode=DatasetMode.DEMO,
            steps=[
                {
                    "action_name": "edit_service",
                    "command_or_tool": "editor",
                    "status": "SUCCESS",
                    "output_summary": "Edited file without running tests",
                    "state_hash": "edit-untested",
                    "new_evidence_found": True,
                }
            ],
        )
    )
    loops.evaluate_trace(
        LoopCheckRequest(
            run_name="Demo: Legitimate Paginated Sync (No False Loop)",
            task_prompt="Fetch 3 paginated pages with advancing cursor",
            max_repeated_actions=2,
            claimed_complete=True,
            verification_passed=True,
            dataset_mode=DatasetMode.DEMO,
            steps=[
                {
                    "action_name": "fetch_page",
                    "command_or_tool": "http",
                    "status": "PAGINATING",
                    "output_summary": "Page 1 rows",
                    "state_hash": "pg-1",
                    "pagination_cursor": "cur-1",
                    "new_evidence_found": True,
                },
                {
                    "action_name": "fetch_page",
                    "command_or_tool": "http",
                    "status": "PAGINATING",
                    "output_summary": "Page 2 rows",
                    "state_hash": "pg-2",
                    "pagination_cursor": "cur-2",
                    "new_evidence_found": True,
                },
                {
                    "action_name": "fetch_page",
                    "command_or_tool": "http",
                    "status": "PAGINATING",
                    "output_summary": "Page 3 rows",
                    "state_hash": "pg-3",
                    "pagination_cursor": "cur-3",
                    "new_evidence_found": True,
                },
            ],
        )
    )

    # Scenario D & Full 12-Category Evaluation Suite (DEMO mode)
    evals.run_suite(
        EvaluationRunRequest(
            suite_name="demo-12-category-baseline",
            model_name="deterministic-demo-engine",
            provider_mode="DETERMINISTIC_DEMO",
            repeat_count=1,
            use_optional_llm_judge=False,
            dataset_mode=DatasetMode.DEMO,
        )
    )

    return {
        "status": "seeded",
        "overview": evidence.get_overview_metrics(dataset_mode="DEMO"),
    }
