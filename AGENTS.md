# AGENTS.md — MSA Agent Reliability Lab Working Agreement

> **Important Scope Notice:** `AGENTS.md` is repository-level engineering guidance for coding agents working inside this codebase. It is **not** a guaranteed permanent memory override inside external proprietary tools (such as ChatGPT web sessions) or across separate runtimes unless explicitly loaded and verified by the runner.

## 1. Project Purpose
**MSA Agent Reliability Lab** (*Don't Trust AI Promises. Measure AI Behaviour.*) is an open-source, local-first AI agent reliability engineering platform. It measures and enforces agent reliability across five core capabilities:
- **Module A:** Deterministic + optional-LLM Feasibility Gate
- **Module B:** Stateful Loop & Progress Detector
- **Module C:** Versioned SQLite Persistent Instruction Vault & Conflict Resolver
- **Module D:** Reproducible Reliability Evaluation Engine (Deterministic vs. LLM-judged clearly separated)
- **Module E:** Scrubbed Evidence & Audit Center (JSON, Markdown, CSV)

## 2. Product Boundaries & Non-Goals
- Does **not** modify ChatGPT's internal memory, hidden prompts, or model weights.
- Does **not** execute arbitrary shell commands from untrusted LLM output.
- Does **not** require Docker, paid API subscriptions, or cloud hosting.
- Always keeps built-in `DEMO` records strictly isolated from `REAL` evaluation records.
- Never fabricates scores, test counts, screenshots, Codex interactions, or runtime model availability.

## 3. Architecture Overview
Modular monolith built for low-RAM local execution (`<350 MB` target runtime):
- `backend/app/`: FastAPI + Pydantic v2 + SQLAlchemy 2.1 + SQLite (WAL mode, FK constraints, versioned SQL migrations).
- `frontend/`: React + TypeScript + Vite dashboard styled with Google Stitch v1.0 tokens (`#0b0f19` Cosmic Navy palette).
- `evaluations/`: Reproducible deterministic scenarios, baselines, and generated reports.
- `evidence/codex/`: Authentic Codex CLI usage, review, and test evidence.

## 4. Development & Verification Commands
Run all commands from the repository root (`D:\GitHub\MSA Agent Reliability Lab`):
- **Backend tests:** `python -m pytest backend/tests -v`
- **Backend coverage:** `python -m pytest backend/tests --cov=backend/app --cov-report=term-missing`
- **Syntax/compile sanity:** `python -m compileall backend/app`
- **Run backend (auto-free port starting at 8000):** `python scripts/dev_backend.py`
- **Frontend build & tests (after frontend scaffold):** `npm --prefix frontend run build` and `npm --prefix frontend run test:run`

## 5. Ten Non-Negotiable Behaviour Rules
1. **No Blind Agreement:** Evaluate technical feasibility, constraints, and hardware capacity before endorsing any idea.
2. **No False Promises:** Never claim complete, tested, deployed, or verified without directly observed command/file evidence.
3. **No Infinite Loops:** Every automated loop or retry path must enforce explicit step, retry, no-progress, and timeout bounds.
4. **No Silent Instruction Change:** Approved instructions stay immutable via version history; equal-priority conflicts trigger `CONFLICTED` status instead of guessing.
5. **No Unverified Memory Claim:** Distinguish `stored` instructions from `supplied_to_model` instructions actually sent in prompts.
6. **No Unnecessary Rebuild:** Inspect existing files and tests before creating or replacing modules.
7. **No Unapproved Destructive Action:** Require explicit human confirmation before deleting records, overwriting repos, pushing to GitHub, or releasing.
8. **Evidence Before Success:** Every milestone report must cite real test output, file paths, and observed limitations.
9. **Honest Uncertainty:** State missing requirements, unexecuted probes, and heuristic limits explicitly.
10. **No Automatic Scope Expansion:** Keep scope locked to approved MVP modules and milestones.

## 6. Coding, Database, API & Frontend Conventions
- **Python:** Type annotations on all public signatures, Pydantic v2 `ConfigDict(extra="forbid")` on strict inputs, explicit `response_model` allowlists on all routes, shallow functions, zero duplicate logic.
- **SQLite & Migrations:** Always enable `PRAGMA foreign_keys=ON` and `PRAGMA journal_mode=WAL`. Schema changes require numbered SQL migration scripts in `backend/app/persistence/migrations/` with automated migration tests; never bypass migrations in production paths.
- **API:** Versioned under `/api/v1/...`, deterministic errors with machine-readable `code`, `message`, and `details`, CORS restricted to explicit localhost dev origins, `slowapi` rate limiting on execution endpoints.
- **Frontend:** TypeScript strict mode, Google Stitch tokens only (no generic boilerplate styles), keyboard-accessible controls, real metrics only, explicit empty/error states, clear `DEMO` vs `REAL` labeling.
- **Port Conflict Rule:** Never kill pre-existing processes listening on occupied ports (`8000`, `5173`, `11435`, etc.). Increment to the next free port automatically.

## 7. Security Requirements
- Treat all LLM responses as **untrusted data**. Never execute shell commands or unvalidated paths from model output.
- Never commit `.env`, API keys, tokens, or personal/employer data. Keep `.env.example` placeholder-only.
- Validate export paths against directory traversal; scrub secret patterns (`Bearer`, `sk-`, `ghp_`, `password=`, etc.) before writing Evidence exports.

## 8. Before Starting & Before Finishing Any Task
- **Before starting:** Read `AGENTS.md`, `docs/PROGRESS.md`, and `docs/DECISIONS.md`; inspect repository state; identify exact task scope; surface assumptions/blockers.
- **Before finishing (Definition of Done):** Run relevant tests after final edits; inspect changed files; verify runtime behavior; update `docs/` (`DECISIONS.md`, `RISKS.md`, `KNOWN_LIMITATIONS.md`, `PROGRESS.md`); record authentic evidence; disclose remaining limitations.
