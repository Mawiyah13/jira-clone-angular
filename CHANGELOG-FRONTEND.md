# Frontend Changelog (`jira-clone-angular`)

All notable frontend improvements are documented here per phase. No backend code or server APIs are modified or added.

---

## Phase 0 — Audit & Baseline (2026-12-11)

- **What changed**:
  - Verified baseline build (`ng build`), lint (`ng lint`), and unit tests (`vitest run`: 19 files, 38 tests passing).
  - Ran `npm audit` (84 vulnerabilities: 3 low, 40 moderate, 37 high, 4 critical) and applied non-breaking `npm audit fix` (reduced to 36 vulnerabilities: 1 low, 22 moderate, 12 high, 1 critical; remaining require breaking major bumps).
  - Installed dev-only audit/testing tooling (`@playwright/test`, `@axe-core/playwright`, `lighthouse`, `source-map-explorer`).
  - Captured baseline Lighthouse scores (mobile & desktop on `/project/board` and `/project/issue/2021`), axe-core violations across 6 screens, layout overflow metrics, and screenshots at `375px`, `768px`, and `1440px`.
  - Documented Akita store & model shapes (`ProjectStore`, `FilterStore`, `AuthStore`) and prioritized plan in `AUDIT.md`.
- **Files touched**:
  - `AUDIT.md` (new)
  - `CHANGELOG-FRONTEND.md` (new)
  - `package.json`, `package-lock.json` (non-breaking audit fixes + devDependencies)
- **How verified**:
  - `npm run build` (exit 0, initial 1.15 MB / 276.63 kB transfer)
  - `npm run lint` (exit 0)
  - `npm test` (exit 0, 38/38 passed)
  - Baseline Playwright + axe-core + Lighthouse script run against production `dist/browser`.
- **Known issues (baseline)**:
  - Mobile 375px and tablet 768px have severe horizontal clipping/overflow (`navbar-left` + `sidebar` consume 304px; board columns fixed width).
  - Axe violations on every screen (`button-name`, `label`, `select-name`, `aria-dialog-name`, `aria-command-name`, `region`, `empty-heading`).
  - Mobile Lighthouse Performance is 35–36 (eager Quill `scripts.js`, large CSS, `delay(500)` on issue lookup, unoptimized external media on issue 2021).
  - No client-side persistence (`localStorage`/`IndexedDB`); edits reset on page refresh.
