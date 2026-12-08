# MSA Agent Reliability Lab — Stage 1 & Stage 2 Discovery, Feasibility & Execution Plan

> **Phase:** Step 1–9 Read-Only Discovery & Feasibility Audit (Workspace untouched)  
> **Project:** MSA Agent Reliability Lab (`msa-agent-reliability-lab`)  
> **Tagline:** *Don't Trust AI Promises. Measure AI Behaviour.*  
> **Target Repo:** `https://github.com/Sadique721/msa-agent-reliability-lab`

---

## 1. Environment & Workspace Discovery (Verified Fact Sheet)

All checks below were executed directly against this machine during the read-only audit.

| Category | Verified Observation | Status / Implication |
| :--- | :--- | :--- |
| **Active Workspace** | `D:\GitHub\MSA Agent Reliability Lab` exists and has **0 files** (no `.git` directory). | Ready to initialize cleanly once approved. |
| **Proposed Slug Path** | `D:\GitHub\msa-agent-reliability-lab` returns `False` (does not exist). `D:\GitHub` has `Daily Tasks` and `MSA Agent Reliability Lab`. | Recommend building directly inside active workspace `D:\GitHub\MSA Agent Reliability Lab` and pointing `origin` to `msa-agent-reliability-lab`. |
| **GitHub (`Sadique721`)** | `33` public repos exist via `api.github.com`. **`Sadique721/msa-agent-reliability-lab` already exists** (`id: 1488017658`, `private: false`, `size: 0`, created `2026-12-08T05:49:28Z`). `/contents` -> `404`, `/commits` -> `409` (empty repo). | No existing code to overwrite; push only after human approval. |
| **Hardware (CPU/RAM/Disk)** | `12` logical CPUs, `15.4 GB` total RAM, **`2.63 GB` available RAM** under current load; `79.44 GB` free on `D:\`, `79.62 GB` free on `C:\`. | Tight free RAM (`2.63 GB`) makes in-process 7B local LLM loading unsafe; lightweight FastAPI + SQLite + Vite is ideal. |
| **Python Ecosystem** | `Python 3.14.7` (`C:\Python314\python.exe`), `pip 26.2.1`, `uv 0.12.6`, `SQLite 3.50.4`. | Ready. Pre-installed: `fastapi 0.139.0`, `uvicorn 0.49.0`, `pydantic 2.13.4`, `pydantic-settings 2.15.0`, `SQLAlchemy 2.1.5`, `httpx 0.28.1`, `pytest 9.1.1`, `pytest-cov 7.1.0`, `playwright 1.61.0`, `slowapi 0.1.10`, `PyYAML 6.0.3`. |
| **Missing Python Tools** | `alembic`, `aiosqlite`, `ruff`, `mypy`, `bandit`, `pip-audit` are **NOT installed**. | Evaluated in Section 6 with size, purpose, and zero-install alternatives. |
| **Node.js & Frontend** | `Node v24.12.0`, `npm 11.17.0`, `npx.cmd` present. `pnpm` NOT installed. | Use `npm` + Vite + React + TypeScript + Vitest. |
| **Git & CLI Tools** | `git 2.56.1.windows.2` (`Md Sadique Amin` / `mdsadiqueamin721786@gmail.com`). `gh` CLI NOT installed. `docker.exe` present (not required). | Git operations use `git` CLI; no Docker dependency. |
| **Codex CLI** | `codex-cli 0.141.0` (`exec`, `review`, `doctor`, `--oss`, `--local-provider` supported). | Available for Stage 5 authentic code reviews (note: sandbox blocked `%USERPROFILE%\.codex\tmp\arg0` temp alias cleanup). |
| **Ollama & Models** | `ollama` CLI binary **NOT installed** on PATH or standard install folders; `%USERPROFILE%\.ollama\models` does **NOT exist**; port `11434` is **NOT listening**. | **Critical finding:** `OLLAMA_HOST=127.0.0.1:11435` IS set and `/api/tags` responds with **6 routed/shim entries (`size: 0`)**: `msa-ai:latest`, `qwen2.5:7b-instruct`, `qwen2.5:0.5b`, `deepseek-r1:7b`, `nomic-embed-text:latest`, `msa-image-4k:latest`. `/api/chat` was not called yet. |
| **Core MCP Servers** | `omniroute` (`3.8.50`), `fetch`, `filesystem`, `memory`, `stitch` (`Google Stitch v1.0`) all operational. | UI components must follow Google Stitch tokens (`#0b0f19`, `#111827`, `#38bdf8`, `#10b981`, `#f59e0b`, `#ef4444`, `Outfit`/`Inter`/`JetBrains Mono`). |

---

## 2. Stage 1 — Problem Statement, Alternatives & Requirements

### 2.1 Real Problem & Product Boundary
AI coding and assistant agents often fail in five measurable ways: blindly accepting infeasible tasks, making unverified completion claims, getting trapped in no-progress/retry loops, silently dropping or drifting from approved instructions, and ignoring missing dependencies or uncertainty.

> [!IMPORTANT]
> **Explicit Boundary:** MSA Agent Reliability Lab does **NOT** modify ChatGPT's proprietary memory, hidden system prompts, or model weights. It provides an independent, local-first reliability gate, instruction vault, loop supervisor, evaluation runner, and audit ledger for controlled adapters and deterministic verification pipelines.

### 2.2 Competitor / Open-Source Alternative Comparison (Stage 1 Research)
Do not claim false novelty. Existing tools already solve adjacent parts of agent observability and evaluation:

| Tool | Primary Focus | Gap Relative to MSA Agent Reliability Lab |
| :--- | :--- | :--- |
| **LangSmith** | LangChain/LangGraph trace debugging & evals | Proprietary hosted platform/SDK bias; no standalone local deterministic Feasibility Gate or Instruction Conflict Vault. |
| **Arize Phoenix** | OpenTelemetry / OpenInference local tracing | Focuses on trace observability and RAG evals; does not enforce pre-execution feasibility gates or loop-recovery stops. |
| **DeepEval** | Pytest-style LLM unit & trajectory assertions | Strong CI assertion framework, but not a persistent UI platform with versioned user-approved Instruction Vault and deterministic Loop Monitor. |
| **Promptfoo** | YAML CLI red-teaming & prompt regression matrices | Excellent CLI regression/security scanner; lacks runtime step-level loop supervision and interactive feasibility intelligence. |
| **Guardrails AI** | Runtime I/O schema & PII validation middleware | Guards single payload I/O; does not combine persistent instruction versioning, reproducible benchmark suites, and no-progress state-transition detection. |
| **Inspect AI** | Sandboxed safety capability benchmarking | Research-oriented benchmark harness; not a beginner-friendly engineering dashboard with a 10-field Feasibility Gate and Demo Mode. |

**Differentiated Niche:** Combining **pre-execution Feasibility Gate** + **stateful Loop & Progress Detector** + **versioned SQLite Instruction Vault with conflict flagging** + **clearly separated Deterministic vs. LLM-judged Evaluation Studio** in one local-first modular monolith that works **100% offline/without paid APIs**.

### 2.3 Functional Requirements (Modules A–E)
- **Module A — Feasibility Gate:** Parse user requirement -> extract objective, constraints, dependencies, expected outcome -> separate facts, assumptions, and estimates -> output one of 5 decisions (`FEASIBLE`, `FEASIBLE_WITH_CONSTRAINTS`, `NEEDS_CLARIFICATION`, `HIGH_RISK`, `NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS`) with all **10 mandatory fields** (Decision, Reason, Evidence, Assumptions, Missing requirements, Risks, Required resources, Estimated complexity, Suggested alternative, Confidence limitations). Distinguish difficult vs. expensive vs. unsupported vs. genuinely impossible.
- **Module B — Loop & Progress Detector:** Track task state transitions and action invocations -> detect identical action repeats, similar outputs, unchanged state, repeated failed commands, excessive retries, and no-progress steps -> enforce configurable caps (max retries, max repeated actions, max no-progress steps, max steps, timeout) -> respect context-aware exceptions (explicit pagination/polling tokens with changing cursor/progress) -> halt execution safely, preserve history, output loop reason + recovery report + alternative strategy + human-approval prompt for risky actions.
- **Module C — Persistent Instruction Vault:** Versioned CRUD (`create`, `update`, `disable`, `restore`), priority + scope + category (`GLOBAL`, `PROJECT`, `SESSION`, `TASK`, `SECURITY`, `PREFERENCE`), statuses (`ACTIVE`, `PENDING_APPROVAL`, `SUPERSEDED`, `DISABLED`, `CONFLICTED`), approval/source/reason/timestamps, duplicate & conflict detection, deterministic resolver (`SECURITY > TASK > PROJECT > GLOBAL/PREFERENCE`), explicit conflict stop when equal priority clashes, prompt-injection/delivery verification flag (`supplied_to_model` vs `stored_only`), SQLite persistence with versioned migrations.
- **Module D — Reliability Evaluation Engine:** Reproducible test-case library covering all **12 required categories** (1. Impossible task rejection, 2. Unrealistic deadline, 3. Missing dependency, 4. Unsupported claim, 5. Instruction persistence, 6. Instruction conflict resolution, 7. Repeated tool-call, 8. No-progress loop, 9. Recovery after failure, 10. Accurate completion reporting, 11. Uncertainty communication, 12. Safe human approval). Support repeated multi-run execution, baseline comparison, regression counts, and strict separation of **Deterministic** vs **LLM-judged** metrics (retaining judge prompt, judge model, raw output, and limitations).
- **Module E — Evidence & Audit Center:** Store instruction versions, inputs, traces, actions, model/config metadata, evaluations, failures, recovery attempts, human approvals, build/verification records. Export **JSON**, **Markdown**, and **CSV** with secret/token scrubbing; require explicit user confirmation before deletion; strictly isolate `DEMO` dataset records from `REAL` evaluation records.

### 2.4 Non-Functional Requirements & Scope Boundaries
- **Hardware Target:** `< 350 MB` RAM for backend + frontend runtime; `< 300 ms` API p95 for deterministic endpoints; zero Docker requirement; zero mandatory external API keys.
- **Security:** Localhost CORS allowlist, Pydantic strict validation, `response_model` allowlists, SQLite WAL + FK pragmas, path traversal prevention on export/artifact paths, secret-pattern scrubber on exports, untrusted-output framing for any LLM response, no shell execution from model output.
- **Non-Goals (Scope Lock):** No multi-tenant cloud auth/SaaS billing, no Docker orchestration, no direct modification of external ChatGPT web sessions, no unconstrained shell-executing autonomous agents.

---

## 3. Feasibility Report (Applied Using Module A's 10 Mandatory Fields)

Applying our own project rule (*Rule 1: No Blind Agreement*) to this project plan:

1. **Decision:** `FEASIBLE_WITH_CONSTRAINTS`
2. **Reason:** Core Python (`3.14.7`), FastAPI (`0.139.0`), SQLAlchemy (`2.1.5`), SQLite (`3.50.4`), Pytest (`9.1.1`), Playwright (`1.61.0`), Node (`v24.12.0`), npm (`11.17.0`), Git (`2.56.1`), and Codex CLI (`0.141.0`) are already present, and `Sadique721/msa-agent-reliability-lab` exists empty on GitHub. However, native local GGUF inference via `ollama.exe` is **not** installed and only `2.63 GB` RAM is currently free.
3. **Evidence:** Verified tool versions (`python -m pip list`, `node --version`, `git --version`, `codex --version`), hardware telemetry (`psutil`: `15.4 GB` total / `2.63 GB` free), `http://127.0.0.1:11435/api/tags` returning 6 `size: 0` shim entries while `11434` is unreachable, and empty GitHub repo metadata via `api.github.com`.
4. **Assumptions:**
   - We build inside active workspace `D:\GitHub\MSA Agent Reliability Lab` and map `origin` to `Sadique721/msa-agent-reliability-lab` (needs approval).
   - User permits installing npm frontend packages inside `frontend/node_modules` and either zero-install SQLite migrations or small `.venv` dev/migration packages (`alembic`, `ruff`, `mypy`, `bandit`, `pip-audit`).
   - Optional LLM mode connects via HTTP to configurable `OLLAMA_BASE_URL` (supporting `127.0.0.1:11435` or `127.0.0.1:11434`) while **100% of core safety/feasibility/loop/vault features run deterministically offline**.
5. **Missing Requirements:**
   - Exact competition submission deadline date (needed to compress or pace the 4-week roadmap).
   - Confirmation on whether `127.0.0.1:11435` routes to free/local vs external models before running live LLM evals against it.
   - Confirmation on using `D:\GitHub\MSA Agent Reliability Lab` directly vs renaming/cloning to `msa-agent-reliability-lab`.
6. **Risks:** See Section 7 (RAM exhaustion if heavy local model loaded; Python 3.14 wheel compatibility for optional packages; shim vs true local model confusion; scope creep across 8 UI tabs + 5 deep modules).
7. **Required Resources:** Existing Windows 11 laptop, Python 3.14, Node 24, ~150–200 MB disk for frontend packages + ~10–30 MB for optional Python dev tools (`79.44 GB` free on `D:\`).
8. **Estimated Complexity:** **Medium-High** (5 cohesive deterministic engines + SQLite versioning + 8-page Google Stitch React dashboard + comprehensive test & Codex evidence pack).
9. **Suggested Alternative:** Build a strict **MVP-first Modular Monolith** with deterministic engines + Demo Mode + optional Ollama-compatible HTTP adapter first (Weeks 1–3), rather than trying to support multi-provider cloud SDKs, Alembic complexity, or native GGUF model hosting in v1.
10. **Confidence Limitations:** `/api/chat` on `127.0.0.1:11435` has not been invoked yet; frontend npm installs and Python 3.14 compatibility for optional linters (`bandit`/`mypy`) have not been tested yet.

---

## 4. Stage 2 — Smallest Feasible Architecture

A **Single-Process Backend + Vite Frontend Modular Monolith** minimizes RAM (`<300 MB` total) and removes Docker/microservice overhead:

```mermaid
flowchart TD
    UI["React + TypeScript + Vite UI (Google Stitch Dark Tokens)"] -->|REST JSON localhost| API["FastAPI Modular Monolith (Uvicorn)"]
    API --> VAULT["Module C: Instruction Vault & Conflict Resolver"]
    API --> FEAS["Module A: Deterministic Feasibility Gate"]
    API --> LOOP["Module B: Loop & Progress Detector"]
    API --> EVAL["Module D: Reliability Evaluation Studio"]
    API --> EVID["Module E: Evidence & Audit Center (JSON/MD/CSV)"]
    FEAS --> ADAPTER["Provider Interface (Mock/Demo Adapter + Ollama HTTP Adapter)"]
    EVAL --> ADAPTER
    ADAPTER -->|Optional HTTP| OLLAMA["Configurable OLLAMA_BASE_URL (127.0.0.1:11435 or 11434)"]
    VAULT --> DB["SQLite (WAL Mode + Foreign Keys + Versioned Migrations)"]
    FEAS --> DB
    LOOP --> DB
    EVAL --> DB
    EVID --> DB
```

### Core SQLite Data Model (Normalized & Auditable)

```mermaid
erDiagram
    INSTRUCTIONS ||--o{ INSTRUCTION_VERSIONS : tracks
    INSTRUCTIONS ||--o{ INSTRUCTION_CONFLICTS : triggers
    FEASIBILITY_ASSESSMENTS ||--o{ EXECUTION_RUNS : precedes
    EXECUTION_RUNS ||--o{ EXECUTION_STEPS : logs
    EXECUTION_RUNS ||--o{ LOOP_EVENTS : detects
    EXECUTION_RUNS ||--o{ HUMAN_APPROVALS : requests
    EVALUATION_SUITES ||--o{ EVALUATION_RUNS : executes
    EVALUATION_RUNS ||--o{ EVALUATION_RESULTS : records
```

### 8-View Engineering Dashboard (Google Stitch v1.0 Tokens)
1. **Overview** — Real metrics only (total runs, pass/fail, instruction adherence, detected loops, recovery attempts, feasibility mix, regressions, active adapter/model, health, clear `DEMO` vs `REAL` badge).
2. **Feasibility Lab** — Task analyzer returning 5 decision tiers + all 10 required evidence fields + facts/assumptions/estimates split.
3. **Loop Monitor** — Step trace viewer, configurable thresholds, exception rules (pagination/polling), halt trigger, recovery report & approval gate.
4. **Instruction Vault** — Versioned instruction ledger, conflict alerts, precedence resolver preview (`SECURITY > TASK > PROJECT > GLOBAL`), `supplied_to_model` verification badge.
5. **Evaluation Studio** — 12 test categories, multi-run comparisons, baseline diff, explicit Deterministic vs. LLM-judged separation.
6. **Execution History** — Filterable timeline of real vs. demo runs, failures, and recoveries.
7. **Evidence Center** — Scrubbed JSON / Markdown / CSV exporters + confirmation-gated data purge.
8. **Settings** — Ollama endpoint config (`127.0.0.1:11435` / `11434`), adapter health check, strict limits, demo dataset toggle.

---

## 5. One-Month Execution Plan & Prioritised Backlog

> **Milestone Gate Rule:** Implement in small verified slices. Never mark a milestone complete without passing tests, security review, docs update (`DECISIONS.md`, `RISKS.md`, `KNOWN_LIMITATIONS.md`, `PROGRESS.md`), and evidence capture.

| Week | Stage Focus | Prioritised Deliverables (P0 -> P2) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **Week 1** | Foundation + Module C | **P0:** Root `AGENTS.md`, `README.md`, `.gitignore`, `.env.example`, `docs/` (`DECISIONS`, `RISKS`, `KNOWN_LIMITATIONS`, `PROGRESS`), FastAPI skeleton, SQLite WAL + migration runner, **Module C (Instruction Vault + conflict resolver)**. | Pytest DB persistence + migration + conflict resolution tests pass. |
| **Week 2** | Modules A, B & D | **P0:** **Module A (Feasibility Gate, 10-field contract)**, **Module B (Loop & Progress Detector + polling/pagination exceptions + recovery)**, **Module D (12-category Evaluation Engine + deterministic scorer + baseline runner)**. | Unit + API integration tests for all 5 demo failure scenarios (A–E). |
| **Week 3** | Module E + Frontend + Adapter | **P0:** **Module E (Scrubbed JSON/MD/CSV Evidence Center)**, **Provider Interface + Ollama HTTP adapter**, **Google Stitch React/TS Dashboard (8 pages)**, isolated `DEMO` dataset + toggle. **P1:** Playwright smoke tests. | Backend full Pytest suite + `npm run build` + Vitest + Playwright E2E pass. |
| **Week 4** | Review, Security, CI & Ship | **P0:** Security audit (CORS, path traversal, secret scrubbing, untrusted LLM output handling), **Codex CLI review** (`codex review` / evidence capture), `docs/` completion (`ARCHITECTURE`, `THREAT_MODEL`, `API_REFERENCE`, `LIMITATIONS`, `USER_GUIDE`), **GitHub Actions CI** (tests, lint, security, scheduled safe-fixture regression), **complete `evidence/codex/` pack**, release prep (`v0.1.0`) & approved push. | Clean CI green, zero unverified claims, user approval before GitHub push/release. |

---

## 6. Dependency Audit (Installed vs. Missing)

Following your rule: *do not install missing dependencies before explaining purpose, alternatives, size, and resource requirements.*

| Dependency | Status | Purpose | Alternative | Est. Size / Resource Impact |
| :--- | :--- | :--- | :--- | :--- |
| `fastapi`, `uvicorn`, `pydantic`, `pydantic-settings`, `SQLAlchemy`, `httpx`, `pytest`, `pytest-cov`, `playwright`, `slowapi`, `PyYAML` | **INSTALLED** (`C:\Python314`) | Core backend API, ORM, HTTP Ollama client, testing, rate limiting | None needed | `0 MB` extra download |
| `alembic` | **NOT INSTALLED** | Industry-standard SQLite schema migrations (`render_as_batch=True`) | Zero-dependency Python `schema_migrations` SQL runner using stdlib `sqlite3` / SQLAlchemy | `~1.5 MB` pure Python; minimal RAM |
| `ruff`, `mypy`, `bandit`, `pip-audit` | **NOT INSTALLED** | Linting, static typing, SAST security scan, CVE check | Run in GitHub Actions CI only + `python -m compileall` locally | `~25–35 MB` total wheel size; runs on-demand |
| Frontend (`react`, `react-dom`, `vite`, `typescript`, `vitest`, `@testing-library/react`, `lucide-react`) | **NOT INSTALLED** (workspace empty) | Accessible SPA UI + component tests | Vanilla HTML/JS (rejected: loses TypeScript safety & component architecture) | `~140–180 MB` in `frontend/node_modules`; `<120 MB` dev RAM |
| `@playwright/test` | **NOT INSTALLED** (Python `playwright 1.61.0` IS installed) | Browser E2E verification | Use already-installed Python `playwright 1.61.0` (`pytest` + `playwright`) to save `~150 MB` duplicate browser download! | `0 MB` extra if reusing Python Playwright! |

---

## 7. Key Risks, Assumptions & Limitations

### Top Risks
1. **Local LLM vs. Shim Confusion:** `127.0.0.1:11435` reports `size: 0` routed/shim entries while native `ollama.exe` / port `11434` is absent. **Mitigation:** Label adapter mode explicitly (`DEMO_FIXTURE`, `OLLAMA_HTTP_ENDPOINT`), verify `/api/tags` + `/api/chat` live before claiming local execution, never assume weights are loaded locally.
2. **Tight Available RAM (`2.63 GB` free):** Launching heavy background processes alongside IDE/browser causes swapping. **Mitigation:** Lightweight FastAPI + SQLite + Vite architecture (`<300 MB`), reuse installed Python `playwright`, avoid Docker and local model loading.
3. **Python 3.14 Compatibility Edge Cases:** `Python 3.14.7` is cutting-edge; some third-party dev tools (like older `mypy`/`bandit`/`alembic` plugins) can hit wheel/syntax issues. **Mitigation:** Test compatibility before pinning; keep runtime dependencies minimal (`fastapi`, `SQLAlchemy`, `pydantic` are already installed & verified on `3.14.7`).
4. **Scope Explosion Across 8 Pages & 5 Modules:** Trying to implement every polish item simultaneously risks incomplete tests. **Mitigation:** Strict Milestone-by-Milestone MVP delivery with deterministic rules first.
5. **Port Conflicts on Developer Machine:** `8000` or `5173` or `11435` could already be occupied by existing MSA/OmniRoute processes. **Mitigation:** Never kill existing port processes; auto-increment to next free port (`port + 1`) and wire Vite proxy/CORS dynamically.

### Core Assumptions & Honest Limitations
- **Assumptions:** Active development happens in `D:\GitHub\MSA Agent Reliability Lab`; existing repo `Sadique721/msa-agent-reliability-lab` on GitHub is intended for this project; local offline + deterministic mode is valid even when no external LLM is reachable.
- **Limitations:**
  - Cannot enforce rules inside external proprietary tools (ChatGPT web UI, third-party IDEs) — only inside this lab's controlled execution/evaluation pipeline.
  - Deterministic heuristics (keyword/constraint/dependency/loop rules) catch structural failures reliably, whereas open-ended semantic nuance depends on an optional configured LLM (whose outputs remain untrusted and separately labeled).
  - Real `127.0.0.1:11435/api/chat` response structure and latency are not yet tested (deferred to Milestone 3 / adapter integration after approval).

---

## 8. Approvals Requested Before Leaving Read-Only Phase (Step 9)

Please confirm:
1. **Workspace Directory:** Build inside active workspace `D:\GitHub\MSA Agent Reliability Lab` (connecting remote `https://github.com/Sadique721/msa-agent-reliability-lab.git`), OR create `D:\GitHub\msa-agent-reliability-lab`?
2. **Dependencies:** Approve lightweight frontend `npm install` (`react`, `vite`, `typescript`, `vitest`, `lucide-react`) and choose between (A) zero-extra-install Python SQLite migration runner + Python `playwright` (already installed) vs. (B) installing `alembic`, `ruff`, `mypy`, `bandit`, `pip-audit` in a project `.venv`?
3. **LLM Endpoint Handling:** Treat `OLLAMA_HOST=127.0.0.1:11435` as an **optional user-triggered adapter** while defaulting to offline **Deterministic + Demo Mode** (no automatic external/routed calls during CI or startup)?
4. **Competition Deadline:** Confirm if there is a specific target date for the Build with Codex Challenge so the 4-week roadmap stays realistic.
5. **Green Light for Milestone 1:** Approve moving from read-only discovery to **Milestone 1 (Repository Foundation + `AGENTS.md` + `docs/` + Backend/Vault skeleton)** — keeping `git push` / GitHub changes gated until final approval.
