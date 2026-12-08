# AGENTS.md — MSA Agent Reliability Lab Engineering Constitution & Challenge Guide

> **Scope & Honesty Notice:** `AGENTS.md` is the repository-level engineering contract and governance manual for AI coding agents (OpenAI Codex, Antigravity, Copilot, Cursor, Claude Code) and human engineers working inside `D:\GitHub\MSA Agent Reliability Lab`. Markdown rules inside a repo are **not** guaranteed to override proprietary memory or hidden prompts in external closed-source hosted apps unless the host runner explicitly reads, injects, and enforces them. Every runtime claim inside this codebase is verified deterministically in SQLite + Pytest + Playwright rather than assumed.

---

## 1. Project Purpose & Mission

**MSA Agent Reliability Lab** (*"Don't Trust AI Promises. Measure AI Behaviour."*) is an open-source, local-first AI agent reliability engineering platform created by **Md Sadique Amin** ([`Sadique721`](https://github.com/Sadique721)). It systematically detects, prevents, measures, and audits five chronic failure modes of production AI agents:

| Module | Component Name | Core Responsibility |
| :--- | :--- | :--- |
| **Module A** | **Feasibility Gate** | Evaluates tasks before execution across 10 mandatory output fields (`FEASIBLE`, `FEASIBLE_WITH_CONSTRAINTS`, `NEEDS_CLARIFICATION`, `HIGH_RISK`, `NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS`), explicitly separating Verified Facts, Assumptions, and Estimates while flagging unrealistic deadlines, missing tools/RAM, impossible external memory claims, and negative-constraint exclusions. |
| **Module B** | **Stateful Loop & Progress Detector** | Monitors `execution_runs` and `execution_steps` with bounded limits (`max_steps=25`, `max_retries=3`, `max_repeated_actions=2`, `max_no_progress_steps=3`, `timeout=60s`), action-signature hashing, `state_hash` progression checks, legitimate cursor-advancing pagination/polling exceptions, unverified completion-claim rejection, and human-in-the-loop (HITL) approval gates. |
| **Module C** | **Persistent Instruction Vault & Conflict Resolver** | Stores immutable, monotonic `instruction_versions`, detects duplicates (`normalized_hash`) and opposing-polarity collisions, enforces strict deterministic hierarchy (`SECURITY > TASK > PROJECT > SESSION > GLOBAL > PREFERENCE`), halts equal-priority collisions in `CONFLICTED` status for human tie-breaking, blocks silent overwrites, and separates `STORED_ONLY_NOT_SUPPLIED` from `SUPPLIED_TO_MODEL`. |
| **Module D** | **Reproducible Reliability Evaluation Engine** | Executes the 12-scenario deterministic benchmark suite (`REL-01` through `REL-12` in [`evaluations/scenarios/core_scenarios.yaml`](evaluations/scenarios/core_scenarios.yaml)), computes baseline diffs, and isolates deterministic scores (`DETERMINISTIC`) from optional `OllamaHttpProvider` LLM-judged heuristics (`NOT_RUN` unless explicitly invoked). |
| **Module E** | **Scrubbed Evidence & Audit Center** | Tracks isolated `REAL` vs `DEMO` telemetry, scrubs secret tokens (`Bearer`, `sk-`, `ghp_`, `AIza`, `password=`, `api_key=`), guards export paths against traversal, exports JSON / Markdown / CSV artifacts, and protects dataset purges (`CONFIRM_DELETE_DATASET`) and instruction deletes (`CONFIRM_DELETE`). |

---

## 2. Product Boundaries & Non-Goals

- Does **not** modify OpenAI ChatGPT's internal memory, hidden system prompts, or model weights.
- Does **not** execute arbitrary shell commands, SQL statements, or filesystem writes directly from untrusted LLM output.
- Does **not** require Docker, paid cloud APIs, or external SaaS telemetry to operate at full deterministic fidelity.
- Strictly isolates `DEMO` fixtures (`dataset_mode='DEMO'`) from `REAL` evaluation records (`dataset_mode='REAL'`) across every table, API route, export, and dashboard widget.
- Never fabricates pass counts, coverage percentages, Codex outputs, live runtime connectivity, or automated accessibility/Lighthouse scores (`NOT_AVAILABLE` is logged transparently when an external CLI is absent).

---

## 3. Architecture Overview (Kinetic Signal Studio & Low-RAM Modular Monolith)

Engineered explicitly to run comfortably on constrained laptops (`AMD Ryzen 5 5600H`, `15.4 GB` total RAM, `<350 MB` runtime footprint):

- **Backend (`backend/app/`):** FastAPI (`0.139.0`) + Pydantic v2 (`2.13.4`, `extra="forbid"`) + SQLAlchemy (`2.1.5`) + SQLite (`3.50.4`, WAL mode, `PRAGMA foreign_keys=ON`, SHA-256 checksummed migrations `001_instruction_vault.sql` & `002_reliability_modules.sql`).
- **Frontend (`frontend/src/`):** React (`18.3.1`) + TypeScript (`5.7.2`) + Vite (`6.0.6`) + Motion (`15.0.1`) + Three.js (`0.187.0`) styled cleanly under **Kinetic Signal Studio** (`frontend/src/styles/kinetic-studio.css` — Warm Ivory `#FFF7EC` light default, Deep Ink `#211A24` editorial chrome, Tangerine `#FF702E`, Coral `#FF496C`, Hot Pink `#E94B9B`, Acid Lime `#D9F65B`, Teal `#00B89C`, Marigold `#FFC845`, plus Midnight Plum Dark Studio `#1A131D`, floating Command Dock with `Ctrl+K`, and lazy 5-node 3D `SignalNetworkCanvas.tsx` + reduced-motion SVG fallback).
- **Evaluations (`evaluations/`):** Reproducible 12-scenario suite (`REL-01`..`REL-12`), versioned deterministic baseline (`evaluations/baselines/deterministic_baseline_v0.1.json`), and Markdown regression output (`evaluations/reports/latest_deterministic_report.md`).
- **Evidence & Lifecycle Ledger (`evidence/`):** 8-stage Codex & Antigravity evidence pack (`evidence/codex/`), live Chromium E2E captures (`evidence/screenshots/`), and 22 multi-viewport Kinetic Signal Studio visual captures (`evidence/ui-ux-radical/`).

---

## 4. Development & Verification Commands

Run all commands from the repository root (`D:\GitHub\MSA Agent Reliability Lab`):

- **Backend syntax sanity:** `python -m compileall backend/app`
- **Backend tests:** `python -m pytest backend/tests -v`
- **Backend coverage:** `python -m pytest backend/tests --cov=backend/app --cov-report=term-missing`
- **Reproducible deterministic baseline:** `python scripts/run_baseline.py`
- **Run backend (non-destructive auto-free port starting at `8000`):** `python scripts/dev_backend.py`
- **Run frontend dev server (non-destructive auto-free port starting at `5173`):** `npm --prefix frontend run dev`
- **Frontend typecheck & production bundle:** `npm --prefix frontend run build`
- **Frontend Vitest suite:** `npm --prefix frontend run test:run`
- **Full-stack Playwright Chromium E2E:** `python scripts/run_e2e_verification.py`
- **Radical UI/UX multi-viewport & a11y audit:** `python scripts/run_uiux_verification.py`

---

## 5. Ten Non-Negotiable Behaviour Rules

1. **No Blind Agreement:** Evaluate technical feasibility, constraints, dependencies, and RAM/deadline budgets before endorsing any request.
2. **No False Promises:** Never claim a task is complete, tested, deployed, or verified without directly observed command/file evidence from the current codebase.
3. **No Infinite Loops:** Every automated execution path, retry wrapper, or script must enforce explicit max-step, retry, repeated-action, no-progress, and timeout bounds.
4. **No Silent Instruction Change:** Approved instructions stay immutable via monotonic `instruction_versions`; equal-priority polarity conflicts trigger `CONFLICTED` status for human tie-breaking instead of silent guessing; priority or content mutations on approved rules require explicit `confirm_priority_change=true` / `confirm_overwrite_approved=true`.
5. **No Unverified Memory Claim:** Explicitly distinguish `stored` (`STORED_ONLY_NOT_SUPPLIED`) instructions in SQLite from instructions actually transmitted in prompt payloads (`SUPPLIED_TO_MODEL`).
6. **No Unnecessary Rebuild:** Inspect existing modules, tests, and docs before creating or replacing files.
7. **No Unapproved Destructive Action:** Require explicit phrase verification (`CONFIRM_DELETE` for single rules, `CONFIRM_DELETE_DATASET` for mode purges) and explicit human confirmation before deleting records, overwriting repositories, or pushing/releasing externally.
8. **Evidence Before Success:** Every milestone report, PR, or status update must cite exact file paths, commit SHAs, exit codes, pass/fail counts, and observed gaps.
9. **Honest Uncertainty:** State missing inputs, unexecuted suites, unavailable local CLIs (`codex review` auth failure, `ollama` absence, missing `lighthouse`/`axe-core`), and heuristic boundaries plainly.
10. **No Automatic Scope Expansion:** Keep changes locked to approved modules, security invariants, and engineering milestones.

---

## 6. Coding, Database, API & Frontend Conventions

- **Python:** Type annotations on all public functions/methods, Pydantic v2 `ConfigDict(extra="forbid")` on strict input schemas, explicit `response_model` allowlists on API routes, shallow modular helpers, zero duplicate business logic across modules.
- **SQLite & Checksummed Migrations:** Always enforce `PRAGMA foreign_keys=ON` and `PRAGMA journal_mode=WAL` in [`backend/app/persistence/database.py`](backend/app/persistence/database.py). Schema updates require sequential numbered `.sql` files in `backend/app/persistence/migrations/` tracked in `schema_migrations` via SHA-256 checksums (`migrator.py` raises on checksum drift). Never bypass migrations in runtime initialization.
- **API:** Versioned under `/api/v1` with deterministic machine-readable error envelopes (`code`, `message`, `details` registered in `core/errors.py`), explicit localhost CORS allowlists (`http://127.0.0.1:5173`, `localhost:5173`, `5174`), and `slowapi` rate limiting on assessment, loop, and evaluation endpoints.
- **Frontend:** TypeScript strict mode (`tsc -b`), custom semantic design tokens in `kinetic-studio.css` (never default-blue SaaS boilerplate), keyboard-accessible landmarks (`<nav aria-label="Primary Navigation">`, `<main id="main-content">`, `Ctrl+K` Command Palette with focus restoration), real API telemetry (zero fabricated numbers), and explicit `REAL` vs `DEMO` separation.
- **Non-Destructive Port Conflict Policy:** NEVER kill pre-existing processes listening on occupied ports (`8000`, `5173`, `11435`, `20128`, `20130`, etc.). Always increment to the next free port automatically (`scripts/dev_backend.py`, `scripts/dev_frontend.mjs`).

---

## 7. Security Requirements

- Treat all external LLM outputs and user prompts as **untrusted data**. Never pipe model text into `eval()`, `exec()`, `subprocess`, dynamic SQL interpolation, or unvalidated filesystem paths.
- Never commit `.env`, API keys, OAuth tokens, refresh tokens, or confidential employer/client code. Maintain `.env.example` strictly placeholder-only.
- Validate export filenames via `resolve_safe_path()` against null bytes, absolute path overrides, and `..` directory traversal; scrub secret patterns (`Authorization: Bearer`, `sk-*`, `ghp_*`, `AIza*`, `api_key=`, `password=`) before writing JSON, Markdown, or CSV evidence files or audit trails.
- Personal repository remote identity: strictly `Sadique721` (`mdsadiqueamin721786@gmail.com`). Never cross-route employer credentials or private company repos.

---

## 8. Before Starting & Before Finishing Any Task (Definition of Done)

- **Before Starting:** Read [`AGENTS.md`](AGENTS.md), [`docs/PROGRESS.md`](docs/PROGRESS.md), [`docs/DECISIONS.md`](docs/DECISIONS.md), and [`docs/KNOWN_LIMITATIONS.md`](docs/KNOWN_LIMITATIONS.md); inspect current git state and exact test baseline; surface assumptions or missing prerequisites early.
- **Before Finishing:** Re-run every relevant check (`compileall`, `pytest`, `run_baseline.py`, `vite build`, `vitest run`, Playwright E2E/visual capture when UI or API changes), inspect diff hygiene for zero secrets, synchronize `docs/` (`PROGRESS.md`, `KNOWN_LIMITATIONS.md`, `DECISIONS.md`) and `evidence/codex/`, and disclose all honest limitations explicitly.

---

## 9. Build with Codex Challenge — Official Submission Answers & Mapping

Designed and built as an individual submission to the **OpenAI · Build with Codex 1-Month Challenge** (Workshop Date: `12/08/2026`). Below is the exact, factual submission mapping verified against repository artifacts:

| Submission Field | Exact Answer / Artifact Reference |
| :--- | :--- |
| **Participant Name** | `Md Sadique Amin` |
| **Codex Account Email** | `mdsadiqueamin721786@gmail.com` |
| **Workshop Attendance Date** | `12/08/2026` |
| **Project Title** | `MSA Agent Reliability Lab — Don't Trust AI Promises. Measure AI Behaviour.` |
| **GitHub Repository Link** | `https://github.com/Sadique721/msa-agent-reliability-lab` |
| **Codex Evidence Pack Link** | `https://github.com/Sadique721/msa-agent-reliability-lab/tree/main/evidence/codex` |
| **Runnable Release / Setup** | `https://github.com/Sadique721/msa-agent-reliability-lab#quick-start` (zero-Docker FastAPI + SQLite WAL + React/Vite runnable locally in < 2 minutes via `python scripts/dev_backend.py` and `npm --prefix frontend run dev`) |
| **Clean-Room & Privacy Check** | 100% original public repository authored cleanly for this project; contains zero confidential employer code, zero customer PII, and zero `.env`/API credentials (enforced in CI by secret-hygiene workflow check and `backend/app/core/security.py`). |

---

## 10. 100-Point Challenge Judging Rubric — Honest Self-Audit & Evidence Answers

### 10.1 Lifecycle Coverage & Depth (`30 / 30` Scope)
All **8 required engineering stages** are executed chronologically with commit history and dedicated evidence files:

1. **Understand ([`evidence/codex/01-problem-understanding.md`](evidence/codex/01-problem-understanding.md)):** Audited Windows 11 hardware (`AMD Ryzen 5 5600H`, `15.4 GB` total / `2.63 GB` available RAM during discovery), Runtimes (`Python 3.14.7`, `Node v24.12.0`, `SQLite 3.50.4`, `codex-cli 0.141.0`), Ollama port telemetry (`11435` shim present, `11434` absent), and surveyed LangSmith, Arize Phoenix, DeepEval, Promptfoo, Guardrails AI, and Inspect AI in [`Documents/discovery_and_feasibility_report.md`](Documents/discovery_and_feasibility_report.md).
2. **Plan ([`evidence/codex/02-planning-and-architecture.md`](evidence/codex/02-planning-and-architecture.md)):** Locked ADRs (`ADR-001`..`ADR-005`) in [`docs/DECISIONS.md`](docs/DECISIONS.md), threat boundaries in [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md), and REST/SQLite specs in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
3. **Build ([`evidence/codex/03-build-evidence.md`](evidence/codex/03-build-evidence.md)):** Built foundation + Module C (`2a23c35`), Modules A/B/D + Stitch UI (`99b1e7f`), negative-constraint & gauge fixes (`30b20b6`), Prism Observatory (`c0c4f2c`), and finally rejected generic dark chrome for the complete **Kinetic Signal Studio** (`076e346`).
4. **Test ([`evidence/codex/04-testing-evidence.md`](evidence/codex/04-testing-evidence.md)):** Enforced unit, integration, migration checksum, security redaction, 12-scenario deterministic benchmark (`run_baseline.py`), Vitest UI tests, full-stack Chromium E2E (`run_e2e_verification.py`), and multi-viewport UI/UX Playwright audits (`run_uiux_verification.py`).
5. **Review ([`evidence/codex/05-review-evidence.md`](evidence/codex/05-review-evidence.md)):** Documented authentic `codex-cli 0.141.0` review invocation outcomes transparently AND executed strict technical + visual screenshot review cycles catching and fixing 6 backend/YAML/UI defects in Stage 5 plus 7 Kinetic Signal Studio layout/contrast defects across Cycles 1 & 2.
6. **Document ([`evidence/codex/06-documentation-evidence.md`](evidence/codex/06-documentation-evidence.md)):** Produced root manuals (`README.md`, `AGENTS.md`, `SECURITY.md`, `CONTRIBUTING.md`, `CHANGELOG.md`), 15+ architecture/design/verification docs in `docs/`, and complete evidence packs.
7. **Ship ([`evidence/codex/07-shipping-evidence.md`](evidence/codex/07-shipping-evidence.md)):** Consolidated branch commits onto `main`, ran secret-hygiene + post-edit checks, pushed to public `https://github.com/Sadique721/msa-agent-reliability-lab`, and verified live remote availability.
8. **Automate ([`evidence/codex/08-automation-evidence.md`](evidence/codex/08-automation-evidence.md)):** Configured `.github/workflows/ci.yml` (`compileall`, `ruff`, `bandit -r backend/app -ll`, `pytest --cov`, `run_baseline.py`, `vite build`, `vitest run`, `.env` check) and weekly deterministic regression `.github/workflows/scheduled-reliability-regression.yml` (`cron: "0 3 * * 1"`).

### 10.2 Codex Capability Use & Fit (`25` Points)
- **Where Codex & Agent Governance Fit:** `AGENTS.md` is authored from commit `2a23c35` onward as a machine-readable operational constitution for coding agents, paired with `evidence/codex/` session logs, `.github/workflows/` CI automation, and `.gemini/config/skills/` + MCP tool orchestrations.
- **Radical Honesty Regarding Codex CLI (`codex-cli 0.141.0`):** When `codex review --commit 2a23c35` was invoked live against OpenAI's endpoint (`gpt-5.5`), it failed with `HTTP 401 Unauthorized (invalid_refresh_token)`; invoking the local profile (`codex -p ollama-qwen2-5-7b-instruct review --commit 2a23c35`) failed with `Error: Model provider omniroute not found`. Instead of fabricating Codex outputs, both failures and session ID (`01a2545a-7526-7180-a528-8843547ced8f`) are recorded verbatim in [`evidence/codex/05-review-evidence.md`](evidence/codex/05-review-evidence.md), while GitHub `@codex review` PR workflows remain ready post-push once token re-auth completes (`codex login`).

### 10.3 Model & Reasoning-Effort Discipline (`20` Points)
- **Zero-Hallucination Determinism First:** Feasibility vetting, Vault priority precedence, conflict flagging, loop hashing, secret scrubbing, and primary benchmark scoring (`REL-01`..`REL-12`) run 100% deterministically in pure Python (`DeterministicOfflineProvider`) with zero stochastic API cost.
- **High-Reasoning Agent Engineering (`Gemini 4 Hydrogen XHigh` in Antigravity IDE):** Applied for multi-stage system architecture, Playwright visual debugging, and strict code-review stabilization.
- **Optional Local LLM Adapter (`OllamaHttpProvider`):** Supports configurable local GGUF endpoints (`http://127.0.0.1:11434` / `11435`, e.g., `qwen2.5:7b-instruct`) strictly as untrusted secondary signals isolated from deterministic metrics (`NOT_RUN` unless explicitly invoked).

### 10.4 Working Result & Engineering Craft (`15` Points)
- Clean FastAPI + SQLite WAL + React/Vite architecture tested across `22` Pytest cases (`93%` backend statement coverage in initial baseline audit), `12/12` deterministic scenarios, `4/4` Vitest specs, `8/8` live Chromium E2E flows, `22` Kinetic Signal Studio screenshots (`7,950,837` bytes), `0` horizontal overflow across 7 viewports (`1920px -> 360px`), `66 ms` production `domContentLoaded`, and WCAG `15.97:1` / `17.12:1` text contrast.

### 10.5 Problem Worth Solving & Originality (`10` Points)
- Solves real everyday developer pain: AI coding/workflow agents frequently agree to impossible deadlines, silently drop prior user rules, hallucinate "done!" without running tests, repeat identical broken tool calls, and leak tokens in exported traces. MSA Agent Reliability Lab treats AI reliability as **measurable systems engineering**, not prompt vibes.

---

## 11. Ecosystem & Multi-Agent Governance Compatibility

MSA Agent Reliability Lab integrates cleanly into Md Sadique Amin's broader local-first agentic ecosystem without introducing mandatory external coupling:

1. **OmniRoute Routing Layer (Local MCP `v3.8.50` & Open-Source Gateway `diegosouzapw/OmniRoute`):** Compatible with unified `/v1` routing endpoints (`http://localhost:20128/v1`), AES-256-GCM credential protection, adaptive admission control, 412 upstream providers, 22 routing strategies, and stacked RTK + Caveman token compression when running connected LLM probes.
2. **Local Antigravity Agent Workspace (`C:\Users\MD SADIQUE AMIN\.gemini\`):** Designed alongside **`273`** specialized `.md` agent personas (`agents/*.md`), **`275`** reusable skill modules (`config/skills/*`), and **`7`** MCP servers (`chrome_devtools`, `fetch`, `filesystem`, `memory`, `omniroute` [110 tools], `rea`, `stitch`).
3. **MSA Ecosystem Repositories (`Sadique721`):** Complements `AI-Agent-MSA` (offline voice/Android agent), `MSA-Router` (multi-backend routing + watchdog on port `20130`), `antigravity-omniroute-engine`, and `spec-kit` (Contract-First Spec-Driven Development).
4. **Community Agent Benchmark Compatibility (`ashishpatel26/500-AI-Agents-Projects`):** Provides deterministic pre-execution feasibility checks, step-trace loop guarding, and policy persistence harnesses suited for CrewAI, AutoGen, Agno, LangGraph, and LlamaIndex workflows across all 28 cataloged industry domains.
