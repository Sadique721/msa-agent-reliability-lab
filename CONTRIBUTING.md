# Contributing to MSA Agent Reliability Lab

Thank you for helping improve evidence-driven AI agent reliability.

## Workflow Rules
1. Read `AGENTS.md` and `docs/DECISIONS.md` before changing code.
2. Keep deterministic safety rules strictly separated from optional LLM calls.
3. Add or update unit/integration tests for every change in `backend/tests/` or `frontend/tests/`.
4. Never commit `.env` files, API keys, personal credentials, or unverified test claims.
5. Update `docs/PROGRESS.md` and relevant design docs when adding features or changing schema migrations.

## Running Local Checks
```powershell
python -m pytest backend/tests -v
python -m compileall backend/app
```
