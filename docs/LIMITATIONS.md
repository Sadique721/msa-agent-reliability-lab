# Evaluation Methodology & Honest Limitations (`LIMITATIONS.md`)

## Evaluation Methodology
1. **Deterministic Scoring First:** All 12 core reliability scenarios in `evaluations/scenarios/core_scenarios.yaml` evaluate concrete behavior via deterministic assertions (exact feasibility decisions, loop halts, pagination exception preservation, conflict flagging, immutable version counts, and completion verification flags).
2. **Separated LLM-Judged Signals:** When `use_optional_llm_judge=True`, responses from the configured Ollama-compatible endpoint are parsed strictly as untrusted secondary signals. `judge_prompt`, `judge_model`, `judge_raw_output`, and `limitations` are retained on every result and never blended into `deterministic_metrics`.
3. **Reproducible Baselines:** `scripts/run_baseline.py` runs the deterministic suite inside an isolated temporary SQLite database and writes `evaluations/baselines/deterministic_baseline_v0.1.json`.

## Product & Technical Limitations
- Cannot modify external ChatGPT web sessions, hidden memory, or proprietary weights.
- Cannot prevent external agents from hallucinating outside this platform's controlled orchestration/evaluation boundaries.
- Deterministic keyword/structural heuristics may require domain rules expansion for novel task domains outside the built-in dependency, RAM, security, and conflict patterns.
- Live Ollama `/api/chat` quality depends entirely on whichever local or routed model serves `OLLAMA_BASE_URL` (e.g., `127.0.0.1:11435` shim vs standalone `11434`).
