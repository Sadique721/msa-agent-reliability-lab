# UI/UX Implementation Architecture — Prism Observatory

**Project:** MSA Agent Reliability Lab  
**Theme Identity:** Prism Observatory (Cosmic Obsidian Dark + Crisp Prism Light)  
**Target Environment:** Local-first Windows 11 laptop (`15.4 GB` total RAM, Ryzen 5 5600H), React 18 + Vite 6 + TypeScript

---

## 1. Visual System & Anti-Default-Blue Identity
Replaced the uniform blue dark palette and flat Stitch wrapper cards with the **Prism Observatory** semantic spectrum in `frontend/src/styles/prism-tokens.css`:

| Role | Dark Observatory (`data-theme="dark"`) | Light Prism (`data-theme="light"`) | Semantic Usage |
| :--- | :--- | :--- | :--- |
| Canvas Background | `#0B0D17` | `#F6F5FB` | Primary viewport canvas with restrained violet/teal/coral atmospheric wash |
| Glass Surface | `rgba(20, 24, 43, 0.78)` (`backdrop-filter: blur(14px)`) | `rgba(255, 255, 255, 0.88)` | Translucent layered panels with top highlight hairline |
| Elevated Surface | `#1D2340` | `#ECE9F8` | Buttons, selected pills, secondary containers |
| Primary Text | `#F5F3FF` (**17.66:1** vs `#0B0D17`) | `#14182B` (**16.21:1** vs `#F6F5FB`) | Headings, KPI numerals, primary content |
| Secondary Text | `#A9B0C7` | `#4A516B` | Subtitles, metadata, descriptions |
| Signature Accent Gradient | `#A78BFA -> #37D9EB -> #35D6B4` (`#0B0D17` CTA text) | `#6D4AFF -> #0891B2 -> #059669` (`#FFFFFF` CTA text) | Primary actions, brand monogram, prism accents |
| Status Spectrum | Violet (`#A78BFA`), Teal (`#35D6B4`), Cyan (`#37D9EB`), Amber (`#FFC66D`), Coral (`#FF7A90`) | Contrast-tuned deeper jewel variants (`#6D4AFF`, `#059669`, `#0891B2`, `#B45309`, `#DC2626`) | Module badges, health states, conflict/loop alerts, DEMO warning markers |

## 2. Typography Stack
- **Display & Headings:** `Outfit` (loaded via `frontend/index.html`, clean fallback to system geometric sans when offline).
- **UI Body Copy:** `Inter` (`line-height: 1.55`).
- **Telemetry, Hashes & Versions:** `JetBrains Mono` (`.mono`, `v1`/`v2`/`v3`, SQLite timestamps, state hashes, action signatures).

## 3. Selective 3D & Motion Architecture
- **Lazy Three.js Core (`frontend/src/components/PrismCoreCanvas.tsx` + `PrismHeroObservatory.tsx`):**
  - Uses `React.lazy` and Vite `manualChunks` (`three-core` separated cleanly from the main `74.8 kB` transfer app shell).
  - Renders a faceted geometric octahedron with glowing cyan edge geometry and dual orbital verification rings inside `.prism-3d-stage` (`powerPreference: "low-power"`, pixel ratio capped at `2`).
  - Tracks container geometry via `ResizeObserver` + `window.resize` using `renderer.setSize(w, h, false)` so resizing across `1920px -> 360px` keeps the 3D object centered inside `.prism-3d-stage`.
  - Automatically falls back to a pure CSS 3D isometric prism cube (`CSS 3D CORE` badge) when `prefers-reduced-motion: reduce` is enabled or WebGL initialization fails.
- **Orchestrated UI Transitions (`motion` v15.0.1 MIT):**
  - Wrapped root shell in `<MotionConfig reducedMotion="user">` (`frontend/src/components/AppShell.tsx`).
  - Shared `layoutId="prism-active-nav"` active rail highlight across sidebar navigation items.
  - Smooth view entrance (`opacity` + subtle `6px` vertical ease), `SpectrumBarGauge` animated fills, `ToastBanner` (`AnimatePresence`), and crisp `ConfirmationDialog` backdrop transitions (`140ms`).

## 4. Redesigned 8-View Component Map
1. **`AppShell.tsx`**: Sticky translucent topbar (`Ctrl+K` Quick Command Palette trigger, Dark/Light theme switcher, isolated `REAL` / `DEMO` dataset toggle), grouped collapsible sidebar (`Observatory`, `Guardrails & Governance`, `Verification & Audit`, `System`), mobile off-canvas drawer with `.obs-drawer-backdrop`, keyboard skip-link (`Skip to observatory workspace`), and WAI-ARIA dialog focus restoration.
2. **`ObservatoryUi.tsx`**: Unified primitives (`StatusBadge`, `TrustTierBadge`, `PageHeader`, `MetricCard` with top spectrum accent line, `EvidenceCard`, `SpectrumBarGauge`, `EvaluationRadialChart` SVG ring, `EmptyState`, `LoadingState`, `ErrorState`, `ToastBanner`, `ConfirmationDialog`, `ResponsiveDataTable`). Legacy `StitchUi.tsx` and `stitch.css` were removed.
3. **`OverviewPage.tsx`**: Hero Observatory featuring live `PrismHeroObservatory`, real SQLite-backed 6 KPI `MetricCard`s, `EvaluationRadialChart`, `SpectrumBarGauge` telemetry ratios, `Feasibility Decisions Breakdown`, and strict empty `REAL` onboarding state.
4. **`FeasibilityPage.tsx`**: Interactive constraint form with 4 quick presets (`Impossible`, `1-Day Deadline`, `Unclear`, `Difficult Valid`), 10-field color-coded verdict dossier with explicit empty-list states, and selectable past assessment pills (`btn-selected`).
5. **`LoopMonitorPage.tsx`**: Guardrail configurator, 3 instant scenario simulators (Repeated Loop, Legitimate Pagination, Unverified Claim), expandable visual step-by-step `.timeline-list` inspection showing action signatures/cursors/state hashes, and Human Approval gate controls.
6. **`InstructionVaultPage.tsx`**: Registration form, visual 6-tier deterministic Precedence Hierarchy (`1. SECURITY` -> `6. PREFERENCE`), Honest Memory Guarantee (`STORED_ONLY_NOT_SUPPLIED` vs `SUPPLIED_TO_MODEL`), equal-priority Conflict Resolver workbench, filterable Instruction Ledger, expandable Immutable Version History timeline, and `ConfirmationDialog` gating Disable actions.
7. **`EvaluationStudioPage.tsx`**: Suite runner (Repeats `1-5`, baseline selector, opt-in Ollama HTTP Judge toggle kept `false` by default), isolated `EvaluationRadialChart` + metric bars (`Deterministic`) vs explicit `NOT RUN` panel (`LLM-Judged`), searchable/filterable (`ALL` / `PASS` / `FAIL`) scenario evidence table, and 12-case Scenario Catalog.
8. **`ExecutionHistoryPage.tsx`**: Cross-module filterable ledger (`ALL`, `TRACES`, `FEASIBILITY`, `EVALUATIONS`) with instant substring search across traces, feasibility gates, and benchmark runs.
9. **`EvidenceCenterPage.tsx`**: Trust verification semantics legend, secret-scrubbed JSON / Markdown / CSV downloads, Audit Event Ledger filterable by module, and typed `CONFIRM_DELETE_DATASET` `ConfirmationDialog` purge guard.
10. **`SettingsPage.tsx`**: Dark Obsidian / Light Prism contrast toggle, isolated `REAL` / `DEMO` controls, Ollama HTTP endpoint configuration probe readout, and explicit Engineering Honesty Boundaries panel.
