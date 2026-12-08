# 08 — Automation Evidence (Stage 8)

- **Executor:** Antigravity
- **Codex Usage in Stage 8:** `NOT USED`
- **GitHub Actions Workflows Created:**
  1. [ci.yml](../../.github/workflows/ci.yml) — Runs on `push`, `pull_request`, and `workflow_dispatch`:
     - Python `compileall`, `ruff check`, `bandit -r backend/app -ll`, `pytest backend/tests --cov=backend/app`, `scripts/run_baseline.py`
     - Frontend `npm run build` (`tsc -b && vite build`) and `npm run test:run` (`vitest`)
     - Secret hygiene check ensuring no `.env` file is committed
     - Uploads `deterministic-baseline-report` artifact
  2. [scheduled-reliability-regression.yml](../../.github/workflows/scheduled-reliability-regression.yml) — Runs weekly (`cron: "0 3 * * 1"`) and via `workflow_dispatch`:
     - Uses deterministic safe fixtures only (`test_evaluation_engine.py` + `scripts/run_baseline.py`)
     - Exposes zero secrets and never modifies or deploys production systems
- **Remote CI Status:** Triggered on `push` to `https://github.com/Sadique721/msa-agent-reliability-lab` (`main`) via `.github/workflows/ci.yml`; weekly deterministic regression runs automatically via `.github/workflows/scheduled-reliability-regression.yml`.
