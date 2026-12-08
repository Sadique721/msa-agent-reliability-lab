# Codex Capabilities Used

| Capability | Status | Concrete Evidence |
| :--- | :--- | :--- |
| `codex --version` / `--help` | `VERIFIED` | `codex-cli 0.141.0` inspected locally |
| `codex review --commit <SHA>` | `BLOCKED` (`401 invalid_refresh_token`) | Invoked on commit `2a23c35`; cloud endpoint rejected stale refresh token (`wss://chatgpt.com/backend-api/codex/responses`) |
| `codex -p <ollama-profile> review` | `BLOCKED` (`Model provider omniroute not found`) | Profile-scoped provider not resolved by CLI |
| `codex exec` | `NOT USED` | Not invoked after `codex review` auth failure |
| GitHub `@codex review` PR trigger | `READY_FOR_PR` | Available on GitHub Pull Requests once Codex account token is re-authenticated |
| Antigravity Implementation & Review | `VERIFIED` | Built Modules A–E, Kinetic Signal Studio UI (`22` PNGs), Pytest (`22/22`), Vitest (`4/4`), Playwright E2E (`8/8`), CI workflows |
