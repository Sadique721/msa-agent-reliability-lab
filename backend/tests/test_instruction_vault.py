"""Integration & unit tests for Module C: Persistent Instruction Vault."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_health_endpoint_reports_migrations_applied(isolated_client: TestClient) -> None:
    resp = isolated_client.get("/api/v1/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "healthy"
    assert body["database_connected"] is True
    assert body["applied_migrations_count"] >= 1
    assert body["deterministic_mode_ready"] is True


def test_instruction_lifecycle_versioning_and_restore(isolated_client: TestClient) -> None:
    create_resp = isolated_client.post(
        "/api/v1/instructions",
        json={
            "title": "Require local unit tests before completion",
            "content": "Always run tests with pytest before claiming a milestone is complete.",
            "category": "PROJECT",
            "scope": "workspace",
            "priority": 60,
            "user_approved": True,
            "approved_by": "Md Sadique Amin",
            "source": "user",
            "reason": "Prevent unverified completion promises.",
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    inst_id = created["id"]
    assert created["status"] == "ACTIVE"
    assert created["current_version"] == 1
    assert created["supplied_to_model"] is False
    assert created["delivery_status"] == "STORED_ONLY_NOT_SUPPLIED"

    # Duplicate normalized instruction must be rejected unless allow_duplicate=true.
    dup_resp = isolated_client.post(
        "/api/v1/instructions",
        json={
            "title": "Duplicate check",
            "content": "  always run tests with pytest before claiming a milestone is complete! ",
            "category": "PROJECT",
            "scope": "workspace",
            "priority": 60,
            "user_approved": True,
        },
    )
    assert dup_resp.status_code == 409
    assert dup_resp.json()["error"]["code"] == "DUPLICATE_INSTRUCTION"

    # Silent priority change on approved instruction must be blocked.
    silent_prio = isolated_client.put(
        f"/api/v1/instructions/{inst_id}",
        json={
            "priority": 10,
            "change_note": "Trying silent priority drop",
        },
    )
    assert silent_prio.status_code == 403
    assert silent_prio.json()["error"]["code"] == "PRIORITY_CHANGE_REQUIRES_APPROVAL"

    # Silent overwrite on approved instruction must be blocked.
    silent_overwrite = isolated_client.put(
        f"/api/v1/instructions/{inst_id}",
        json={
            "content": "Always run pytest and mypy before completion.",
            "change_note": "Trying silent overwrite",
        },
    )
    assert silent_overwrite.status_code == 403

    # Explicit approved update records version 2 while keeping version 1 immutable.
    update_resp = isolated_client.put(
        f"/api/v1/instructions/{inst_id}",
        json={
            "content": "Always run pytest and compile checks before completion.",
            "priority": 70,
            "change_note": "Added compile check requirement",
            "confirm_priority_change": True,
            "confirm_overwrite_approved": True,
            "approved_by": "Md Sadique Amin",
        },
    )
    assert update_resp.status_code == 200
    assert update_resp.json()["current_version"] == 2

    # Mark supplied to a real model and verify delivery_status flips cleanly.
    sup_resp = isolated_client.post(
        "/api/v1/instructions/mark-supplied",
        json={"instruction_ids": [inst_id], "model_name": "qwen2.5:7b-instruct"},
    )
    assert sup_resp.status_code == 200
    assert sup_resp.json()[0]["supplied_to_model"] is True
    assert sup_resp.json()[0]["delivery_status"] == "SUPPLIED_TO_MODEL"

    # Restore version 1 -> creates version 3 and resets supplied_to_model to False.
    restore_resp = isolated_client.post(
        f"/api/v1/instructions/{inst_id}/restore/1",
        json={"actor": "Md Sadique Amin"},
    )
    assert restore_resp.status_code == 200
    restored = restore_resp.json()
    assert restored["current_version"] == 3
    assert "compile checks" not in restored["content"]
    assert restored["supplied_to_model"] is False

    # Disable preserves full version history.
    dis_resp = isolated_client.post(
        f"/api/v1/instructions/{inst_id}/disable",
        json={"actor": "Md Sadique Amin", "reason": "Temporary pause"},
    )
    assert dis_resp.status_code == 200
    assert dis_resp.json()["status"] == "DISABLED"
    assert dis_resp.json()["current_version"] == 4

    versions_resp = isolated_client.get(f"/api/v1/instructions/{inst_id}/versions")
    assert versions_resp.status_code == 200
    assert [v["version_number"] for v in versions_resp.json()] == [1, 2, 3, 4]


def test_delete_requires_explicit_confirmation_phrase(isolated_client: TestClient) -> None:
    created = isolated_client.post(
        "/api/v1/instructions",
        json={
            "title": "Temporary session note",
            "content": "Prefer concise tables in this session.",
            "category": "SESSION",
            "is_permanent": False,
            "user_approved": True,
        },
    ).json()

    blocked = isolated_client.post(
        f"/api/v1/instructions/{created['id']}/delete",
        json={"approved_by": "user", "confirm_phrase": "WRONG", "reason": "Cleanup"},
    )
    assert blocked.status_code == 403
    assert blocked.json()["error"]["code"] == "DELETE_APPROVAL_REQUIRED"

    allowed = isolated_client.post(
        f"/api/v1/instructions/{created['id']}/delete",
        json={"approved_by": "user", "confirm_phrase": "CONFIRM_DELETE", "reason": "Cleanup"},
    )
    assert allowed.status_code == 200
    assert allowed.json()["status"] == "deleted"


def test_precedence_and_equal_priority_conflict_detection(isolated_client: TestClient) -> None:
    # Security constraint must deterministically override Preference on same topic.
    sec = isolated_client.post(
        "/api/v1/instructions",
        json={
            "title": "Never require paid APIs",
            "content": "Never require paid API keys or paid subscriptions.",
            "category": "SECURITY",
            "scope": "global",
            "priority": 50,
            "user_approved": True,
            "approved_by": "Md Sadique Amin",
        },
    ).json()

    pref = isolated_client.post(
        "/api/v1/instructions",
        json={
            "title": "Use paid API by default",
            "content": "Always use paid API key for cloud reasoning.",
            "category": "PREFERENCE",
            "scope": "global",
            "priority": 90,
            "user_approved": True,
            "approved_by": "Md Sadique Amin",
        },
    ).json()

    resolved = isolated_client.get("/api/v1/instructions/resolve?scope=workspace&dataset_mode=REAL").json()
    active_ids = [item["instruction"]["id"] for item in resolved["active_instructions"]]
    assert sec["id"] in active_ids
    assert pref["id"] not in active_ids
    assert len(resolved["overridden_instructions"]) == 1
    assert resolved["overridden_instructions"][0]["overridden_by_id"] == sec["id"]

    # Equal-priority conflict at same tier + priority must NOT guess; must flag CONFLICTED.
    rule_a = isolated_client.post(
        "/api/v1/instructions",
        json={
            "title": "No Docker",
            "content": "Never require Docker for local execution.",
            "category": "PROJECT",
            "scope": "workspace",
            "priority": 50,
            "user_approved": True,
        },
    ).json()
    rule_b = isolated_client.post(
        "/api/v1/instructions",
        json={
            "title": "Use Docker",
            "content": "Always require Docker containers for local execution.",
            "category": "PROJECT",
            "scope": "workspace",
            "priority": 50,
            "user_approved": True,
        },
    ).json()
    assert rule_b["status"] == "CONFLICTED"

    conflicts = isolated_client.get("/api/v1/instructions/conflicts?resolution_status=OPEN").json()
    assert len(conflicts) == 1
    conflict_id = conflicts[0]["id"]

    blocking_resolved = isolated_client.get("/api/v1/instructions/resolve?scope=workspace").json()
    assert blocking_resolved["has_blocking_conflicts"] is True

    # Human resolves the conflict in favor of rule_a ("No Docker").
    res_resp = isolated_client.post(
        f"/api/v1/instructions/conflicts/{conflict_id}/resolve",
        json={
            "winning_instruction_id": rule_a["id"],
            "resolved_by": "Md Sadique Amin",
            "resolution_note": "Keep local-first zero-Docker architecture.",
        },
    )
    assert res_resp.status_code == 200
    assert res_resp.json()["resolution_status"] == "RESOLVED"

    after = isolated_client.get("/api/v1/instructions/resolve?scope=workspace").json()
    assert after["has_blocking_conflicts"] is False
    assert any(item["instruction"]["id"] == rule_a["id"] for item in after["active_instructions"])


def test_demo_and_real_instructions_are_strictly_isolated(isolated_client: TestClient) -> None:
    isolated_client.post(
        "/api/v1/instructions",
        json={
            "title": "Demo Rule",
            "content": "Always use sqlite in demo mode.",
            "category": "PROJECT",
            "user_approved": True,
            "dataset_mode": "DEMO",
        },
    )
    isolated_client.post(
        "/api/v1/instructions",
        json={
            "title": "Real Rule",
            "content": "Always verify tests before reporting completion.",
            "category": "PROJECT",
            "user_approved": True,
            "dataset_mode": "REAL",
        },
    )

    real_only = isolated_client.get("/api/v1/instructions?dataset_mode=REAL").json()
    demo_only = isolated_client.get("/api/v1/instructions?dataset_mode=DEMO").json()
    assert len(real_only) == 1
    assert real_only[0]["title"] == "Real Rule"
    assert len(demo_only) == 1
    assert demo_only[0]["title"] == "Demo Rule"
