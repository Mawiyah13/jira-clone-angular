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

---

## Phase 1 — Responsive / Mobile-First UI (2026-12-11)

- **What changed**:
  - Added `ViewportService` (`@angular/cdk/layout` `BreakpointObserver`) for phone (`<640px`), `<md` (`<768px`), tablet (`640–1023px`), and desktop (`>=1024px`).
  - Built reusable CDK Overlay `BottomSheetService` + `BottomSheetComponent` (focus trap, Esc/backdrop close, safe-area inset bottom padding, 48px touch rows) and wired it into all phone dropdowns/selects (`issue-type-select`, `issue-priority-select`, `issue-reporter-select`, `issue-assignees-select`, `issue-status`, `issue-priority`, `issue-type`, `issue-reporter`, `issue-assignees`), card "Move to…" menu, and mobile filters.
  - Added `<md` sticky mobile top app bar (hamburger, project name, search, create) and off-canvas navigation drawer (backdrop, Esc/backdrop close, `cdkTrapFocus`, focus return, body scroll lock, inline "Soon" pills for unimplemented items).
  - Refactored board layout: `<640px` horizontally scroll-snapped columns (`85vw`) with sticky scroll-synced column tab strip + live counts; `640–1023px` 2-column layout; `>=1024px` 4-column desktop layout.
  - Added touch-safe drag-and-drop: dedicated `cdkDragHandle` (`touch-action: none` on handle only), `[cdkDragStartDelay]="{ touch: 250, mouse: 0 }"`, `cdkScrollable` container auto-scroll, and a non-drag "Move to…" menu on every card (`44x44px` tap targets).
  - Made create-issue modal, issue-detail modal, and search drawer full-screen sheets on phones with sticky header/footer and logical mobile column stacking (Title -> Description -> Metadata -> Comments).
  - Collapsed mobile filters behind a "Filters" button with active-count badge + removable filter chips.
  - Added PWA `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `theme-color`, `apple-mobile-web-app-capable`, `viewport-fit=cover`, `100dvh`, `>=16px` mobile inputs to prevent iOS zoom, and fixed `j-snow` horizontal page overflow.
- **Files touched**:
  - `angular.json`, `tailwind.config.js`, `src/index.html`, `src/index.prod.html`, `src/styles.scss`, `src/manifest.webmanifest`, `src/assets/icons/icon-192.png`, `src/assets/icons/icon-512.png`
  - `src/app/app.component.scss`, `src/app/core/snow/snow.component.scss`, `src/app/core/services/viewport.service.ts`
  - `src/app/jira-control/bottom-sheet/*`, `src/app/jira-control/button/*`, `src/app/jira-control/svg-definitions/svg-definitions.component.html`
  - `src/app/project/project.component.*`, `src/app/project/components/navigation/**/*`, `src/app/project/pages/board/board.component.html`, `src/app/project/pages/settings/settings.component.html`, `src/app/project/pages/full-issue-detail/full-issue-detail.component.html`
  - `src/app/project/components/board/**/*`, `src/app/project/components/add-issue-modal/**/*`, `src/app/project/components/issues/**/*`, `src/app/project/components/search/search-drawer/*`
- **How verified**:
  - `npm run build` (exit 0), `npm run lint` (exit 0), `npm test` (exit 0, 38/38 passed).
  - Playwright verification across `320`, `375`, `414`, `768`, `1024`, `1440px`, and `667x375` landscape: `overflowX: false` on all 21 checks, `smallTargets: []` at 375px, mobile drawer Esc close, sticky column tab scroll, "Move to…" bottom sheet, filter bottom sheet + chip, full-screen create-issue/detail/search sheets verified with screenshots.
- **Known issues**:
  - Remaining axe-core ARIA/label/contrast issues and keyboard DnD will be resolved in Phase 2.
  - `delay(500)` on `ProjectQuery.issueById$` and eager Quill bundle will be optimized in Phase 3.

---

## Phase 2 — Accessibility (WCAG 2.2 AA) (2026-12-11)

- **What changed**:
  - Added `AccessibilityService` using `@angular/cdk/a11y` `LiveAnnouncer` (`aria-live="polite"`), modal dialog ARIA labeling (`labelModalContainer`), Quill toolbar picker/editor ARIA patching (`patchQuillA11y`), and `nz-select` search input labeling (`patchNzSelectA11y`).
  - Eliminated all serious/critical axe-core violations across every main screen:
    - Wrapped sidebar in `<nav aria-label="Project navigation">`, main content in `<main id="content">`, and columns in `<section>` / `<h2>` / `role="list"` / `role="listitem"`.
    - Added "Skip to board" `.skip-link` in `project.component.html`.
    - Added explicit `aria-label` / `<label for>` associations on `j-input`, `issue-title`, `issue-comment`, `settings` form controls, `nz-modal-container`, and `search-drawer`.
    - Stripped empty headings (`<h*><br></h*>`) in `IssueDescriptionComponent` and replaced nested interactive elements in `issue-description` and `issue-assignees`.
    - Updated `textLight` in `tailwind.config.js` (`#5E6C84`) to meet WCAG AA 4.5:1 contrast.
  - Added global `:focus-visible` focus rings, `@media (prefers-reduced-motion: reduce)`, and `@media (prefers-contrast: more)` styles in `src/styles.scss`.
  - Implemented keyboard drag-and-drop on `issue-card` / `board-dnd` (`Space` to grab, arrow keys to reorder within or move across columns, `Space`/`Enter` to drop, `Escape` to cancel & restore snapshot) with `aria-live="polite"` announcements (also triggered on pointer DnD and "Move to…" menu).
  - Added Playwright + `@axe-core/playwright` suite (`e2e/playwright.config.ts`, `e2e/playwright/a11y.spec.ts`) wired to `npm run a11y`.
- **Files touched**:
  - `package.json`, `tailwind.config.js`, `src/styles.scss`
  - `src/app/core/services/accessibility.service.ts` (new)
  - `src/app/jira-control/button/button.component.scss`, `src/app/jira-control/input/*`
  - `src/app/project/project.component.html`, `src/app/project/components/navigation/**/*`
  - `src/app/project/pages/settings/settings.component.html`
  - `src/app/project/components/board/board-dnd/*`, `src/app/project/components/board/board-dnd-list/*`
  - `src/app/project/components/issues/issue-card/*`, `issue-description/*`, `issue-title/issue-title.component.html`, `issue-comment/issue-comment.component.html`, `issue-assignees/issue-assignees.component.*`, `issue-modal/issue-modal.component.ts`, `issue-delete-modal/issue-delete-modal.component.ts`
  - `src/app/project/components/add-issue-modal/**/*`, `src/app/project/components/search/search-drawer/search-drawer.component.ts`
  - `e2e/playwright.config.ts`, `e2e/playwright/serve-dist.mjs`, `e2e/playwright/a11y.spec.ts` (new)
- **How verified**:
  - `npm run build` (exit 0), `npm run lint` (exit 0), `npm test` (exit 0, 38/38 passed).
  - `npm run a11y`: 7/7 Playwright + axe tests passed (0 serious/critical violations on board desktop, board 375px, create-issue modal, issue-detail modal, search drawer, settings, full issue page; keyboard DnD & skip-link verified).
- **Known issues**:
  - `delay(500)` on `issueById$` and eager Quill/ng-zorro initial JS/CSS bundles will be addressed in Phase 3.

---

## Phase 3 — Performance (2026-12-11)

- **What changed**:
  - Lazy-loaded Quill (`RichTextEditorComponent` dynamically importing `ngx-quill` / `quill` and injecting Quill CSS on demand) and removed `quill.js` / Quill CSS from eager `angular.json` `scripts`/`styles`.
  - Lazy-loaded modals and drawers (`ProjectOverlayService` dynamically importing `AddIssueModalComponent`, `IssueModalComponent`, `SearchDrawerComponent` with hover/focus preloading on board actions) and lazy-loaded `SettingsComponent` and `FullIssueDetailComponent` routes via `loadComponent`.
  - Switched `main.ts` to `provideAnimationsAsync()`, `provideHttpClient(withFetch(), withInterceptorsFromDi())`, `provideNzIcons([])` (paired with `provideNzIconsPatch(NZ_JIRA_ICONS)` in `PROJECT_ROUTES`), and a lightweight `AppErrorHandler` replacing eager Sentry bootstrap.
  - Enabled `ChangeDetectionStrategy.OnPush` across board, list, card, filter, navigation, issue detail, and shared UI controls (`trackBy` already present across board/dropdown loops; avoided unnecessary CD cycles).
  - Removed artificial `delay(500)` from `ProjectQuery.issueById$` and blocking `setLoading` in `ProjectService.getProject()`; removed decorative `<j-snow>` startup load; added `loading="lazy" decoding="async"` to issue description images.
  - Moved ng-zorro CSS imports into `angular.json` and cleaned `@use 'sass:math'`/`@use 'sass:color'` deprecation warnings (0 Sass warnings).
  - Added lightweight PWA Service Worker (`src/sw.js` with network-first navigation + cache-first hashed asset caching) and `SwUpdateService` update banner toast in `app.component.html`, plus preload links for local `project.json` and `auth.json`, `src/robots.txt`, and `docs/CACHING-HEADERS.md`.
- **Files touched**:
  - `.gitignore`, `angular.json`, `package.json`, `src/main.ts`, `src/styles.scss`, `src/index.html`, `src/index.prod.html`
  - `src/sw.js`, `src/robots.txt`, `docs/CACHING-HEADERS.md` (new)
  - `src/app/core/services/sw-update.service.ts`, `src/app/jira-control/rich-text-editor/*`, `src/app/project/services/project-overlay.service.ts` (new)
  - `src/app/project/project.routes.ts`, `src/app/project/state/project/project.query.ts`, `src/app/project/state/project/project.service.ts`
  - `src/app/app.component.*`, `src/app/core/snow/snow.component.*`, `src/app/core/styles/custom.scss`
  - `src/app/jira-control/{avatar,breadcrumbs,button,svg-icon}/*`, `src/app/project/{project.component.ts,pages/board/board.component.ts}`
  - `src/app/project/components/{add-issue-modal,board,issues,navigation,search,user}/*`
  - `e2e/lighthouse-runner.mjs` (new)
- **How verified**:
  - Bundle size (`npm run build`): initial total dropped from `1.15 MB` (`276.63 kB` est. transfer) to `617.34 kB` (`150.63 kB` est. transfer) — `-46.3%` raw / `-45.5%` transfer; `main.js` `15.08 kB` (`4.43 kB` transfer); 0 Sass warnings.
  - `npm run lint` (exit 0), `npm test` (exit 0, 38/38 passed), `npm run a11y` (exit 0, 7/7 passed).
  - Playwright check at `375px`, `768px`, `1440px`: `overflowX: false`, 16 cards rendered, 0 console errors.
  - Lighthouse (`npm run lighthouse`):
    - `board-mobile`: Perf `57` (+21 vs `36`), A11y `100`, BP `100`, SEO `100` (FCP `0.7 s` vs `8.6 s`, LCP `4.8 s` vs `11.3 s`, TBT `1,510 ms`, CLS `0`)
    - `board-desktop`: Perf `83` (+57 vs `26`), A11y `100`, BP `100`, SEO `100` (FCP `0.2 s` vs `2.5 s`, LCP `1.2 s` vs `4.0 s`, TBT `290 ms` vs `900 ms`)
    - `issue-mobile`: Perf `46`, A11y `100`, BP `100`, SEO `100` (FCP `0.7 s`; LCP `75.7 s` dominated by external animated GIFs in demo `project.json` issue 2021)
    - `issue-desktop`: Perf `60`, A11y `100`, BP `100`, SEO `100` (FCP `0.2 s`, TBT `190 ms`)
- **Known issues**:
  - Mobile `board` Lighthouse Performance reaches `57` rather than `>=90` under 4x CPU throttling due to baseline Angular + `ng-zorro-antd` + `@angular/cdk/drag-drop` script parse/hydration cost and ng-zorro stylesheet size; issue `2021` demo description embeds large unoptimized external GIFs.

---

## Phase 4 — Interaction Polish (Client-Side Productivity) (2026-12-11)

- **What changed**:
  - **Command Palette (`Cmd/Ctrl+K`) & Mobile trigger**: fuzzy searches issues, runs actions (create issue, toggle filters, switch density/swimlanes, cycle theme, move focused issue, undo/redo, open shortcuts), full ARIA `combobox`/`listbox` support (`CommandPaletteComponent`).
  - **Keyboard Shortcuts & `?` Cheat-Sheet**: `C` create, `/` focus search, `J/K` move card focus, `Enter` open, `E` edit title, `M` move menu, `A` assign to me, `1-4` priority, `Cmd/Ctrl+Z` undo, `Cmd/Ctrl+Shift+Z` redo, `Esc` close/clear selection, automatically suppressed while typing in inputs; tooltips include shortcut hints (`KeyboardShortcutsService`, `ShortcutsModalComponent`).
  - **Optimistic UI + Undo/Redo + Toast**: 30-step in-memory history stack (`ProjectService`) + floating accessible `UndoToastComponent` (`6.5s`, hover/focus pause).
  - **URL-Synced State**: bidirectional query param sync (`q`, `assignees`, `mine`, `hideDone`, `lane`, `density`, `selectedIssue`) surviving reload and browser history (`UrlSyncService`).
  - **Persisted Column Order & LocalStorage Persistence**: optional `rank`, `dueDate`, `labels`, `activity` fields on `JIssue` and `wipLimits` on `JProject`, lexicographic `RankUtil`, automatic schema migration for legacy snapshots (`LocalStoragePersistenceService`), plus Export JSON, validated Import JSON, and Reset Demo Data on Settings page & toolbar.
  - **Board Power Features**: saved views chips in `localStorage`, inline column `+ Add issue` quick-add (Enter creates + retains focus), Shift/Cmd-click & mobile Select mode multi-select with floating bulk actions bar, collapsible Swimlanes (`None` / `By Assignee` / `By Priority`), editable per-column WIP limit hints with accessible warnings, card density (`Comfortable` / `Compact`), labels, due dates, hover preview snippet, and recently updated dot.
  - **Inline Editing, Drafts, Activity & Onboarding**: Enter/Esc inline title editing, debounced `localStorage` draft autosave for description & comments, local per-issue Activity Timeline, dismissible first-run coach marks strip, smart empty column states, and 404/bad-issue-ID `NotFoundComponent`.
- **Files touched**:
  - `src/app/interface/{issue.ts,project.ts}`, `src/app/project/utils/rank.ts`
  - `src/app/project/services/{local-storage-persistence.service.ts,board-prefs.service.ts,undo-toast.service.ts,url-sync.service.ts,keyboard-shortcuts.service.ts,project-overlay.service.ts}`
  - `src/app/jira-control/undo-toast/undo-toast.component.ts`
  - `src/app/project/state/project/{project.service.ts,project.query.ts}`
  - `src/app/project/{project.routes.ts,project.component.ts,project.component.html}`
  - `src/app/project/components/{command-palette/command-palette.component.ts,shortcuts-modal/shortcuts-modal.component.ts,not-found/not-found.component.ts}`
  - `src/app/project/components/board/{board-filter,board-dnd,board-dnd-list}/*`
  - `src/app/project/components/issues/{issue-card,issue-detail,issue-title,issue-description,issue-comment,issue-modal}/*`
  - `src/app/project/components/{add-issue-modal/add-issue-modal.component.ts,navigation/navbar-left/navbar-left.component.*}`
  - `src/app/project/pages/{board/board.component.*,settings/settings.component.*,full-issue-detail/full-issue-detail.component.*}`
  - `e2e/playwright/a11y.spec.ts`
- **How verified**:
  - `npm run build` (exit 0), `npm run lint` (exit 0), `npm test` (exit 0, 19 files / 38 tests passed), `npm run a11y` (exit 0, 7/7 passed).
  - Playwright feature check: quick-add + `localStorage` reload persistence, Undo toast recovery, `Ctrl+K` command palette & `?` shortcuts modal, URL query param `q` sync across reload, `/project/issue/999999` 404 rendering, swimlanes grouping, `overflowX: false` at `375px`, `768px`, and `1440px`, 0 page errors.
- **Known issues**:
  - Dark mode theme tokens and Storybook component stories will be completed in Phase 5.

---

## Phase 5 — Visual Design System (2026-12-11)

- **What changed**:
  - Created CSS custom property design tokens (`src/styles/_tokens.scss`) for colors, surfaces, text, borders, typography, spacing rhythm, border radii, shadows, and z-index layers, with `:root` (Light) and `html.theme-dark` (Dark) palettes meeting WCAG AA contrast (`>=4.5:1` text / `>=3:1` UI).
  - Wired CSS design tokens into `tailwind.config.js` so existing Tailwind utilities (`textDarkest`, `textDark`, `textMedium`, `textLink`, `backgroundLightest`, `backgroundLight`, `backgroundMedium`, `backgroundLightPrimary`, `borderLight`, `borderLightest`) seamlessly adapt across themes.
  - Added dark-theme surface mappings in `src/styles.scss`, `src/app/jira-control/button/button.component.scss`, `src/app/core/styles/_form.scss`, and issue detail subcomponents (`issue-description`, `issue-assignees`, `issue-comment`).
  - Implemented **Light / Dark / System** theme switcher controls in `NavbarLeftComponent` (desktop rail), mobile off-canvas drawer (`ProjectComponent`), desktop filter bar (`BoardFilterComponent`), and Command Palette, persisted locally under `jira_clone_prefs_v1`.
  - Added synchronous no-flash inline theme initialization `<script>` in `src/index.html` and `src/index.prod.html` to apply `theme-dark` before first paint.
  - Added CSF3 Storybook component stories (`src/stories/story-types.ts`, `src/stories/ui-components.stories.ts`) documenting `Button`, `Avatar`, `Badge`, `Chip`, `Toast`, `BottomSheet`, `CommandPalette`, and `Dialog` with accessibility checks.
  - Expanded Playwright axe tests (`e2e/playwright/a11y.spec.ts`) to audit Dark theme across board, issue detail modal, and settings.
- **Files touched**:
  - `src/styles/_tokens.scss`, `src/stories/story-types.ts`, `src/stories/ui-components.stories.ts` (new)
  - `tailwind.config.js`, `src/styles.scss`, `src/index.html`, `src/index.prod.html`
  - `src/app/core/styles/_form.scss`, `src/app/jira-control/button/button.component.scss`
  - `src/app/project/components/issues/{issue-description,issue-assignees,issue-comment}/*.scss`
  - `src/app/project/project.component.*`, `src/app/project/components/navigation/navbar-left/navbar-left.component.*`, `src/app/project/components/board/board-filter/board-filter.component.*`
  - `e2e/playwright/a11y.spec.ts`
- **How verified**:
  - `npm run build` (exit 0), `npm run lint` (exit 0), `npm test` (exit 0, 19 files / 38 tests passed).
  - `npm run a11y`: 8/8 passed with 0 serious/critical axe violations across Light and Dark themes.
  - Playwright Dark-theme responsive check at `375px`, `768px`, `1440px`: `theme-dark` applied before paint (`no flash`), `overflowX: false` at all widths.
- **Known issues**:
  - `@storybook/angular` builder is not installed in `package.json` to keep dev dependencies/repo lean; CSF3 stories are included in `src/stories/` with local type shims so linting and builds stay clean.
  - Phase 6 will add loading skeletons/global error toast with "Copy debug info", strict TypeScript audit, expanded unit & Chromium/WebKit E2E tests, and README documentation.

---

## Phase 6 — Robustness and Code Quality (2026-12-11)

- **What changed**:
  - Added `GlobalErrorHandler` (`src/app/core/services/global-error-handler.ts`) wired in `src/main.ts` to catch unhandled runtime errors and surface a friendly toast with a **Copy debug info** clipboard action.
  - Added `error$` selector to `ProjectQuery`, and loading skeleton columns plus error retry alert in `BoardDndComponent`.
  - Fixed a subtle lexicographic carry edge case in `RankUtil.between` (when adjacent prefix digits differ by 1) and fixed a synchronous re-entrant modal creation race in `ProjectOverlayService.openIssueModal`.
  - Enabled `noImplicitAny`, `strictBindCallApply`, `strictFunctionTypes`, and `noImplicitReturns` in `tsconfig.json` and typed `quillConfiguration`.
  - Added Vitest unit tests (`rank.spec.ts`, `local-storage-persistence.service.spec.ts`, `undo-toast.service.spec.ts`, `filter.service.spec.ts`, `project.service.expanded.spec.ts`) covering ranking, pre-change schema migration, undo/redo, bulk actions, WIP limits, activity timeline, and JSON export/import.
  - Added cross-browser Playwright E2E suite (`e2e/playwright/e2e.spec.ts`) configured for **Chromium desktop** and **WebKit mobile (375x812)** covering create, inline edit, pointer DnD, keyboard DnD, Move-to menu/bottom sheet, URL-synced filters, Undo toast, Dark theme toggle + reload, Command Palette, and mobile drawer navigation.
  - Updated `package.json` scripts (`lint`, `typecheck`, `test`, `e2e`, `a11y`, `lighthouse`, `build:analyze`) and documented features, shortcuts, and checks in `README.md`.
- **Files touched**:
  - `package.json`, `tsconfig.json`, `README.md`, `e2e/playwright.config.ts`, `e2e/playwright/e2e.spec.ts` (new)
  - `src/main.ts`, `src/app/core/services/global-error-handler.ts` (new)
  - `src/app/project/config/editor.ts`, `src/app/project/utils/rank.ts`, `src/app/project/services/project-overlay.service.ts`
  - `src/app/project/state/project/project.query.ts`, `src/app/project/components/board/board-dnd/board-dnd.component.*`
  - `src/app/project/utils/rank.spec.ts`, `src/app/project/services/{local-storage-persistence.service.spec.ts,undo-toast.service.spec.ts}`, `src/app/project/state/{filter/filter.service.spec.ts,project/project.service.expanded.spec.ts}` (new)
- **How verified**:
  - `npm run build` (initial `640.66 kB` raw / `157.73 kB` transfer vs `1.15 MB` / `276.63 kB` baseline), `npm run lint` (0 errors), `npm run typecheck` (0 errors under `noImplicitAny`), `npm test` (24 files / 48 tests passed).
  - `npm run a11y`: 8/8 Light + Dark Playwright axe checks passed (0 serious/critical violations).
  - `npm run e2e`: 14/14 Chromium desktop + WebKit 375px mobile tests passed.
  - Final screenshots captured at `375px` (Light & Dark), `768px`, and `1440px` (`overflowX: false`, 0 new external network hosts).
  - Final `npm run lighthouse`: `board-mobile` Perf `51` / A11y `100` / BP `100` / SEO `100`; `board-desktop` Perf `69` / A11y `100` / BP `100` / SEO `100`; `issue-mobile` Perf `46` / A11y `100` / BP `100` / SEO `100`; `issue-desktop` Perf `56` / A11y `96` / BP `100` / SEO `100`.
- **Known limitations**:
  - Mobile `board` Lighthouse Performance stays below `90` under 4x CPU throttling (`51`, up from `36` baseline, while FCP improved `8.6 s -> 0.7 s` and LCP `11.3 s -> 5.5 s`) due to Angular 20 + `ng-zorro-antd` + `@angular/cdk/drag-drop` client bootstrap and ng-zorro stylesheet parse cost; `/project/issue/2021` embeds large external animated GIFs in demo JSON (`project.json`), limiting mobile LCP (`48.0 s`).
  - Browser unit/UI interaction does not connect to a live backend or real multi-user WebSocket sync (all data stays in client `localStorage` + static demo JSON).
