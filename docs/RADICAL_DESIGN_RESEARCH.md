# Radical UI/UX Design Research — Real Product Interfaces (`RADICAL_DESIGN_RESEARCH.md`)

**Research Date:** 2026-12-08  
**Branch:** `feat/kinetic-signal-studio` (branched cleanly from verified commit `c0c4f2c`)  
**Existing Motion/3D Stack Inspected:** `motion@15.0.1` (`MIT`), `three@0.187.0` (`MIT`), `@types/three@0.187.0` (`MIT`), `lucide-react@0.468.0` (`ISC`) — no extra packages installed.

---

## 1. Real Product & Open-Source Interface Studies

Inspected the official GitHub repositories and live web interfaces (`trigger.dev`, `dub.co`, `plane.so`, `posthog.com`, `formbricks.com`) to evaluate genuine typography, colour systems, composition, and developer ergonomics instead of generic admin templates.

### A. `PostHog/posthog` (`41.4k` stars, `3.8k` forks) — `https://posthog.com`
- **Observed Aesthetic & Colour Direction:** Deliberately breaks away from sterile SaaS dark-blue templates by anchoring its default light aesthetic on warm sage-linen cream (`#EEEFE9`) and deep ink (`#151515`), contrasted with bold warm amber/orange calls to action (`#F7A501`) and crisp editorial hairlines.
- **Observed UX & Composition Patterns:**
  - Traces real multi-step operational pipelines sequentially (Ad click -> Funnel -> Stripe -> GitHub commit), tying data metrics to concrete causal events.
  - Explicit transparency banners marking illustrative / sample datasets distinctly from live workspace telemetry.
  - High editorial legibility using structural sans/monospace pairs alongside bold rounded/editorial headings with tight negative letter spacing.
- **Synthesized Pattern for Kinetic Signal Studio:** Adopt a bright warm-ivory default canvas (`#FFF7EC`) + deep ink (`#211A24`) + bold vibrant accents (`#FF702E`, `#00B89C`, `#FFC845`) and editorial causal story bands while maintaining strict `REAL` vs `DEMO` dataset clarity.

### B. `dubinc/dub` (`25.3k` stars, `3.4k` forks) — `https://dub.co`
- **Observed Aesthetic & Composition Patterns:** Tight editorial headings paired with dense high-craft data rows and **embedded live visual widgets** (such as custom QR studio previews alongside tabular link domains, live customer journey feed chains, and inline conversion micro-metrics).
- **Interactive Craft:** Crisp keyboard command menus (`Cmd+K`), copy-ready mono badges, clear domain verification progressions (`Verified` vs `Pending`), and instant-scanning tabular rhythm without bulky card boxes wrapping every row.
- **Synthesized Pattern for Kinetic Signal Studio:** Put interactive live signal previews, inline visual gauges/pills, and compact ledger tables inside Execution History and Evidence Center instead of generic repeating outer card wrappers.

### C. `triggerdotdev/trigger.dev` (`16.9k` stars, `1.6k` forks) — `https://trigger.dev`
- **Observed Aesthetic & Composition Patterns:** Durable AI agent runtime UI structured around **waterfall run timelines**, nested span inspection, live stream status pilling (`RUNNING`, `COMPLETED`, `FAILED`, `WAITING`), and first-class `needsApproval: true` Human-in-the-Loop pauses.
- **Interactive Craft:** Selecting any step span exposes payload inputs, error traces, retry history, and state transitions directly without context switching.
- **Synthesized Pattern for Kinetic Signal Studio:** Rebuild **Module B — Loop Monitor** as a horizontal & expandable waterfall signal-pathway stage showing live repeat detection, advancing pagination cursors vs stuck cycles, and click-to-inspect step traces + HITL approval docks.

### D. `makeplane/plane` (`63.9k` stars, `6.7k` forks) — `https://plane.so`
- **Observed Aesthetic & Composition Patterns:** Dedicated `@makeplane/propel` design tokens, structured workflow strips (`WEEK 1 -> WEEK 2 -> WEEK 3`), instant view switchers (`Board / Spreadsheet / List / Gantt`), and minimal distraction top/view chrome that lets dense work items breathe horizontally.
- **Synthesized Pattern for Kinetic Signal Studio:** Replace the rigid left-sidebar SaaS shell with an airy **Studio Command Header + View Mode Switchers** (`Matrix / Pipeline / Workbench / Catalog`) tailored uniquely to each module.

### E. `formbricks/formbricks` (`13.3k` stars, `2.7k` forks) — `https://formbricks.com`
- **Observed Aesthetic & Composition Patterns:** Visual conditional flow builders paired with side-by-side **Live Reasoning & Preview Canvases**, plus editorial comparison columns highlighting concrete "Before vs After / What Changes" trust assurances.
- **Synthesized Pattern for Kinetic Signal Studio:** Transform **Module A — Feasibility Gate** into a live 3-step visual Reasoning Workbench (Input & Constraints -> Deterministic Classification Matrix -> Color-Coded Verdict Dossier separating Facts, Assumptions, and Risks) and **Module C — Instruction Vault** into an interactive Precedence Pyramid & Conflict Split Workbench.

---

## 2. Anti-Patterns Rejected From Previous Attempt
1. `#0B0D17` dark navy + `#A78BFA` violet + `#37D9EB` cyan palette (rejected per user feedback — reads as conventional AI dark SaaS).
2. Left fixed 272px sidebar + uniform rectangular glassmorphism cards repeated across all 8 tabs.
3. Tiny floating spinning octahedron with two simple torus rings unrelated to the 5 actual reliability modules.
4. Generic `opacity: 0 -> 1` mount fades presented as motion design.
5. Reversed dark/light mode sharing identical boilerplate layout.
