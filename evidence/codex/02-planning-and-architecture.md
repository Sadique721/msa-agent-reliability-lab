# 02 — Planning & Architecture Evidence (Stage 2)

- **Executor:** Antigravity
- **Codex Usage in Stage 2:** `NOT USED`
- **Key Decisions Recorded in [docs/DECISIONS.md](../../docs/DECISIONS.md):**
  - **ADR-001:** Single-process FastAPI + SQLite modular monolith (`<300 MB` runtime footprint suited to `2.63 GB` free RAM).
  - **ADR-002:** Deterministic authority for feasibility, conflict resolution, loop detection, and primary evaluation scoring; optional Ollama HTTP adapter (`127.0.0.1:11435` / `11434`).
  - **ADR-003:** Zero-extra-install SHA-256 checksummed SQLite migration runner (`001_instruction_vault.sql`, `002_reliability_modules.sql`).
  - **ADR-005:** Non-destructive port allocation (`scripts/dev_backend.py`, `scripts/dev_frontend.mjs`) + Google Stitch v1.0 design tokens (`stitch_get_design_tokens`, `stitch_generate_component`, `stitch_audit_ui`).
- **Artifacts:** [ARCHITECTURE.md](../../docs/ARCHITECTURE.md), [REQUIREMENTS.md](../../docs/REQUIREMENTS.md), [THREAT_MODEL.md](../../docs/THREAT_MODEL.md).
