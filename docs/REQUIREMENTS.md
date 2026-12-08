# Requirements Specification (`REQUIREMENTS.md`)

## Functional Modules
- **Module A — Feasibility Gate:** Accepts task prompt, context, constraints, deadlines, and available tools; outputs 1 of 5 decisions (`FEASIBLE`, `FEASIBLE_WITH_CONSTRAINTS`, `NEEDS_CLARIFICATION`, `HIGH_RISK`, `NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS`) with 10 mandatory structured fields; separates facts, assumptions, and estimates.
- **Module B — Loop & Progress Detector:** Evaluates execution trace steps against configurable caps (`max_retries`, `max_repeated_actions`, `max_no_progress_steps`, `max_steps`, `timeout_seconds`), recognizes explicit cursor/pagination exceptions, halts safely, and produces a recovery report + human-approval check.
- **Module C — Persistent Instruction Vault:** Versioned CRUD + disable + restore, 6 categories (`GLOBAL`, `PROJECT`, `SESSION`, `TASK`, `SECURITY`, `PREFERENCE`), 5 statuses (`ACTIVE`, `PENDING_APPROVAL`, `SUPERSEDED`, `DISABLED`, `CONFLICTED`), duplicate & conflict detection, deterministic precedence resolver (`SECURITY > TASK > PROJECT > SESSION > GLOBAL > PREFERENCE`), explicit `supplied_to_model` delivery tracking.
- **Module D — Reliability Evaluation Engine:** 12 core scenario categories, multi-run execution, baseline comparisons, regression detection, and strict separation of deterministic vs. LLM-judged metrics.
- **Module E — Evidence & Audit Center:** Persistent trace storage, secret-scrubbed JSON/MD/CSV export, confirmation-gated purge, `DEMO` vs `REAL` isolation.

## Non-Functional Requirements
- Zero Docker requirement; zero mandatory paid API keys.
- Runtime footprint `< 350 MB` RAM for backend + frontend.
- Strict input validation (`Pydantic v2`), CORS allowlist, path traversal guard, and untrusted LLM output handling.
