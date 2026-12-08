# Changelog

All notable changes to **MSA Agent Reliability Lab** are documented in this file.

## [0.3.0] - 2026-12-08
### Changed
- **Radical UI/UX Transformation — Kinetic Signal Studio:** Replaced the dark Prism Observatory dashboard (`ObservatoryUi.tsx`, `PrismCoreCanvas.tsx`, `prism-tokens.css` removed) with a warm ivory (`#FFF7EC`) light-first expressive studio architecture (`kinetic-studio.css`, floating top dock in `AppShell.tsx`, `StudioUi.tsx`), plus a distinctly crafted Midnight Plum (`#1A131D`) Dark Studio theme.
- **Interactive 5-Module 3D Signal Network:** Replaced the small rotating octahedron with [SignalNetworkCanvas.tsx](frontend/src/components/SignalNetworkCanvas.tsx) connecting Feasibility, Loop Guard, Instruction Vault, Evaluation Engine, and Evidence Center via curved Bezier conduits, travelling signal packets, pointer parallax, raycasted node focusing, and reduced-motion SVG topology fallback.
- **Non-Repetitive Layouts Across All 8 Pages:** Customized every route (`Overview`, 3-stage `Feasibility Gate`, split-waterfall `Loop Monitor`, stacked precedence pyramid `Instruction Vault`, 12-tile outcome matrix `Evaluation Studio`, unified `Execution History`, export-plate `Evidence Center`, swatch-preview `Settings`).

### Added
- **Enterprise Documentation & Challenge Governance Pack:** Upgraded [README.md](README.md) and [AGENTS.md](AGENTS.md) with Mermaid diagrams, Build with Codex 8-stage provenance and rubric mapping, Local & Online OmniRoute + MSA Ecosystem specs, `.gemini` agent/skill/MCP registry (`273`/`275`/`7`), and `ashishpatel26/500-AI-Agents-Projects` framework reference integration.
- **Design Exploration & Dual Review Evidence Pack:** Added 3 standalone concepts in `frontend/design-explorations/`, [RADICAL_DESIGN_RESEARCH.md](docs/RADICAL_DESIGN_RESEARCH.md), [RADICAL_DESIGN_CONCEPTS.md](docs/RADICAL_DESIGN_CONCEPTS.md), [RADICAL_UI_IMPLEMENTATION.md](docs/RADICAL_UI_IMPLEMENTATION.md), [RADICAL_UI_VERIFICATION.md](docs/RADICAL_UI_VERIFICATION.md), [RADICAL_UI_LIMITATIONS.md](docs/RADICAL_UI_LIMITATIONS.md), and 22 PNG screenshots under `evidence/ui-ux-radical/`.

## [0.2.0] - 2026-12-08
### Changed
- **Prism Observatory Visual Transformation:** Replaced `StitchUi.tsx` and `stitch.css` with [prism-tokens.css](frontend/src/styles/prism-tokens.css), [ObservatoryUi.tsx](frontend/src/components/ObservatoryUi.tsx), [PrismCoreCanvas.tsx](frontend/src/components/PrismCoreCanvas.tsx), and [PrismHeroObservatory.tsx](frontend/src/components/PrismHeroObservatory.tsx).
- **8-View Dashboard Upgrade:** Redesigned [AppShell.tsx](frontend/src/components/AppShell.tsx) (`Ctrl+K` Quick Navigation Command Palette, collapsible grouped sidebar, mobile drawer + backdrop, skip-link, Light/Dark themes) and all 8 functional pages (`Overview`, `Feasibility Lab`, `Loop Monitor` step timeline, `Instruction Vault`, `Evaluation Studio`, `Execution History`, `Evidence Center`, `Settings`).
- **Selective Motion & Lazy 3D:** Added `motion` (`MIT`) animations inside `<MotionConfig reducedMotion="user">` and lazy-loaded Three.js (`MIT`) prism core with automatic `prefers-reduced-motion` CSS 3D cube fallback and `ResizeObserver` responsiveness.

### Added
- **UI/UX Audit, Verification & Evidence Pack:** Added [UI_UX_BASELINE_AUDIT.md](docs/UI_UX_BASELINE_AUDIT.md), [UI_UX_RESEARCH_AND_DECISIONS.md](docs/UI_UX_RESEARCH_AND_DECISIONS.md), [UI_UX_IMPLEMENTATION.md](docs/UI_UX_IMPLEMENTATION.md), [UI_UX_VERIFICATION_REPORT.md](docs/UI_UX_VERIFICATION_REPORT.md), [UI_UX_SCORECARD.md](docs/UI_UX_SCORECARD.md), [run_uiux_verification.py](scripts/run_uiux_verification.py), and 17 Chromium verification screenshots in `evidence/ui-ux/`.

## [0.1.0] - 2026-12-08
### Added
- **Repository & Governance:** Added `AGENTS.md`, `README.md`, `LICENSE`, `SECURITY.md`, `CONTRIBUTING.md`, `.env.example`, `pyproject.toml`, and complete `docs/` specifications.
- **Module A (Feasibility Gate):** Deterministic 5-decision / 10-field evaluator distinguishing facts, assumptions, estimates, negative constraints, impossible promises, deadlines, security risks, and active Vault conflicts.
- **Module B (Loop & Progress Detector):** Configurable step/retry/no-progress/timeout bounds, context-aware cursor pagination/polling exceptions, recovery reports, unverified completion detection, and human approval gate.
- **Module C (Persistent Instruction Vault):** SQLite WAL + checksummed SQL migrations (`001`, `002`), version history, restore, duplicate & equal-priority conflict flagging (`CONFLICTED`), deterministic precedence resolver, and `STORED_ONLY` vs `SUPPLIED_TO_MODEL` tracking.
- **Module D (Evaluation Engine):** 12-category reproducible YAML suite (`core_scenarios.yaml`), baseline comparison, deterministic vs optional LLM-judged score separation, and `OllamaHttpProvider` / `DeterministicOfflineProvider`.
- **Module E (Evidence Center & Demo Mode):** Secret-scrubbed JSON/Markdown/CSV exports, confirmation-gated purge, isolated `DEMO` dataset seeder, and real database-backed Overview metrics.
- **Frontend Dashboard:** 8-page Google Stitch v1.0 React + TypeScript + Vite SPA with `DEMO` vs `REAL` isolation banner.
- **Verification & Automation:** 22 Pytest tests (`93%` coverage), 4 Vitest component tests, Playwright full-stack E2E verifier + 8 screenshots, GitHub Actions CI + scheduled regression workflows, and `evidence/codex/` pack.
