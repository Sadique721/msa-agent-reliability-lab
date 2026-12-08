# Architecture Overview (`ARCHITECTURE.md`)

## Architectural Style
Single-process **Modular Monolith** backend (`FastAPI`) paired with a static/Vite SPA frontend (`React` + `TypeScript`) and local `SQLite` storage (`WAL` mode + `PRAGMA foreign_keys=ON`).

## Layering Inside `backend/app/`
- `core/`: Settings (`pydantic-settings`), structured errors, security/secret scrubbing, path traversal guards.
- `persistence/`: SQLite engine setup, WAL/FK pragma hooks, numbered SQL migration runner (`schema_migrations`).
- `models/`: SQLAlchemy 2.1 ORM models (`Instruction`, `InstructionVersion`, `InstructionConflict`, plus Modules A/B/D/E tables).
- `schemas/`: Strict Pydantic v2 `Create`, `Update`, and `Response` schemas (`extra="forbid"` on inputs).
- `repositories/`: Data access layer isolating SQL queries from domain engines.
- `instructions/`: Deterministic Instruction Vault service, normalizer, duplicate/conflict detector, precedence resolver.
- `reliability/`: Deterministic Feasibility Gate, Loop & Progress Detector, and Reliability Evaluation Engine.
- `agents/`: Provider interface abstraction (`DemoFixtureProvider`, `OllamaHttpProvider`) treating model output as untrusted.
- `api/`: FastAPI v1 routers with `response_model` allowlists and `slowapi` rate limiting.
