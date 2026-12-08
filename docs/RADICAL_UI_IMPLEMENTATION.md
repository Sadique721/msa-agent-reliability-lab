# Radical UI Implementation — Kinetic Signal Studio (`RADICAL_UI_IMPLEMENTATION.md`)

**Branch:** `feat/kinetic-signal-studio` (created cleanly from verified commit `c0c4f2c`)  
**Default Mode:** Light-First Warm Ivory Studio (`data-theme="light"`)  
**Secondary Curated Theme:** Midnight Plum Dark Studio (`data-theme="dark"`) — independently crafted aesthetic, not dark navy/blue and not inverted CSS

---

## 1. Visual System & Colour Architecture (`frontend/src/styles/kinetic-studio.css`)

Replaced the dark navy + violet/cyan Prism Observatory theme (`prism-tokens.css` removed) with a tactile editorial colour vocabulary:

| Role | Warm Ivory Default (`data-theme="light"`) | Midnight Plum Dark Studio (`data-theme="dark"`) | Engineering Usage |
| :--- | :--- | :--- | :--- |
| Primary Canvas | `#FFF7EC` (computed `rgb(255, 247, 236)`) | `#1A131D` (computed `rgb(26, 19, 29)`) | Workspace background with warm radial wash |
| Ink / Foreground | `#211A24` (`15.97:1` contrast) | `#FFF7EC` (`17.12:1` contrast) | Headings, numerals, `2px` architectural borders & drop shadows |
| Tangerine | `#FF702E` (`#FFE5D6` surface tint) | `#FF7A3D` | Module A Feasibility Intelligence, focus rings, primary stage CTA |
| Electric Coral | `#FF496C` (`#FFE1E8` surface tint) | `#FF5677` | Module B Loop Halts, failure triggers, serif headline emphasis |
| Hot Pink | `#E94B9B` (`#FDE1F0` surface tint) | `#F059A7` | Module E Provenance Ledger, isolated LLM `NOT RUN` surface |
| Acid Lime | `#D9F65B` (`#EFFAC0` surface tint) | `#DDF864` | Module D Benchmarks, active pill selection, `12/12` pass cells |
| Teal | `#00B89C` (`#D3F7EF` surface tint) | `#11CAA8` | Verified proofs, `REAL` workspace indicators, `BenchmarkRingChart` |
| Marigold | `#FFC845` (`#FFF0C2` surface tint) | `#FFD057` | Module C Instruction Vault, `DEMO` banners, version history nodes |

---

## 2. Typography Stack (`frontend/index.html`)
- **Geometric Display Headlines:** `Syne` (`700` / `800`, `-0.03em` to `-0.04em` tight tracking)
- **Editorial Contrast Accents:** `Instrument Serif` italic emphasis (`Measure Signal Behaviour.`)
- **UI Body Legibility:** `Plus Jakarta Sans` (`1.52` line height)
- **Telemetry, Timestamps & Hashes:** `JetBrains Mono` (`.mono`)

---

## 3. Meaningful 3D Experience: Interactive AI Reliability Signal Network
Implemented in [`frontend/src/components/SignalNetworkCanvas.tsx`](../frontend/src/components/SignalNetworkCanvas.tsx), [`signalNodes.ts`](../frontend/src/components/signalNodes.ts), and lazy-loaded wrapper [`SignalNetworkStage.tsx`](../frontend/src/components/SignalNetworkStage.tsx):

- **All 5 Core Modules Connected Spatially:**
  - `Node 0` (`#FF702E` Tangerine): Feasibility Gate (`total_feasibility_assessments`)
  - `Node 1` (`#FF496C` Coral): Loop Detection (`detected_loops` + `unverified_completion_claims`)
  - `Node 2` (`#FFC845` / `#FF496C`): Instruction Vault (`active_instructions`, conflicts alter node tint)
  - `Node 3` (`#D9F65B` Acid Lime): Evaluation Engine (`passed_tests` / `total_cases`)
  - `Node 4` (`#00B89C` Teal): Evidence Center (`total_execution_runs` + isolation check)
- **3D Mechanics & Choreography:** Central wireframe `IcosahedronGeometry` + pulsing `OctahedronGeometry` hub linked to 5 module octahedrons + orbital `TorusGeometry` rings via Bezier `TubeGeometry` signal conduits, continuous Acid Lime data-packet spheres, pointer-reactive camera parallax, Three.js `Raycaster` click selection + camera focus easing toward the selected module node, plus live HUD readout (`NODE TELEMETRY // ...`).
- **Performance & Accessibility Guards:** Separate `React.lazy` chunk (`SignalNetworkCanvas` `3.02 kB` gzip + `three-core` `134.91 kB` gzip), `powerPreference: "low-power"`, `requestAnimationFrame` auto-paused when `document.hidden === true`, `ResizeObserver` aspect syncing (`setSize(w, h, false)`), full GPU resource disposal on unmount, explicit `WebGLRenderingContext` check, and interactive `SVG SIGNAL TOPOLOGY` diagram under `prefers-reduced-motion: reduce`.

---

## 4. Studio Navigation & 8 Bespoke Page Architecture
Replaced the conventional left sidebar + top bar wrapper (`ObservatoryUi.tsx` and `PrismCoreCanvas.tsx` removed) with a floating top **Studio Command Dock** ([`AppShell.tsx`](../frontend/src/components/AppShell.tsx)) featuring shared spring `layoutId="kss-nav-pill"` capsule highlight, `Ctrl+K` Command Palette with focus restoration, mobile drawer `< 1280px`, and `REAL`/`DEMO` split toggle:

1. **`Overview` (`OverviewPage.tsx`):** Full-width interactive **3D Signal Network Stage**, clickable 5-module color-tinted Portal Deck, editorial `REAL`/`DEMO` standing-by broadsheet, animated `BenchmarkRingChart`, `SignalBarGauge`, and proportional chromatic Feasibility distribution bar.
2. **`Feasibility Lab` (`FeasibilityPage.tsx`):** Tangerine 3-stage pipeline header (`Stage 01 -> 02 -> 03`), quick presets, 38/62 asymmetric constraint analyzer paired with verdict-tinted dossier + side-by-side Teal Facts vs Marigold Assumptions tension columns + horizontal filmstrip history.
3. **`Loop Monitor` (`LoopMonitorPage.tsx`):** Coral threshold bounds strip, 3 scenario simulators, and Trigger.dev-inspired split waterfall workbench (clickable run index left, connected vertical step pathway right with `cursor=...` badges, `state_hash` diffs, loop alerts, and HITL approval dock).
4. **`Instruction Vault` (`InstructionVaultPage.tsx`):** Visual 6-tier stacked Precedence Pyramid (`TIER 01 // SECURITY` down to `TIER 06 // PREFERENCE`), Teal `STORED_ONLY_NOT_SUPPLIED` vs `SUPPLIED_TO_MODEL` guarantee box, equal-priority conflict duel arena, filterable ledger table, and immutable version waterfall (`v1 -> v2 -> v3`) + `ConfirmationDialog` disable guard.
5. **`Evaluation Studio` (`EvaluationStudioPage.tsx`):** Acid Lime runner strip, `12-SCENARIO OUTCOME MATRIX` heatmap grid (`REL-01`–`REL-12`), animated ring chart + ratio gauges, strictly separated Hot Pink `NOT RUN` LLM-Judged isolation card, and filterable scenario ledger.
6. **`Execution History` (`ExecutionHistoryPage.tsx`):** Teal multi-stream ledger switcher (`ALL`, `TRACES`, `FEASIBILITY`, `EVALUATIONS`) with instant keyword search across all three modules.
7. **`Evidence Center` (`EvidenceCenterPage.tsx`):** Hot Pink module masthead, three oversized tactile format export plates (`JSON`, `MARKDOWN`, `CSV`), Trust Semantics legend, filterable audit ledger, and phrase-gated purge modal (`CONFIRM_DELETE_DATASET`).
8. **`Settings` (`SettingsPage.tsx`):** Interactive visual swatch theme gallery (**Warm Ivory Studio** vs **Midnight Plum Dark Studio**), `REAL`/`DEMO` isolation sandbox buttons, live Ollama endpoint probe panel, and explicit honesty boundaries manifesto.
