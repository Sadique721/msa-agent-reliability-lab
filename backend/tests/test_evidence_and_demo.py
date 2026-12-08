"""Tests for Module E (Evidence Center), Demo Dataset Isolation, and Ollama Adapter."""

from __future__ import annotations

import httpx
from fastapi.testclient import TestClient

from backend.app.agents.provider import OllamaHttpProvider


def test_demo_seed_overview_and_strict_real_isolation(isolated_client: TestClient) -> None:
    # Seed isolated DEMO dataset.
    seed_resp = isolated_client.post("/api/v1/evidence/demo/seed", json={"reset_existing": False})
    assert seed_resp.status_code == 200
    assert seed_resp.json()["status"] == "seeded"

    # Second call without reset is idempotent.
    seed_again = isolated_client.post("/api/v1/evidence/demo/seed")
    assert seed_again.status_code == 200
    assert seed_again.json()["status"] == "already_seeded"

    demo_overview = isolated_client.get("/api/v1/evidence/overview?dataset_mode=DEMO").json()
    real_overview = isolated_client.get("/api/v1/evidence/overview?dataset_mode=REAL").json()

    assert demo_overview["is_demo_dataset"] is True
    assert demo_overview["total_evaluation_runs"] == 1
    assert demo_overview["passed_tests"] == 12
    assert demo_overview["detected_loops"] >= 1
    assert demo_overview["unverified_completion_claims"] >= 1

    # REAL dataset must remain completely untouched by DEMO seed.
    assert real_overview["is_demo_dataset"] is False
    assert real_overview["total_evaluation_runs"] == 0
    assert real_overview["total_instructions"] == 0
    assert real_overview["total_feasibility_assessments"] == 0


def test_evidence_exports_scrub_secrets_and_purge_requires_confirmation(
    isolated_client: TestClient,
) -> None:
    # Insert a REAL instruction containing a secret-like token to prove export scrubbing works.
    isolated_client.post(
        "/api/v1/instructions",
        json={
            "title": "Secret Redaction Check",
            "content": "Never expose Bearer secret_tok_9876543210 or sk-projtestsecretkey1234 in logs.",
            "category": "SECURITY",
            "user_approved": True,
            "dataset_mode": "REAL",
        },
    )

    json_resp = isolated_client.get("/api/v1/evidence/export/json?dataset_mode=REAL")
    assert json_resp.status_code == 200
    assert "attachment;" in json_resp.headers["content-disposition"]
    assert "sk-projtestsecretkey1234" not in json_resp.text
    assert "secret_tok_9876543210" not in json_resp.text

    md_resp = isolated_client.get("/api/v1/evidence/export/markdown?dataset_mode=REAL")
    assert md_resp.status_code == 200
    assert "# MSA Agent Reliability Lab — Evidence Report (REAL)" in md_resp.text
    assert "sk-projtestsecretkey1234" not in md_resp.text

    csv_resp = isolated_client.get("/api/v1/evidence/export/csv?dataset_mode=REAL")
    assert csv_resp.status_code == 200
    assert "record_type,dataset_mode" in csv_resp.text

    # Purge without exact confirm_phrase must fail cleanly.
    blocked = isolated_client.post(
        "/api/v1/evidence/purge",
        json={
            "dataset_mode": "REAL",
            "approved_by": "Md Sadique Amin",
            "confirm_phrase": "NOPE",
        },
    )
    assert blocked.status_code == 403

    # Seed DEMO first so we prove purging REAL does NOT delete DEMO.
    isolated_client.post("/api/v1/evidence/demo/seed")
    purged = isolated_client.post(
        "/api/v1/evidence/purge",
        json={
            "dataset_mode": "REAL",
            "approved_by": "Md Sadique Amin",
            "confirm_phrase": "CONFIRM_DELETE_DATASET",
        },
    )
    assert purged.status_code == 200
    assert purged.json()["status"] == "purged"
    assert isolated_client.get("/api/v1/evidence/overview?dataset_mode=DEMO").json()["total_evaluation_runs"] == 1


def test_ollama_http_provider_handles_shim_tags_and_unreachable_errors(monkeypatch) -> None:
    def mock_get(*args, **kwargs):
        req = httpx.Request("GET", "http://127.0.0.1:11435/api/tags")
        return httpx.Response(
            200,
            request=req,
            json={
                "models": [
                    {"name": "qwen2.5:7b-instruct", "size": 0, "details": {"parameter_size": "7B-Routed"}}
                ]
            },
        )

    monkeypatch.setattr(httpx.Client, "get", mock_get)
    provider = OllamaHttpProvider(base_url="http://127.0.0.1:11435")
    health = provider.check_health()
    assert health["reachable"] is True
    assert health["models"][0]["size_bytes"] == 0
    assert "routed/shim" in health["note"]

    def mock_post_fail(*args, **kwargs):
        raise httpx.ConnectError("Connection refused")

    monkeypatch.setattr(httpx.Client, "post", mock_post_fail)
    chat_res = provider.chat(model_name="qwen2.5:7b-instruct", system_prompt="sys", user_prompt="hi")
    assert chat_res.reachable is False
    assert chat_res.error_message is not None
