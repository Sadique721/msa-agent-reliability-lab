# UI/UX Baseline Audit (`UI_UX_BASELINE_AUDIT.md`)

**Audit Timestamp:** 2026-12-08  
**Branch & Working Tree:** `main` (`ac1a568`), clean working tree (`git status -s` empty).  
**Host Telemetry:** `15.4 GB` total RAM, **`3.09 GB` available RAM** during baseline check.

## 1. Fresh Baseline Test Results
- `python -m pytest backend/tests -q`: **22 passed in 1.85s** (`VERIFIED`)
- `npm --prefix frontend run test:run`: **4 passed in 2.60s** (`VERIFIED`)
- Existing E2E baseline screenshots: `8` PNGs in `evidence/screenshots/` (`01-overview-real-empty.png` through `08-settings.png`).

## 2. Existing Architecture & Inventory
- **Stack:** React `18.3.1`, TypeScript `5.7.2`, Vite `6.4.6` (`package.json` includes `lucide-react ^0.468.0`, `@testing-library/react`, `vitest`, `jsdom`).
- **Routing / State:** Single-shell tab navigation inside [App.tsx](file:///D:/GitHub/MSA%20Agent%20Reliability%20Lab/frontend/src/App.tsx) managing `NavTab` across **8 implemented views**:
  1. `Overview` ([OverviewPage.tsx](file:///D:/GitHub/MSA%20Agent%20Reliability%20Lab/frontend/src/pages/OverviewPage.tsx))
  2. `Feasibility Lab` ([FeasibilityPage.tsx](file:///D:/GitHub/MSA%20Agent%20Reliability%20Lab/frontend/src/pages/FeasibilityPage.tsx))
  3. `Loop Monitor` ([LoopMonitorPage.tsx](file:///D:/GitHub/MSA%20Agent%20Reliability%20Lab/frontend/src/pages/LoopMonitorPage.tsx))
  4. `Instruction Vault` ([InstructionVaultPage.tsx](file:///D:/GitHub/MSA%20Agent%20Reliability%20Lab/frontend/src/pages/InstructionVaultPage.tsx))
  5. `Evaluation Studio` ([EvaluationStudioPage.tsx](file:///D:/GitHub/MSA%20Agent%20Reliability%20Lab/frontend/src/pages/EvaluationStudioPage.tsx))
  6. `Execution History` ([ExecutionHistoryPage.tsx](file:///D:/GitHub/MSA%20Agent%20Reliability%20Lab/frontend/src/pages/ExecutionHistoryPage.tsx))
  7. `Evidence Center` ([EvidenceCenterPage.tsx](file:///D:/GitHub/MSA%20Agent%20Reliability%20Lab/frontend/src/pages/EvidenceCenterPage.tsx))
  8. `Settings` ([SettingsPage.tsx](file:///D:/GitHub/MSA%20Agent%20Reliability%20Lab/frontend/src/pages/SettingsPage.tsx))
- **Styling:** Single stylesheet [stitch.css](file:///D:/GitHub/MSA%20Agent%20Reliability%20Lab/frontend/src/styles/stitch.css) (~365 lines) + inline React `style` objects + 4 wrapper primitives in [StitchUi.tsx](file:///D:/GitHub/MSA%20Agent%20Reliability%20Lab/frontend/src/components/StitchUi.tsx).

## 3. Honest Critique of Baseline UI/UX (Why Redesign Is Required)
1. **Generic Stitch Blue-Dark Look:** Uses `#0b0f19` + `#38bdf8` cyan-blue exclusively for primary navigation, buttons, and accents—indistinguishable from a boilerplate admin panel.
2. **Flat Cards & Static Hierarchy:** No depth layering, no interactive 3D/observatory centerpiece, zero page transitions, zero telemetry timelines or radial charts (only flat horizontal bars).
3. **Unstructured Navigation & Header:** Flat 8-button sidebar without grouping, collapse toggle, command launcher, theme toggle (dark-only), or contextual page header/breadcrumbs.
4. **Heavy Inline Styles:** Pages rely on scattered inline `style={{ ... }}` blocks rather than a cohesive design-system component library (e.g., missing `ConfirmationDialog`, `Timeline`, `EvaluationChart`, `Toast`, `LoadingState`, `ResponsiveDataTable`).
5. **Weak Interactive Feedback:** Destructive actions (`Disable`, `Purge`) lack accessible modal confirmations; `Loop Monitor` steps aren't visualized as an interactive state timeline; `Evaluation Studio` lacks visual distinction beyond a text card for `NOT_RUN` LLM scores.
