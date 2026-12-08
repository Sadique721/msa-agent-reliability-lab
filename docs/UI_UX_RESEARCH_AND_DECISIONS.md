# UI/UX GitHub Design Research & Architecture Decisions (`UI_UX_RESEARCH_AND_DECISIONS.md`)

**Verification Date:** 2026-12-08  
**Target Stack:** React `18.3.1`, TypeScript `5.7.2`, Vite `6.4.6` (`3.09 GB` free RAM on Windows 11 laptop).

---

## 1. Priority GitHub Repositories Evaluated

All metrics, commit dates, peer dependencies, and actual license files below were fetched directly from `api.github.com` on **2026-12-08**.

| Repository | Stars / Forks | Open Issues | Last Push | Verified Actual License | Compatibility & Integration Analysis | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| [motiondivision/motion](https://github.com/motiondivision/motion) | `36,196` / `1,688` | `11` | `2026-12-08` | **MIT** (`packages/motion/package.json`) | `motion@15.0.1` explicitly supports `react: "^18.0.0 \|\| ^19.0.0"`. Built-in `useReducedMotion`, `AnimatePresence`, `LazyMotion`, spring transitions, TypeScript types. | **SELECTED** (`motion` runtime dependency) |
| [pmndrs/react-three-fiber](https://github.com/pmndrs/react-three-fiber) | `34,208` / `2,173` | `10` | `2026-12-06` | **MIT** | `v9.8.1` (`packages/fiber/package.json`) requires `react >=19 <19.4` — **incompatible** with project's `react@18.3.1` without downgrading to legacy v8. | **REJECTED** (Use lazy-loaded MIT `three` directly with zero React-version reconciler risk) |
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | `120,640` / `37,189` | `416` | `2026-12-08` | **MIT** (`three` npm) | Pure TypeScript-typed WebGL engine (`@types/three`) works cleanly inside a lazy-loaded React ref canvas (`React.lazy`) with explicit `dispose()` cleanup and CSS 3D fallback when WebGL is disabled or `prefers-reduced-motion` is active. | **SELECTED** (`three` + `@types/three`, strictly lazy-loaded on Overview only) |
| [magicuidesign/magicui](https://github.com/magicuidesign/magicui) | `24,081` / `1,351` | `13` | `2026-12-07` | **MIT** | Copy-paste component registry written for Next.js + Tailwind CSS. | **PATTERNS ADAPTED** (Zero extra dependency; inspired animated border-beam & metric highlight styles natively in CSS + `motion`) |
| [ibelick/motion-primitives](https://github.com/ibelick/motion-primitives) | `7,145` / `330` | `35` | `2026-09-28` | **MIT** | Copy-paste primitives built for Next.js + Tailwind v4 + Radix UI (`motion`). | **PATTERNS ADAPTED** (Zero extra dependency; inspired spring-animated sliding navigation pills via `motion` `layoutId`) |
| [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | `130,210` / `11,521` | `1,737` | `2026-12-07` | **MIT** | Composable accessible UI primitives (`@radix-ui` + Tailwind). | **PATTERNS ADAPTED** (Zero Radix/Tailwind rewrite; implemented WAI-ARIA `ConfirmationDialog`, `CommandPalette`, `Toast`, `ResponsiveDataTable` directly in accessible semantic React + CSS tokens) |
| [DavidHDev/react-bits](https://github.com/DavidHDev/react-bits) | `53,741` / `2,736` | `3` | `2026-12-06` | **MIT + Commons Clause v1.0** (`LICENSE.md` verified via GitHub API) | Restricts redistributing standalone components/bundles; many snippets pull GSAP or OGL/Tailwind. | **REJECTED** (Non-OSI Commons Clause + avoids multi-engine bloat) |
| [greensock/GSAP](https://github.com/greensock/GSAP) | `32,002` / `2,546` | `12` | `2026-11-04` | **Standard "No Charge" GSAP License** (`package.json`, non-OSI custom license) | Would duplicate `motion` for dashboard transitions and add custom license terms. | **REJECTED** |
| [darkroomengineering/lenis](https://github.com/darkroomengineering/lenis) | `17,696` / `834` | `21` | `2026-12-03` | **MIT** | Smooth scroll hijacking suited to storytelling landing sites, degrades table/keyboard scroll ergonomics in data-heavy engineering apps. | **REJECTED** |

---

## 2. Google Stitch Critique & Improvement Plan

- **Inspected Stitch MCP:** `stitch_get_design_tokens`, `stitch_generate_component`, `stitch_audit_ui`.
- **What Was Rejected:** Stitch's default dark palette (`#0b0f19` + `#38bdf8`) produced a repetitive blue-on-navy admin look with flat cards and static layout.
- **Improved Visual Direction — PRISM OBSERVATORY:**
  - **Primary Obsidian Canvas:** `#0B0D17` (dark) / `#F6F5FB` (complementary light mode)
  - **Surfaces:** `#14182B` primary, `#1D2340` elevated, translucent glass layers with calibrated specular edge borders
  - **Semantic Multi-Spectrum Palette (Non-Blue-Dominant):**
    - **Prism Violet (`#A78BFA`):** Primary AI intelligence & active navigation identity
    - **Verification Teal (`#35D6B4`):** Verified passing gates, deterministic proof, supplied instructions
    - **Electric Cyan (`#37D9EB`):** Live data telemetry & active step flow
    - **Amber Caution (`#FFC66D`):** Warnings, pending approval, isolated `DEMO` dataset markers
    - **Coral Breaker (`#FF7A90`):** Halted loops, infeasible blockers, conflicts, failed checks
    - **Supporting Indigo (`#668CFF`):** Secondary chart series only
  - **Typography:** `Outfit` display headings, `Inter` UI body, `JetBrains Mono` hashes/metrics/IDs.

---

## 3. Dependency Additions Justified
1. **`motion` (`MIT`):** Single unified declarative React animation system (`AnimatePresence`, `layoutId` shared element transitions, `useReducedMotion`).
2. **`three` + `@types/three` (`MIT`):** Strictly lazy-loaded (`React.lazy`) for the Overview **3D Prism Reliability Core** with WebGL feature detection, memory cleanup (`renderer.dispose()`), and a zero-WebGL interactive CSS 3D isometric Prism fallback.
