# Risk Register (`RISKS.md`)

| ID | Risk | Severity | Likelihood | Mitigation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **R-01** | Tight free RAM (`2.63 GB` available) if local 7B weights are loaded concurrently with IDE/browser | High | Medium | Default to offline deterministic + demo mode (`<300 MB` RAM); treat Ollama HTTP adapter as optional | Active |
| **R-02** | `127.0.0.1:11435` shim reports `size: 0` entries; actual `/api/chat` latency or upstream routing may vary or fail offline | Medium | High | Graceful timeout (`httpx`), offline fallback, clear adapter health/error reporting | Active |
| **R-03** | Python `3.14.7` incompatibility with optional third-party linters/typecheckers | Low | Medium | Pin tested runtime packages already verified in `C:\Python314`; verify CI on Python 3.12/3.13/3.14 | Active |
| **R-04** | Silent mixing of synthetic `DEMO` fixtures with `REAL` evaluation records | High | Low | Enforce explicit `dataset_mode` (`REAL` vs `DEMO`) column in SQLite + UI badge + separate API filters | Mitigated in schema |
| **R-05** | Port conflict on `8000` or `5173` killing existing local tools | High | Medium | Use non-destructive port scanner (`scripts/dev_backend.py`) incrementing to next free port | Mitigated in design |
| **R-06** | Untrusted LLM output triggering unsafe shell/path actions | Critical | Low | Never pass LLM outputs to `subprocess`/`eval`/path joins; treat all model output as untrusted text | Enforced |
