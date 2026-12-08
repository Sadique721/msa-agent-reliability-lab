# MSA Agent Reliability Lab

> **Don't Trust AI Promises. Measure AI Behaviour.**

An open-source, local-first **AI Agent Reliability Engineering Platform** built to catch infeasible ideas before implementation, halt infinite or no-progress execution loops, preserve versioned user-approved instructions across sessions, run reproducible 12-category evaluations, and export secret-scrubbed audit evidence—without mandatory paid APIs or Docker.

---

## Product Boundary (Honesty Notice)
MSA Agent Reliability Lab **does not modify OpenAI ChatGPT's proprietary memory, hidden prompts, or model weights**. It provides an independent reliability gate, persistent SQLite instruction vault, loop supervisor, evaluation studio, and audit ledger inside its own controlled runtime and configurable local/routed HTTP adapters.

---

## Core Modules (A–E)
- **Module A — Feasibility Gate (`Feasibility Lab`):** Evaluates ideas against physical/platform impossibilities, deadlines, missing tools, RAM bounds, security risks, and active Instruction Vault constraints. Returns one of 5 decisions with all 10 mandatory fields, explicitly separating **Facts**, **Assumptions**, and **Estimates**, while distinguishing *difficult* tasks from *impossible* ones.
- **Module B — Loop & Progress Detector (`Loop Monitor`):** Tracks step state hashes, repeated identical signatures, retry caps, no-progress cycles, and timeouts. Uses context-aware exceptions so advancing pagination/polling (`PAGINATING`/`POLLING` with changing cursors/evidence) is **not** misclassified as a loop, flags unverified completion claims, preserves execution traces, generates recovery reports, and gates risky recovery on explicit human approval.
- **Module C — Persistent Instruction Vault (`Instruction Vault`):** SQLite-backed (`WAL` mode + `PRAGMA foreign_keys=ON` + SHA-256 checksummed migrations) versioned rules across 6 categories (`SECURITY`, `TASK`, `PROJECT`, `SESSION`, `GLOBAL`, `PREFERENCE`). Enforces deterministic precedence (`SECURITY > TASK > PROJECT > SESSION > GLOBAL > PREFERENCE`), flags equal-priority conflicts (`CONFLICTED`) instead of guessing, blocks silent priority/content overwrites, and distinguishes `STORED_ONLY_NOT_SUPPLIED` from `SUPPLIED_TO_MODEL`.
- **Module D — Reliability Evaluation Engine (`Evaluation Studio`):** Runs 12 reproducible reliability scenarios (`evaluations/scenarios/core_scenarios.yaml`), tracks multi-run baselines and regressions, and strictly separates **Deterministic metrics** from optional **LLM-judged metrics** (retaining `judge_prompt`, `judge_model`, `judge_raw_output`, and `limitations` without ever inventing scores).
- **Module E — Evidence & Audit Center (`Evidence Center`):** Exports secret-scrubbed **JSON**, **Markdown**, and **CSV** bundles, requires explicit confirmation phrases for deletion (`CONFIRM_DELETE_DATASET`), and strictly isolates built-in `DEMO` fixtures from `REAL` evaluation records.

---

## Architecture Overview
Single-process **Modular Monolith** engineered for constrained local hardware (`<300 MB` combined runtime footprint):
- **Backend:** Python (`3.11+`, verified on `3.14.7`), FastAPI (`0.139.0`), Pydantic v2 (`2.13.4`), SQLAlchemy (`2.1.5`), SQLite (`3.50.4`), `slowapi`, `httpx`, `PyYAML`.
- **Frontend:** React 18, TypeScript, Vite 6, Lucide icons, styled with **Google Stitch v1.0** Cosmic Navy tokens (`#0b0f19` / `#111827` / `#38bdf8`).
- **Adapters:** `DeterministicOfflineProvider` (default offline mode) + `OllamaHttpProvider` (configurable `OLLAMA_BASE_URL`, e.g., `http://127.0.0.1:11435` or `11434`).

```text
msa-agent-reliability-lab/
├── AGENTS.md                   # Repository-level agent working agreement & 10 rules
├── backend/
│   ├── app/
│   │   ├── agents/             # Provider abstraction (Offline + Ollama HTTP)
│   │   ├── api/v1/             # Versioned FastAPI routes (/api/v1/...)
│   │   ├── core/               # Config, structured errors, secret scrubbing, path guard
│   │   ├── instructions/       # Module C: Vault & conflict detector
│   │   ├── models/             # SQLAlchemy 2.1 ORM models
│   │   ├── persistence/        # SQLite WAL engine & numbered SQL migrations
│   │   ├── reliability/        # Modules A, B, and D deterministic engines
│   │   ├── repositories/       # Data-access layer
│   │   ├── schemas/            # Strict Pydantic v2 contracts
│   │   └── services/           # Module E exports & isolated DEMO seeder
│   └── tests/                  # Pytest suite (22 tests, 93% coverage)
├── frontend/                   # Google Stitch 8-page React + TS dashboard + Vitest
├── evaluations/                # 12-category YAML scenarios, baseline JSON & MD reports
├── evidence/                   # Authentic Codex/QA evidence pack, logs, 8 UI screenshots
├── docs/                       # Architecture, threat model, API ref, limitations, ADR/risks
├── scripts/                    # Non-destructive port launchers, baseline & E2E scripts
└── .github/workflows/          # CI & scheduled deterministic regression checks
```

---

## Quick Start (Local, Zero Docker)

### 1. Prerequisites
- Python `>= 3.11` with packages listed in `pyproject.toml`
- Node.js `>= 20` and `npm`

### 2. Install Frontend Dependencies
```powershell
npm --prefix frontend install
```

### 3. Start Backend & Frontend (Non-Destructive Free-Port Detection)
Terminal 1 (Backend, starts at `127.0.0.1:8000` and increments if busy):
```powershell
python scripts/dev_backend.py
```
Terminal 2 (Frontend, starts at `127.0.0.1:5173` and increments if busy):
```powershell
npm --prefix frontend run dev
```

### 4. Try Demo Mode Offline (No LLM Required)
Open the dashboard in your browser, click **DEMO** in the top bar, and click **Populate / Refresh Demo Data** to explore Scenarios A–E without installing or running an LLM.

---

## Verification Commands & Observed Results
All checks below were executed directly in this workspace:

| Check | Command | Observed Result |
| :--- | :--- | :--- |
| Compile Check | `python -m compileall backend/app` | Exit `0` |
| Backend Tests & Coverage | `python -m pytest backend/tests -v --cov=backend/app --cov-report=term-missing` | **22 passed (`93%` coverage)** |
| Frontend Build & Typecheck | `npm --prefix frontend run build` | Exit `0` (`dist/` built) |
| Frontend Component Tests | `npm --prefix frontend run test:run` | **4 passed (4)** |
| Deterministic Baseline | `python scripts/run_baseline.py` | **12/12 passed** |
| Full-Stack Playwright E2E | `python scripts/run_e2e_verification.py` | **8/8 flows verified + screenshots** |

Raw logs and screenshots are archived in [evidence/codex/](evidence/codex/README.md).

---

## Documentation
- [AGENTS.md](AGENTS.md) — Working agreement & 10 strict AI behavior rules
- [docs/PRODUCT_VISION.md](docs/PRODUCT_VISION.md) & [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) & [docs/API_REFERENCE.md](docs/API_REFERENCE.md)
- [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md) & [SECURITY.md](SECURITY.md)
- [docs/USER_GUIDE.md](docs/USER_GUIDE.md) & [docs/LIMITATIONS.md](docs/LIMITATIONS.md)
- Living Logs: [DECISIONS.md](docs/DECISIONS.md) | [RISKS.md](docs/RISKS.md) | [KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) | [PROGRESS.md](docs/PROGRESS.md)

## License
MIT License — see [LICENSE](LICENSE).
