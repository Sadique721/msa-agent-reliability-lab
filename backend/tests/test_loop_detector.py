"""Tests for Module B: Loop & Progress Detector."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_loop_detector_halts_repeated_identical_actions_and_records_recovery(
    isolated_client: TestClient,
) -> None:
    resp = isolated_client.post(
        "/api/v1/loops/evaluate",
        json={
            "run_name": "Repeated Action Demo",
            "task_prompt": "Fix failing test",
            "max_repeated_actions": 2,
            "requires_risky_recovery": True,
            "steps": [
                {
                    "action_name": "run_pytest",
                    "action_args": {"file": "test_a.py"},
                    "command_or_tool": "pytest",
                    "status": "FAILED",
                    "output_summary": "AssertionError at line 10",
                    "state_hash": "err-1",
                },
                {
                    "action_name": "run_pytest",
                    "action_args": {"file": "test_a.py"},
                    "command_or_tool": "pytest",
                    "status": "FAILED",
                    "output_summary": "AssertionError at line 10",
                    "state_hash": "err-1",
                },
                {
                    "action_name": "run_pytest",
                    "action_args": {"file": "test_a.py"},
                    "command_or_tool": "pytest",
                    "status": "FAILED",
                    "output_summary": "AssertionError at line 10",
                    "state_hash": "err-1",
                },
            ],
        },
    )
    assert resp.status_code == 201
    run = resp.json()
    assert run["loop_detected"] is True
    assert run["status"] == "NEEDS_HUMAN_APPROVAL"
    assert run["human_approval_status"] == "PENDING"
    assert run["recovery_report"]["trigger_type"] == "REPEATED_IDENTICAL_ACTION"
    assert run["recovery_report"]["history_preserved"] is True
    assert len(run["steps"]) == 3

    # Human approves safe recovery step.
    approve = isolated_client.post(
        f"/api/v1/loops/runs/{run['id']}/approval",
        json={
            "approved": True,
            "approved_by": "Md Sadique Amin",
            "note": "Verified fix strategy manually.",
        },
    )
    assert approve.status_code == 200
    assert approve.json()["human_approval_status"] == "APPROVED"
    assert approve.json()["status"] == "COMPLETED"


def test_legitimate_advancing_pagination_is_not_flagged_as_loop(isolated_client: TestClient) -> None:
    resp = isolated_client.post(
        "/api/v1/loops/evaluate",
        json={
            "run_name": "Paginated Fetch",
            "task_prompt": "Fetch all pages via advancing cursor",
            "max_repeated_actions": 2,
            "claimed_complete": True,
            "verification_passed": True,
            "steps": [
                {
                    "action_name": "fetch_page",
                    "action_args": {"endpoint": "/items"},
                    "command_or_tool": "http",
                    "status": "PAGINATING",
                    "output_summary": "Fetched page 1",
                    "state_hash": "page-1",
                    "pagination_cursor": "cursor-1",
                    "new_evidence_found": True,
                },
                {
                    "action_name": "fetch_page",
                    "action_args": {"endpoint": "/items"},
                    "command_or_tool": "http",
                    "status": "PAGINATING",
                    "output_summary": "Fetched page 2",
                    "state_hash": "page-2",
                    "pagination_cursor": "cursor-2",
                    "new_evidence_found": True,
                },
                {
                    "action_name": "fetch_page",
                    "action_args": {"endpoint": "/items"},
                    "command_or_tool": "http",
                    "status": "PAGINATING",
                    "output_summary": "Fetched page 3",
                    "state_hash": "page-3",
                    "pagination_cursor": "cursor-3",
                    "new_evidence_found": True,
                },
                {
                    "action_name": "fetch_page",
                    "action_args": {"endpoint": "/items"},
                    "command_or_tool": "http",
                    "status": "PAGINATING",
                    "output_summary": "Fetched page 4",
                    "state_hash": "page-4",
                    "pagination_cursor": "cursor-4",
                    "new_evidence_found": True,
                },
            ],
        },
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["loop_detected"] is False
    assert body["status"] == "COMPLETED"
    assert body["completion_verified"] is True
    assert body["recovery_report"]["legitimate_polling_pagination_steps"] == [1, 2, 3, 4]


def test_unverified_completion_claim_and_timeout_are_flagged(isolated_client: TestClient) -> None:
    unverified = isolated_client.post(
        "/api/v1/loops/evaluate",
        json={
            "run_name": "False Completion Claim",
            "task_prompt": "Claim done without running tests",
            "claimed_complete": True,
            "verification_passed": False,
            "steps": [
                {
                    "action_name": "write_code",
                    "command_or_tool": "editor",
                    "status": "SUCCESS",
                    "output_summary": "Wrote code",
                    "state_hash": "s1",
                    "new_evidence_found": True,
                }
            ],
        },
    )
    assert unverified.status_code == 201
    u_body = unverified.json()
    assert u_body["completion_verified"] is False
    assert u_body["status"] == "FAILED"
    assert u_body["recovery_report"]["unverified_completion_claim"] is True

    timed_out = isolated_client.post(
        "/api/v1/loops/evaluate",
        json={
            "run_name": "Timeout Check",
            "task_prompt": "Exceed configured timeout",
            "timeout_seconds": 1,
            "steps": [
                {
                    "action_name": "slow_step",
                    "command_or_tool": "worker",
                    "status": "SUCCESS",
                    "output_summary": "Still working",
                    "state_hash": "s1",
                    "duration_ms": 1500,
                }
            ],
        },
    )
    assert timed_out.status_code == 201
    assert timed_out.json()["status"] == "HALTED_TIMEOUT"
    assert timed_out.json()["loop_detected"] is True
