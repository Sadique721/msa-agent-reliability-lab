# API Reference (`/api/v1`)

All endpoints run locally over FastAPI and return structured errors under `{"error": {"code": "...", "message": "...", "details": {...}}}`.

## System Health
- `GET /api/v1/health` — Returns DB connectivity, applied migration count, configured `OLLAMA_BASE_URL`, and deterministic readiness.

## Module C — Persistent Instruction Vault
- `GET /api/v1/instructions` — Filter by `dataset_mode`, `category`, `status`, `scope`.
- `POST /api/v1/instructions` — Create versioned instruction; checks normalized hash duplicates (`409`) and equal-priority conflicts (`CONFLICTED`).
- `GET /api/v1/instructions/resolve` — Deterministic precedence resolver (`SECURITY > TASK > PROJECT > SESSION > GLOBAL > PREFERENCE`) reporting active set, overridden rules, open blocking conflicts, and `stored_count` vs `supplied_to_model_count`.
- `GET /api/v1/instructions/conflicts` — List open/resolved conflicts.
- `POST /api/v1/instructions/conflicts/{conflict_id}/resolve` — Explicit human conflict resolution.
- `POST /api/v1/instructions/mark-supplied` — Records which instructions were actually sent to a model prompt.
- `PUT /api/v1/instructions/{id}` — Appends new immutable version (`confirm_priority_change` and `confirm_overwrite_approved` required for approved rules).
- `POST /api/v1/instructions/{id}/approve` | `/disable` | `/restore/{version_number}`
- `POST /api/v1/instructions/{id}/delete` — Requires `confirm_phrase="CONFIRM_DELETE"`.
- `GET /api/v1/instructions/{id}/versions` — Returns full version history.

## Module A — Feasibility Gate
- `POST /api/v1/feasibility/assess` — Evaluates requirement against impossible claims, deadlines, dependencies, RAM limits, security risks, and active Instruction Vault constraints; returns all 10 mandatory decision fields plus facts, assumptions, and estimates.
- `GET /api/v1/feasibility/assessments` | `/assessments/{id}`

## Module B — Loop & Progress Detector
- `POST /api/v1/loops/evaluate` — Evaluates trace steps against `max_steps`, `max_retries`, `max_repeated_actions`, `max_no_progress_steps`, and `timeout_seconds`, allowing cursor/evidence-advancing `POLLING`/`PAGINATING` steps while halting real loops and flagging unverified completion claims.
- `GET /api/v1/loops/runs` | `/runs/{run_id}`
- `POST /api/v1/loops/runs/{run_id}/approval` — Records explicit human decision for pending risky recovery.

## Module D — Reliability Evaluation Studio
- `GET /api/v1/evaluations/scenarios` — Returns 12-category reproducible scenario suite.
- `GET /api/v1/evaluations/providers/status?probe_ollama=false` — Reports offline deterministic provider and optionally probes `OLLAMA_BASE_URL/api/tags`.
- `POST /api/v1/evaluations/run` — Executes scenarios (`repeat_count` 1..5), computes baseline regressions, and separates `deterministic_metrics` from `llm_judged_metrics`.
- `GET /api/v1/evaluations/runs` | `/runs/{eval_run_id}`

## Module E — Evidence Center & Demo Mode
- `GET /api/v1/evidence/overview?dataset_mode=REAL|DEMO` — Real persisted telemetry metrics.
- `GET /api/v1/evidence/audit-events` — Cross-module audit trail.
- `GET /api/v1/evidence/export/json|markdown|csv?dataset_mode=REAL|DEMO` — Secret-scrubbed downloads.
- `POST /api/v1/evidence/purge` — Requires `confirm_phrase="CONFIRM_DELETE_DATASET"`.
- `POST /api/v1/evidence/demo/seed` — Populates isolated `DEMO` fixtures covering Scenarios A–E.
