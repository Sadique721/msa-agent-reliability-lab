# Architectural & Engineering Decisions (`DECISIONS.md`)

## ADR-001: Modular Monolith Over Microservices
- **Decision:** Build backend as a single FastAPI modular monolith (`backend/app/`) with separated module boundaries (`instructions/`, `reliability/`, `agents/`, `repositories/`, `services/`).
- **Rationale:** Local discovery measured `2.63 GB` free RAM on a 16 GB laptop (`15.4 GB` total). Single-process FastAPI + SQLite avoids inter-process memory overhead and removes Docker dependency.

## ADR-002: Deterministic Rules Authority + Optional LLM Adapter
- **Decision:** Safety gates, instruction conflict resolution, loop termination, and deterministic evaluation scoring are implemented in pure Python deterministic logic. Local/routed Ollama HTTP models act only as optional assistants/subjects and are never sole authority.
- **Rationale:** Discovery showed native `ollama.exe` / port `11434` is not installed; `127.0.0.1:11435` runs an Ollama-compatible shim with `size: 0` entries. Deterministic engines guarantee offline reliability and zero paid API dependency.

## ADR-003: Zero-Extra-Install SQLite Versioned Migration Runner
- **Decision:** Use SQLAlchemy 2.1 (`sqlite:///...` with WAL mode and `PRAGMA foreign_keys=ON`) paired with an idempotent SQL migration runner (`schema_migrations` tracking checksum + version) over numbered `.sql` files in `backend/app/persistence/migrations/`.
- **Rationale:** `alembic` is not globally installed (`python -m pip list`), while `SQLAlchemy 2.1.5` and `sqlite3 3.50.4` are pre-installed. Numbered SQL migrations avoid unapproved global package installations while keeping schema upgrades deterministic, inspectable, and testable.

## ADR-004: Active Workspace Path Mapping
- **Decision:** Build inside active workspace `D:\GitHub\MSA Agent Reliability Lab` and map git remote (when approved) to `https://github.com/Sadique721/msa-agent-reliability-lab.git`.
- **Rationale:** Avoids creating orphaned directories outside the active Antigravity workspace.

## ADR-005: Non-Destructive Port Allocation & Google Stitch Design Tokens
- **Decision:** Backend/frontend scripts probe ports dynamically (`port + 1`, `port + 2`, ...) and never terminate pre-existing processes. Frontend UI uses Google Stitch v1.0 dark tokens (`#0b0f19`, `#111827`, `#38bdf8`, `#10b981`, `#f59e0b`, `#ef4444`).
- **Rationale:** Protects running local services (e.g., `127.0.0.1:11435`) and satisfies project visual governance.

## ADR-006: Reuse Installed Browser Channel in Playwright E2E
- **Decision:** `scripts/run_e2e_verification.py` tries already-installed `chrome` / `msedge` channels before falling back to bundled Chromium, and invokes Vite directly via `node vite.js`.
- **Rationale:** Avoids downloading ~150 MB of duplicate browser binaries while enabling deterministic full-stack E2E teardown on Windows.

## ADR-007: Honest Codex CLI Attribution on Auth/Provider Block
- **Decision:** Record the exact observed `codex review` CLI failures (`401 invalid_refresh_token` and `Model provider omniroute not found`) inside `evidence/codex/` and label Antigravity work accurately rather than simulating Codex output.
- **Rationale:** Upholds Rule 2 (No False Promises), Rule 8 (Evidence Before Success), and Rule 9 (Honest Uncertainty).

## ADR-008: Prism Observatory System Using Lazy `three` + `motion` Over Google Stitch Boilerplate
- **Decision:** Replace the generic blue Stitch wrapper (`StitchUi.tsx`, `stitch.css`) with a bespoke **Prism Observatory** design system (`prism-tokens.css`, `ObservatoryUi.tsx`), orchestrated with `motion` (`MIT`) and a lazy-loaded `three` (`MIT`) octahedron scene (`PrismCoreCanvas.tsx`) with a pure CSS 3D fallback.
- **Rationale:** Real GitHub research showed `DavidHDev/react-bits` carries `MIT + Commons Clause v1.0`, `greensock/GSAP` is non-MIT, and `@react-three/fiber@9.8.1` requires React 19 (`react@18.3.1` installed). Using `three` + `motion` preserves MIT licensing, React 18 compatibility, manual chunk splitting (`three-core` lazy chunk), and `prefers-reduced-motion` safety. Google Stitch MCP remains strictly a secondary audit helper (`Rule 3F`).

## ADR-009: Radical Pivot to Light-First Kinetic Signal Studio & 5-Node 3D Signal Network
- **Decision:** Reject and supersede ADR-008's dark-navy/violet Prism Observatory shell in favor of **Kinetic Signal Studio** (`feat/kinetic-signal-studio`), anchored on a Warm Ivory (`#FFF7EC`) light-first canvas with Tangerine/Coral/Hot Pink/Acid Lime/Teal/Marigold semantic accents, a floating top studio command dock, 8 individually tailored page layouts, an independently styled Dark Studio theme (`#1A131D`), and a lazy-loaded interactive 5-module Three.js Signal Network (`SignalNetworkCanvas.tsx`).
- **Rationale:** Directly resolves user rejection of conventional dark SaaS dashboard chrome, small rotating octahedron decoration, and repetitive card templates while preserving 100% of verified FastAPI/SQLite Modules A–E backend functionality and API contracts.

