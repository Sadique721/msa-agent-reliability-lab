# 04 — Testing Evidence (Stage 4)

- **Executor:** Antigravity (Pytest, Vitest, Baseline CLI, Playwright Headless Chrome)
- **Codex Usage in Stage 4:** `NOT USED`

## Verified Command Results (Observed Directly)

| Suite / Check | Command | Exact Result | Raw Log |
| :--- | :--- | :--- | :--- |
| Python Compile Check | `python -m compileall backend/app` | Exit `0` | [compileall.txt](test-results/compileall.txt) |
| Backend Pytest + Coverage | `python -m pytest backend/tests -v --cov=backend/app --cov-report=term-missing` | **22 passed in 2.45s (`93%` coverage, 2304 stmts / 166 missed)** | [backend-pytest.txt](test-results/backend-pytest.txt) |
| Frontend Build + TypeScript | `npm --prefix frontend run build` | Exit `0` (`tsc -b && vite build`) | [frontend-build.txt](test-results/frontend-build.txt) |
| Frontend Vitest | `npm --prefix frontend run test:run` | **4 passed (4) in 2.64s** | [frontend-vitest.txt](test-results/frontend-vitest.txt) |
| Reproducible Baseline | `python scripts/run_baseline.py` | **12/12 passed** | [baseline-output.txt](test-results/baseline-output.txt) |
| Full-Stack Playwright E2E | `python scripts/run_e2e_verification.py` | **E2E_PLAYWRIGHT_PASSED: All 8 dashboard flows verified** | [playwright-e2e.txt](test-results/playwright-e2e.txt) |

## Test Coverage Areas Verified
- **SQLite Migrations & Pragmas:** Idempotency, SHA-256 checksum mismatch protection, `PRAGMA foreign_keys=ON`, `PRAGMA journal_mode=WAL`.
- **Security:** Bearer / `sk-` / `ghp_` / `api_key` redaction, path traversal rejection (`../` and absolute paths), explicit confirmation phrases on delete & purge.
- **Module A (Feasibility Gate):** ChatGPT memory impossibility rejection, 1-day high-complexity deadline rejection, missing dependency flagging, negative constraint ignoring (`No Docker, No paid API keys`), Vault rule cross-check, security `HIGH_RISK`, vague `NEEDS_CLARIFICATION`, difficult-but-valid `FEASIBLE`.
- **Module B (Loop & Progress Detector):** Repeated action halt + human approval gate, legitimate cursor-advancing pagination allowed (`loop_detected=False`), unverified completion claim detection (`completion_verified=False`), execution timeout halt.
- **Module C (Instruction Vault):** Duplicate rejection, immutable version history (`v1..v4`), restore, disable, silent priority/overwrite approval block, `SECURITY > PREFERENCE` override, equal-priority `CONFLICTED` tie + human conflict resolution, `DEMO` vs `REAL` isolation, `STORED_ONLY_NOT_SUPPLIED` vs `SUPPLIED_TO_MODEL`.
- **Module D (Evaluation Engine) & Module E (Evidence Center):** All 12 evaluation categories pass deterministically, baseline regression diff, separated LLM judge signals (`NOT_RUN` when unexecuted), scrubbed JSON/MD/CSV exports, isolated `DEMO` seeder.
