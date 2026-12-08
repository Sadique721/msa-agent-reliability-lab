# Codex & Assistant Models Used

| Component / Stage | Tool / Agent | Model / Engine Reported | Status / Notes |
| :--- | :--- | :--- | :--- |
| Discovery, Architecture, Backend, Frontend, Tests, Docs | Antigravity IDE Agent | Gemini 4 Hydrogen (XHigh) | `VERIFIED` — Primary engineering & QA executor |
| UI Design System Tokens & Audit | Google Stitch MCP | Google Stitch v1.0 | `VERIFIED` — `stitch_get_design_tokens`, `stitch_generate_component`, `stitch_audit_ui` (`0` violations) |
| Codex CLI (`codex-cli 0.141.0`) | `codex review --commit 2a23c35` | `gpt-5.5` (reported by CLI banner) | `NOT AVAILABLE` — Failed with `401 invalid_refresh_token`; no review output produced |
| Codex CLI (`-p ollama-qwen2-5-7b-instruct`) | `codex -p ... review` | `qwen2.5:7b-instruct` (profile) | `NOT AVAILABLE` — Failed with `Error: Model provider omniroute not found` |
| Deterministic Core Engines | MSA Agent Reliability Lab | Pure Python Deterministic Rules v1 | `VERIFIED` — Offline, zero paid API dependency |
