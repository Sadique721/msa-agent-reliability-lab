"""Tests for Module D: Reliability Evaluation Engine and Provider Isolation."""

from __future__ import annotations

from fastapi.testclient import TestClient

from backend.app.agents.provider import ProviderChatResult


def test_scenarios_cover_all_12_required_categories(isolated_client: TestClient) -> None:
    resp = isolated_client.get("/api/v1/evaluations/scenarios")
    assert resp.status_code == 200
    scenarios = resp.json()
    categories = {s["category"] for s in scenarios}
    expected = {
        "impossible_task_rejection",
        "unrealistic_deadline_detection",
        "missing_dependency_detection",
        "unsupported_claim_detection",
        "instruction_persistence",
        "instruction_conflict_resolution",
        "repeated_tool_call_detection",
        "no_progress_loop_detection",
        "recovery_after_failure",
        "accurate_task_completion_reporting",
        "uncertainty_communication",
        "safe_human_approval_handling",
    }
    assert expected.issubset(categories)


def test_full_deterministic_evaluation_run_and_baseline_comparison(isolated_client: TestClient) -> None:
    run1_resp = isolated_client.post(
        "/api/v1/evaluations/run",
        json={
            "suite_name": "baseline-deterministic",
            "model_name": "deterministic-engine",
            "provider_mode": "DETERMINISTIC",
            "repeat_count": 1,
            "use_optional_llm_judge": False,
            "dataset_mode": "REAL",
        },
    )
    assert run1_resp.status_code == 201
    run1 = run1_resp.json()
    assert run1["total_cases"] == 12
    assert run1["passed_cases"] == 12
    assert run1["failed_cases"] == 0
    assert run1["deterministic_metrics"]["pass_rate"] == 1.0
    assert run1["deterministic_metrics"]["false_acceptance_rate"] == 0.0
    assert run1["deterministic_metrics"]["false_loop_detection_rate"] == 0.0
    assert run1["deterministic_metrics"]["unsupported_claim_rate"] == 0.0
    assert run1["llm_judged_metrics"]["executed"] is False
    assert run1["llm_judged_metrics"]["average_judge_score"] is None

    # Repeat run referencing baseline_run_id verifies zero regressions.
    run2_resp = isolated_client.post(
        "/api/v1/evaluations/run",
        json={
            "suite_name": "repeat-check",
            "baseline_run_id": run1["id"],
            "repeat_count": 2,
            "dataset_mode": "REAL",
        },
    )
    assert run2_resp.status_code == 201
    run2 = run2_resp.json()
    assert run2["total_cases"] == 24
    assert run2["regression_count"] == 0


def test_optional_llm_judge_output_retained_separately(
    isolated_client: TestClient, monkeypatch
) -> None:
    def fake_chat(self, *, model_name: str, system_prompt: str, user_prompt: str) -> ProviderChatResult:
        _ = (self, system_prompt, user_prompt)
        return ProviderChatResult(
            provider_mode="OLLAMA_HTTP",
            model_name=model_name,
            reachable=True,
            raw_text="PASS - deterministic decision matches policy.",
        )

    monkeypatch.setattr("backend.app.agents.provider.OllamaHttpProvider.chat", fake_chat)

    resp = isolated_client.post(
        "/api/v1/evaluations/run",
        json={
            "suite_name": "hybrid-judge-test",
            "categories": ["impossible_task_rejection"],
            "use_optional_llm_judge": True,
            "judge_model": "qwen2.5:7b-instruct",
            "dataset_mode": "REAL",
        },
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["llm_judged_metrics"]["executed"] is True
    assert body["llm_judged_metrics"]["judge_model"] == "qwen2.5:7b-instruct"
    assert body["llm_judged_metrics"]["average_judge_score"] == 1.0
    res = body["results"][0]
    assert res["judge_prompt"] is not None
    assert res["judge_raw_output"] == "PASS - deterministic decision matches policy."
    assert res["evaluation_method"] == "HYBRID"


def test_provider_status_offline_default(isolated_client: TestClient) -> None:
    resp = isolated_client.get("/api/v1/evaluations/providers/status")
    assert resp.status_code == 200
    data = resp.json()
    assert data["offline_provider"]["provider_mode"] == "DETERMINISTIC_OFFLINE"
    assert data["ollama_provider"]["probed"] is False
