# 05 — Review Evidence (Stage 5)

## 1. Authentic OpenAI Codex CLI Review Attempts (`codex-cli 0.141.0`)
Codex CLI was directly invoked on commit `2a23c35` to attempt an independent automated review:

1. **Attempt 1 (Sandboxed):** `codex review --commit 2a23c35`
   - **Result:** `BLOCKED` (`Error loading config.toml: Failed to read config file C:\Users\MD SADIQUE AMIN\.codex\config.toml: Access is denied. (os error 5)`).
2. **Attempt 2 (Unsandboxed default OpenAI profile):** `codex review --commit 2a23c35`
   - **Observed Config:** `OpenAI Codex v0.141.0`, `model: gpt-5.5`, `provider: openai`, `sandbox: read-only`, `session id: 01a2545a-7526-7180-a528-8843547ced8f`.
   - **Result:** `NOT AVAILABLE / AUTH BLOCKED` — `HTTP 401 Unauthorized` (`code: invalid_refresh_token` — `"Your access token could not be refreshed. Please log out and sign in again."`).
3. **Attempt 3 (Unsandboxed local Ollama profile):** `codex -p ollama-qwen2-5-7b-instruct review --commit 2a23c35`
   - **Result:** `NOT AVAILABLE / CONFIG BLOCKED` — `Error: Model provider omniroute not found`.

> **Action Needed for Live Codex Cloud Review:** Re-authenticate locally via `codex login` (or trigger `@codex review` on a GitHub Pull Request after pushing).

## 2. Technical, Security & Visual Review Findings Fixed (Antigravity QA Review)
Even without Codex cloud auth, strict internal technical and Playwright visual review caught and fixed **5 concrete issues**:

| # | Area | Finding | Fix Applied | After-Fix Verification |
| :--- | :--- | :--- | :--- | :--- |
| **1** | Evaluation YAML | Unquoted `SECURITY: ...` strings in `core_scenarios.yaml` parsed as dicts, causing Pydantic `ValidationError`. | Quoted all `active_instructions` items in YAML and added dict-to-str normalization in `evaluator.py`. | `test_full_deterministic_evaluation_run_and_baseline_comparison` passed (`12/12`). |
| **2** | Purge/Delete API | `confirm_phrase` `min_length=5` returned `422` instead of domain `403` on short wrong phrases (`"NOPE"`). | Lowered `min_length=1` in `PurgeDatasetRequest` and `InstructionDeleteRequest`. | `test_evidence_exports_scrub_secrets_and_purge_requires_confirmation` passed. |
| **3** | E2E Subprocess | Unread `stdout=subprocess.PIPE` filled Windows pipe buffer after ~30 HTTP logs, deadlocking Uvicorn. | Redirected backend/frontend stdout to temp log files and launched `node vite.js` directly for clean teardown. | `run_e2e_verification.py` exited `0` in `10s`. |
| **4** | Feasibility Logic | Screenshot `03-feasibility-gate.png` revealed `"No Docker, No paid API keys"` matched as required dependencies. | Stripped negated dependency phrases (`no/without/never/avoid ...`) in `_extract_dependencies`. | Added regression unit test in `test_feasibility_gate.py`; verified updated screenshot `03`. |
| **5** | Evaluation Gauge UI | Screenshot `06-evaluation-studio.png` showed `feasibility_decision_accuracy` bar at `1/12` instead of `100%`. | Updated `EvaluationStudioPage.tsx` ratio detection to include `metric.includes("accuracy")`. | Verified `100%` bar gauge in updated screenshot `06`. |
| **6** | Git Hygiene | `frontend/tsconfig.tsbuildinfo` was tracked in commit `99b1e7f`. | Added `*.tsbuildinfo` to `.gitignore` and removed from git index. | Verified clean `git status`. |
