# Frontend Baseline Audit (Phase 0)

Date: 2026-12-11
Target: `jira-clone-angular` (`frontend` application, frontend-only scope)

---

## 1. Environment & Stack Versions

- **Node.js**: `v22.20.0` / **npm**: `10.9.3`
- **Angular**: `^20.3.18` (`@angular/core`, `@angular/common`, `@angular/router`, `@angular/forms`, `@angular/animations`)
- **Angular CDK**: `^20.2.14`
- **ng-zorro-antd**: `^20.4.4`
- **Akita**: `^7.1.1` (`@datorama/akita`, `@datorama/akita-ng-router-store` `^7.0.0`)
- **TypeScript**: `~5.8.3`
- **TailwindCSS**: `^3.4.17`
- **Rich Text Editor**: `ngx-quill` `^28.0.2` + `quill` `^2.0.3`
- **Testing / Lint**: `vitest` `^4.1.0`, `eslint` `^9.28.0` (`angular-eslint` `^21.3.1`)

---

## 2. Build, Lint, and Unit Test Baseline

- `npm run build`: **PASS** (exit 0)
  - **Initial total**: `1.15 MB` raw (`276.63 kB` estimated transfer)
    - `chunk-TP6NQ2VN.js`: `280.42 kB` (`70.77 kB`)
    - `main.js`: `270.26 kB` (`67.09 kB`)
    - `scripts.js`: `211.66 kB` (`55.63 kB` — eager Quill bundle)
    - `chunk-XT73IM7X.js`: `180.46 kB` (`52.45 kB`)
    - `styles.css`: `175.10 kB` (`18.75 kB`)
    - `polyfills.js`: `34.59 kB` (`11.33 kB`)
    - `chunk-5JJ6SBZ6.js`: `1.41 kB` (`613 bytes`)
  - **Lazy chunks**:
    - `project-routes`: `447.17 kB` (`95.23 kB`)
    - `ngx-quill-quill`: `204.63 kB` (`51.78 kB`)
    - `work-in-progress-routes`: `2.28 kB` (`1.05 kB`)
  - **Build warnings**:
    - Browserslist unsupported/ignored browser targets (`kaios`, `op_mini`, `and_qq`, etc.)
    - Sass `@import` deprecation warnings (`src/styles.scss`, `src/app/app.component.scss`, `src/app/core/styles/custom.scss`)
    - Sass global built-in function / division deprecation warnings (`darken`, `lighten` in `button.component.scss`; `random`, `floor`, `/` in `snow.component.scss`)
    - CommonJS optimization bailout warning for `quill-delta` used by `quill/core.js`
- `npm run lint`: **PASS** (exit 0, all files pass linting)
- `npm test` (`vitest run`): **PASS** (exit 0, 19 test files, 38 tests passed)

---

## 3. `npm audit` Baseline

- **Initial**: `84` vulnerabilities (`3` low, `40` moderate, `37` high, `4` critical)
  - Notable initial high/critical packages: `@angular/core`, `@angular/common`, `@angular/compiler`, `@angular/router`, `@angular/build`, `@angular/cli`, `@datorama/akita`, `vite`, `postcss`, `cross-spawn` (critical), `piscina` (critical), `proxy-addr` (critical), `tar` (critical), `undici`, `lodash-es`.
- **After non-breaking `npm audit fix`**: `36` vulnerabilities (`1` low, `22` moderate, `12` high, `1` critical).
- **After adding audit/test devDependencies** (`@playwright/test`, `@axe-core/playwright`, `lighthouse`, `source-map-explorer`): `38` vulnerabilities (`1` low, `24` moderate, `12` high, `1` critical).
- **Remaining High/Critical (require breaking `--force` upgrades, left untouched per constraint 5)**:
  - Critical: `tar` (via `@schematics/update` -> `pacote` -> `@datorama/akita@7.1.1`)
  - High: `@datorama/akita`, `schematics-utilities`, `@schematics/update`, `http-cache-semantics`, `ini`, `ip`, `make-fetch-happen`, `npm-registry-fetch`, `pacote`, `semver`, `socks`, `socks-proxy-agent`.

---

## 4. Lighthouse Baseline (Production Build served on `127.0.0.1:4201`)

| Target | Perf | A11y | Best Practices | SEO | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `/project/board` (Mobile) | **36** | **87** | **100** | **82** | 8.6 s | 11.3 s | 900 ms | 0 |
| `/project/board` (Desktop) | **26** | **83** | **100** | **82** | 8.6 s | 11.5 s | 860 ms | 0.076 |
| `/project/issue/2021` (Mobile) | **35** | **89** | **100** | **83** | 8.4 s | 56.0 s | 1,000 ms | 0.003 |
| `/project/issue/2021` (Desktop) | **23** | **89** | **100** | **83** | 8.5 s | 55.9 s | 1,080 ms | 0.104 |

*(Note: Lighthouse desktop run used default simulated throttling; primary bottlenecks are shared across both.)*

**Top Lighthouse Opportunities**:
1. **Reduce unused JavaScript** (`~763 kB` savings on board, `~4,200 ms`): Quill (`scripts.js` 211 kB), `ng-zorro-antd`, Sentry, and route chunks are bundled/loaded upfront.
2. **Reduce unused CSS** (`~168 kB` savings, `~750-900 ms`): `styles.css` (`175.1 kB`) includes broad ng-zorro + Quill snow CSS upfront.
3. **External GIF/image LCP on `/project/issue/2021`** (`56.0 s` LCP from embedded external GIFs in demo issue descriptions).
4. **Missing PWA manifest/service worker, meta/theme-color, and accessible landmarks/labels**.

---

## 5. Axe-Core Accessibility Baseline (`@axe-core/playwright`)

| Screen | Violation Rules | Details (Rule / Impact / Nodes) |
|---|---:|---|
| Board (`/project/board`) | **3** | `button-name` (critical: 1), `label` (critical: 1), `region` (moderate: 52) |
| Create Issue Modal | **5** | `aria-command-name` (serious: 3, Quill pickers), `aria-dialog-name` (serious: 1), `button-name` (critical: 2), `label` (critical: 6), `region` (moderate: 52) |
| Issue Detail Modal | **5** | `aria-dialog-name` (serious: 1), `button-name` (critical: 4), `empty-heading` (minor: 1), `label` (critical: 2), `region` (moderate: 52) |
| Search Drawer | **3** | `button-name` (critical: 1), `label` (critical: 1), `region` (moderate: 59) |
| Project Settings (`/project/settings`) | **3** | `button-name` (critical: 1), `select-name` (critical: 1), `region` (moderate: 20) |
| Full Issue Page (`/project/issue/2021`) | **4** | `button-name` (critical: 2), `empty-heading` (minor: 1), `label` (critical: 1), `region` (moderate: 26) |

Key root causes:
- Icon-only `j-button` and resizer `<button>` lack `aria-label` / discernible text.
- `j-input`, `<select>`, and `textarea` elements lack associated `<label for>` or `aria-label`.
- `nz-modal-container` lacks `aria-labelledby` / `aria-label` (`aria-dialog-name`).
- Missing `<main>` landmark wrapping routed content (`region` violations across 20–59 nodes).
- Quill editor toolbar picker spans lack accessible names (`aria-command-name`).

---

## 6. Responsive & Viewport Baseline (375px, 768px, 1440px)

| Screen | 375px scrollWidth (overflow?) | 768px scrollWidth (overflow?) | 1440px scrollWidth (overflow?) |
|---|---:|---:|---:|
| `board` | 390px (**YES**) | 781px (**YES**) | 1451px (**YES**) |
| `create-issue-modal` | 375px (modal clips internally) | 768px (no) | 1440px (no) |
| `issue-detail-modal` | 375px (modal clips internally) | 768px (no) | 1440px (no) |
| `search-drawer` | 375px (`nzWidth: 500` overflows drawer) | 768px (no) | 1440px (no) |
| `settings` | 390px (**YES**) | 783px (**YES**) | 1454px (**YES**) |
| `full-issue-page` | 390px (**YES**) | 782px (**YES**) | 1453px (**YES**) |

Visual & structural issues observed in baseline screenshots (`375x812`, `768x1024`, `1440x900`):
1. **Unusable 375px layout**: Fixed `navbar-left` (64px) + `sidebar` (240px) consume `304px` of `375px`, squeezing `#content` (board, settings, full issue page) into `~71px`!
2. **Board columns fixed desktop sizing**: `.board-dnd-list` uses `width: calc(100% / 4 - 8px); min-width: 200px`, forcing horizontal overflow on 375px/768px and even 1440px (because `mr-2` + padding exceeds container width).
3. **Header social buttons & filter bar**: 6 external social buttons and filter controls overflow horizontally on `<1024px`.
4. **Search drawer & modals on phones**: `nzWidth: 500` overflows 375px viewport; modals are not full-screen sheets; no sticky header/footer; issue detail has `500ms` artificial `delay(500)` in `ProjectQuery.issueById$`.
5. **Touch ergonomics**: Cards use `touch-action: manipulation` on whole `.issue-wrap` with no drag handle (`cdkDragHandle`) and no non-drag "Move to…" menu; icon buttons are `< 44x44px`; `100vh` used instead of `100dvh`; inputs may trigger iOS zoom (`<16px`).
6. **PWA/Mobile metadata missing**: No manifest, no `theme-color`, no `apple-mobile-web-app-capable`, no safe-area insets.

---

## 7. State Persistence & Data Shapes

Currently, **there is NO `localStorage`, `sessionStorage`, `IndexedDB`, or Akita `persistState` usage** anywhere in `src/`. On every load, `ProjectService.getProject()` and `AuthService.login()` fetch static JSON (`/assets/data/project.json` and `/assets/data/auth.json`) into three in-memory Akita stores:

1. **`ProjectStore` (`name: 'project'`)** — `ProjectState = JProject`:
   - `id: string`, `name: string`, `url: string`, `description: string`, `category: ProjectCategory` (`'Software' | 'Marketing' | 'Business'`), `createdAt: string`, `updateAt: string`, `issues: JIssue[]`, `users: JUser[]`
   - **`JIssue`**: `id`, `title`, `type` (`Story | Task | Bug`), `status` (`Backlog | Selected | InProgress | Done`), `priority` (`Lowest | Low | Medium | High | Highest`), `listPosition: number`, `description: string`, `estimate: number`, `timeSpent: number`, `timeRemaining: number`, `createdAt: string`, `updatedAt: string`, `reporterId: string`, `userIds: string[]`, `comments: JComment[]`, `projectId: string`.
   - **`JComment`**: `id`, `body`, `createdAt`, `updatedAt`, `issueId`, `userId`, `user: JUser`.
   - **`JUser`**: `id`, `name`, `email`, `avatarUrl`, `createdAt`, `updatedAt`, `issueIds: string[]`.
2. **`FilterStore` (`name: 'filter'`)** — `FilterState`:
   - `searchTerm: string`, `userIds: string[]`, `onlyMyIssue: boolean`, `ignoreResolved: boolean`.
3. **`AuthStore` (`name: 'auth'`)** — `AuthState extends JUser`:
   - `token: string`, plus `JUser` fields (`id`, `name`, `avatarUrl`, `createdAt`, `updatedAt`).

*Migration plan*: All new `JIssue` / `JProject` fields (labels, dueDate, activity, wipLimits, rank) will be **optional**, and client-side `localStorage` persistence will gracefully hydrate and migrate existing pre-change snapshots without breaking legacy schemas.

---

## 8. Prioritized Execution Plan

1. **Phase 1 (Responsive / Mobile-First)**: Off-canvas drawer + top app bar on `<lg`, snap-scroll board columns + sticky tab strip on phones, 2-col tablet, full-screen mobile sheets for modals/drawer, 44x44px touch targets, bottom-sheet selects & filters on phones, drag handle + long-press + "Move to…" menu, safe areas / `100dvh` / `>=16px` inputs, PWA manifest & mobile meta tags.
2. **Phase 2 (Accessibility - WCAG 2.2 AA)**: Fix all axe violations (`button-name`, `label`, `select-name`, `aria-dialog-name`, `aria-command-name`, `region`, `empty-heading`), semantic landmarks (`header`, `nav`, `main`), Skip-to-board link, `:focus-visible` rings, keyboard drag-and-drop alternative + `aria-live` announcements, `prefers-reduced-motion`, 200%/400% zoom reflow, automated Playwright + axe gate.
3. **Phase 3 (Performance & PWA)**: Remove `delay(500)` bottleneck, `OnPush` + `trackBy`, lazy-load Quill / modals / drawer / routes (preload on idle/intent), optimize CSS/Tailwind & Sass deprecation warnings, lightweight Service Worker with update toast, bundle analysis (`source-map-explorer`), hit mobile Lighthouse Perf >= 90 / A11y >= 95 / BP >= 95.
4. **Phase 4 (Interaction Polish)**: Client-side `localStorage` persistence + migration, Command Palette (`Cmd/Ctrl+K`), `?` keyboard shortcuts cheat-sheet, Undo/Redo stack + Undo toasts, URL-synced filters/issue/view, stable lexicographic/fractional ranking, Saved views, inline "+ Add issue" quick-add, Multi-select + bulk actions, Swimlanes, WIP limit hints, Card density/due date/labels/hover preview/recently updated, Inline edit + draft autosave, Coach marks + 404/error page, Activity timeline, JSON Export/Import + Reset demo data, micro-interactions.
5. **Phase 5 (Visual Design System)**: CSS variable design tokens wired into Tailwind, Light/Dark/System theme with anti-flash inline script, refined typography/card hierarchy, Storybook stories + a11y checks for core/new components.
6. **Phase 6 (Robustness & Quality)**: Loading skeletons/empty/error states, global ErrorHandler with "copy debug info" toast, strict TS cleanup, expanded Vitest unit tests + Chromium/WebKit Playwright e2e + a11y + lighthouse + `build:analyze` scripts, README documentation.
