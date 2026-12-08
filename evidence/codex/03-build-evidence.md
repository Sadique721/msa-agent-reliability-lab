# 03 — Build Evidence (Stage 3)

- **Executor:** Antigravity (small milestone-by-milestone verified implementation)
- **Codex Usage in Stage 3:** `NOT USED`
- **Milestones Built & Verified:**
  1. **Milestone 1 (Foundation & Module C):** `AGENTS.md`, repository root files, SQLite WAL + FK pragmas, checksummed migration runner, `InstructionVaultService` (CRUD, immutable versions, duplicate & equal-priority conflict detection, deterministic precedence, restore, `CONFIRM_DELETE` gate, `supplied_to_model` tracking).
  2. **Milestone 2 (Modules A, B, D):** `FeasibilityGateService` (10 mandatory fields, facts/assumptions/estimates separation, Vault constraint checks, negative-constraint handling), `LoopDetectorService` (repeated action, retry, no-progress, timeout, legitimate pagination/polling exceptions, unverified completion claim detection, human approval gate), `ReliabilityEvaluationService` (12-category YAML suite, baseline comparison, strict deterministic vs LLM-judged separation), `OllamaHttpProvider` & `DeterministicOfflineProvider`.
  3. **Milestone 3 (Module E, Demo Mode & Google Stitch UI):** `EvidenceCenterService` (secret-scrubbed JSON/MD/CSV exports, `CONFIRM_DELETE_DATASET` purge, real SQLite overview telemetry), isolated `DEMO` seeder (`seed_demo_dataset`), 8-view React + TypeScript + Vite dashboard styled with Google Stitch v1.0 tokens.
