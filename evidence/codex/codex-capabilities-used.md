# Codex Capabilities Used

| Capability | Status | Concrete Evidence |
| :--- | :--- | :--- |
| `codex --version` / `--help` | `VERIFIED` | `codex-cli 0.141.0` inspected locally |
| `codex review --commit <SHA>` | `BLOCKED` (`401 invalid_refresh_token`) | Invoked on commit `2a23c35`; cloud endpoint rejected stale refresh token (`wss://chatgpt.com/backend-api/codex/responses`) |
| `codex -p <ollama-profile> review` | `BLOCKED` (`Model provider omniroute not found`) | Profile-scoped provider not resolved by CLI |
| `codex exec` | `NOT USED` | Not invoked after `codex review` auth failure |
| GitHub `@codex review` PR trigger | `NOT AVAILABLE` (Pending push) | Repo not pushed yet pending human approval |
| Antigravity Implementation & Review | `VERIFIED` | Built Modules A–E, 8-view Stitch UI, Pytest, Vitest, Playwright E2E, CI workflows |
