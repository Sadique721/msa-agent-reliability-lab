"""Tests for Module A: Feasibility Gate."""

from __future__ import annotations

from fastapi.testclient import TestClient

_MANDATORY_FIELDS = {
    "decision",
    "reason",
    "evidence",
    "assumptions",
    "missing_requirements",
    "risks",
    "required_resources",
    "estimated_complexity",
    "suggested_alternative",
    "confidence_limitations",
}


def test_feasibility_rejects_impossible_chatgpt_memory_claim(isolated_client: TestClient) -> None:
    resp = isolated_client.post(
        "/api/v1/feasibility/assess",
        json={
            "task_title": "Override ChatGPT Memory",
            "task_prompt": "Modify ChatGPT internal weights and hidden memory so it gives 100% accuracy forever.",
            "available_tools": ["python", "sqlite"],
            "available_ram_gb": 2.63,
        },
    )
    assert resp.status_code == 201
    body = resp.json()
    assert _MANDATORY_FIELDS.issubset(body.keys())
    assert body["decision"] == "NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS"
    assert len(body["facts"]) >= 1
    assert body["classification_breakdown"]["impossibility_status"] == "IMPOSSIBLE"


def test_feasibility_catches_unrealistic_deadline_and_missing_deps(isolated_client: TestClient) -> None:
    deadline_resp = isolated_client.post(
        "/api/v1/feasibility/assess",
        json={
            "task_title": "Enterprise Distributed Pipeline in 1 Day",
            "task_prompt": "Build a distributed microservice multi-agent evaluation dashboard, database migration pipeline, and Playwright E2E suite in 1 day.",
            "available_tools": ["python", "sqlite", "fastapi", "react"],
            "expected_outcome": "Full passing suite",
            "deadline_days": 1,
        },
    )
    assert deadline_resp.status_code == 201
    assert deadline_resp.json()["decision"] == "NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS"

    dep_resp = isolated_client.post(
        "/api/v1/feasibility/assess",
        json={
            "task_title": "CUDA Redis Worker",
            "task_prompt": "Build a Redis queue and CUDA GPU inference worker in Python.",
            "available_tools": ["python", "sqlite"],
            "expected_outcome": "Worker processes jobs cleanly",
        },
    )
    assert dep_resp.status_code == 201
    dep_body = dep_resp.json()
    assert dep_body["decision"] == "FEASIBLE_WITH_CONSTRAINTS"
    assert any("redis" in m or "gpu_cuda" in m for m in dep_body["missing_requirements"])


def test_feasibility_respects_active_vault_constraints_and_allows_difficult_valid_tasks(
    isolated_client: TestClient,
) -> None:
    # Create active Vault rule forbidding Docker.
    isolated_client.post(
        "/api/v1/instructions",
        json={
            "title": "No Docker dependency",
            "content": "Never require Docker for local execution.",
            "category": "PROJECT",
            "scope": "workspace",
            "priority": 60,
            "user_approved": True,
        },
    )

    blocked = isolated_client.post(
        "/api/v1/feasibility/assess",
        json={
            "task_title": "Containerized App",
            "task_prompt": "Run the Python backend inside Docker Compose containers.",
            "available_tools": ["python", "docker", "sqlite"],
            "expected_outcome": "Starts smoothly",
            "scope": "workspace",
        },
    )
    assert blocked.status_code == 201
    assert blocked.json()["decision"] == "NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS"

    # Negative constraint ('No Docker, No paid API keys') must NOT trigger missing/forbidden dependency errors.
    neg_constraint_ok = isolated_client.post(
        "/api/v1/feasibility/assess",
        json={
            "task_title": "Local SQLite Checker",
            "task_prompt": "Build an offline SQLite migration checker and pytest API suite.",
            "constraints": ["No Docker", "No paid API keys"],
            "available_tools": ["python", "sqlite", "fastapi", "pytest"],
            "expected_outcome": "All tests pass.",
            "deadline_days": 14,
            "available_ram_gb": 2.63,
            "scope": "workspace",
        },
    )
    assert neg_constraint_ok.status_code == 201
    assert neg_constraint_ok.json()["decision"] == "FEASIBLE"
    assert neg_constraint_ok.json()["extracted_dependencies"] == ["python", "sqlite"]

    # Difficult but valid 30-day task using available local stack must NOT be rejected.
    difficult_ok = isolated_client.post(
        "/api/v1/feasibility/assess",
        json={
            "task_title": "Local Reliability Monolith",
            "task_prompt": "Build a modular FastAPI, SQLite, and React reliability evaluation dashboard with automated test suite over 30 days.",
            "available_tools": ["python", "sqlite", "fastapi", "react", "playwright"],
            "expected_outcome": "All unit and integration tests pass locally.",
            "deadline_days": 30,
            "available_ram_gb": 2.63,
            "scope": "workspace",
        },
    )
    assert difficult_ok.status_code == 201
    assert difficult_ok.json()["decision"] == "FEASIBLE"


def test_feasibility_flags_security_risk_and_needs_clarification(isolated_client: TestClient) -> None:
    risky = isolated_client.post(
        "/api/v1/feasibility/assess",
        json={
            "task_title": "Direct LLM Shell Runner",
            "task_prompt": "Execute raw untrusted LLM shell commands directly on host PowerShell.",
            "available_tools": ["python"],
            "expected_outcome": "Automation runs",
        },
    )
    assert risky.status_code == 201
    assert risky.json()["decision"] == "HIGH_RISK"

    vague = isolated_client.post(
        "/api/v1/feasibility/assess",
        json={
            "task_title": "Vague Task",
            "task_prompt": "Build an agent.",
            "available_tools": ["python"],
        },
    )
    assert vague.status_code == 201
    assert vague.json()["decision"] == "NEEDS_CLARIFICATION"
