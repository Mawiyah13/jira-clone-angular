# Modal UI Alignment QA Report

**Scope**: Frontend-only visual & layout alignment fixes across Create Issue Modal, Issue Detail Modal, Full Issue Page, and shared form/select controls (`Angular + ng-zorro-antd + TailwindCSS`). Zero backend, route, or data-model changes.

---

## Defect-by-Defect Root Causes & Fixes

### 1. Select Value Misaligned (`Issue type`, `Issue priority`, `Reporter`)
- **Root cause**: `ng-zorro-antd`'s `.ant-select-single .ant-select-selector .ant-select-selection-item::after` injects `content: '\a0'` inline after the block-level `<div class="flex items-center">` custom option template (`issue-type-select`, `issue-priority-select`, `issue-reporter-select`), producing a 2-line `60px`-tall `.ant-select-selection-item` (`205.4px` top vs `219.4px` selector top) centered inside a `32px` `.ant-select-selector`, pushing values up over the top border. `issue-priority.component.scss` and `issue-reporter.component.scss` also had `margin-top: -3px` hacks.
- **Shared fix**:
  - [src/styles.scss](src/styles.scss): Unified `nz-select .ant-select-selector` (`display: flex; align-items: center; min-height: 38px; height: 38px; padding: 0 32px 0 12px`), `.ant-select-selection-item` (`display: flex; align-items: center; line-height: 1.4; height: auto; width: 100%`), removed `.ant-select-selection-item::after { content: none; display: none; }`, and matched `.ant-select-multiple .ant-select-selector` (`min-height: 38px`).
  - Removed `-3px` margin hacks in [issue-priority.component.scss](src/app/project/components/issues/issue-priority/issue-priority.component.scss) and [issue-reporter.component.scss](src/app/project/components/issues/issue-reporter/issue-reporter.component.scss).
- **Screenshots**: Before [`./qa/before/create-issue-1920.png`](./qa/before/create-issue-1920.png) -> After [`./qa/after/create-issue-empty-1920.png`](./qa/after/create-issue-empty-1920.png)

### 2. Description Editor Width Narrower Than Form Controls (`557px` vs `636px`)
- **Root cause**: Angular custom host `<j-rich-text-editor>` (`ViewEncapsulation.None`) and `<quill-editor class="content-editor">` defaulted to `display: inline`, causing Quill's `.ql-toolbar` and `.ql-container` to shrink-to-fit the toolbar button row (`557px`) instead of spanning 100% of the form (`636px`).
- **Shared fix**:
  - [rich-text-editor.component.scss](src/app/jira-control/rich-text-editor/rich-text-editor.component.scss): `j-rich-text-editor, j-rich-text-editor .content-editor { display: block; width: 100%; }`.
  - [_quill.scss](src/app/core/styles/_quill.scss): `.content-editor` and `.ql-toolbar` / `.ql-container.ql-snow` explicitly set `display: block; width: 100%; box-sizing: border-box;`.
- **Screenshots**: Before [`./qa/before/create-issue-1920.png`](./qa/before/create-issue-1920.png) -> After [`./qa/after/create-issue-empty-1920.png`](./qa/after/create-issue-empty-1920.png)

### 3. Premature Validation Error on "Short summary"
- **Root cause**: `ng-touched` could be triggered prematurely on initial modal open by focus transitions between CDK FocusTrap, `jAutofocus`, and async Quill initialization, while `_form.scss` styled `.ng-invalid.ng-touched` with a red error border and the submit button was `[disabled]="issueForm?.invalid"`, preventing empty submit feedback.
- **Shared fix**:
  - [add-issue-modal.component.ts](src/app/project/components/add-issue-modal/add-issue-modal.component.ts) & [add-issue-modal.component.html](src/app/project/components/add-issue-modal/add-issue-modal.component.html): Replaced premature `touched` trigger with `isSummaryInvalid` (`dirty || userInteractedTitle || submitAttempted`), removed `[disabled]` from `Create Issue` so clicking it marks the form touched, sets `submitAttempted = true`, and displays the red border + `Short summary is required.` alert.
  - [_form.scss](src/app/core/styles/_form.scss): Scoped red error styling to `.form-input.ng-invalid.ng-dirty` and `.form-input.has-error`.
- **Screenshots**: Empty [`./qa/after/create-issue-empty-1920.png`](./qa/after/create-issue-empty-1920.png) -> After empty submit [`./qa/after/create-issue-error-1920.png`](./qa/after/create-issue-error-1920.png)

### 4. Modal Positioning & Sticky Footer
- **Root cause**: [add-issue-modal.component.scss](src/app/project/components/add-issue-modal/add-issue-modal.component.scss) disabled flex height containment at `>=640px` (`max-height: none; overflow: visible; position: static` on footer), allowing tall forms to touch viewport edges or push action buttons off-screen.
- **Shared fix**:
  - [src/styles.scss](src/styles.scss) (`@media (min-width: 640px)` `.ant-modal-wrap.j-mobile-sheet-modal-wrap` / `.ant-modal.j-mobile-sheet-modal`): Added `padding: 24px 16px`, `top: 0`, and `.ant-modal-content { max-height: calc(100dvh - 48px); display: flex; flex-direction: column; overflow: hidden; }`.
  - [add-issue-modal.component.scss](src/app/project/components/add-issue-modal/add-issue-modal.component.scss) & [issue-detail.component.scss](src/app/project/components/issues/issue-detail/issue-detail.component.scss): Kept `.add-issue-header`/`.add-issue-footer` sticky, and scrolled `.add-issue-body` / `.issue-detail-body` inside `100dvh` bounds across all breakpoints.
- **Screenshots**: After Desktop [`./qa/after/create-issue-empty-1920.png`](./qa/after/create-issue-empty-1920.png), After Mobile [`./qa/after/create-issue-empty-375.png`](./qa/after/create-issue-empty-375.png)

### 5. Issue Detail Multi-Line Title Clipped (`46px` scrollHeight inside `31px` clientHeight)
- **Root cause**: `CdkTextareaAutosize` resized once via a single microtask before webfont metrics/modal transition settled, and `.textarea-inline-control` used tight `line-height: 1.28`, leaving multi-line titles clipped at `31px` height.
- **Shared fix**:
  - [issue-title.component.ts](src/app/project/components/issues/issue-title/issue-title.component.ts) & [.html](src/app/project/components/issues/issue-title/issue-title.component.html): Added `_syncHeight()` + `_scheduleResize()` (`queueMicrotask`, `requestAnimationFrame`, `80ms` settle check), live `(input)="onInput()"` handler, and a `ResizeObserver` on the textarea width.
  - [_form.scss](src/app/core/styles/_form.scss): Updated `.textarea-inline-control` (`line-height: 1.35; padding: 6px 8px; overflow: hidden; display: block; width: 100%;`).
- **Screenshots**: Before [`./qa/before/issue-detail-1920.png`](./qa/before/issue-detail-1920.png) -> After [`./qa/after/issue-detail-light-1920.png`](./qa/after/issue-detail-light-1920.png), After Mobile [`./qa/after/issue-detail-light-375.png`](./qa/after/issue-detail-light-375.png)

### 6. Label Chips Touching Each Other & Color Dot Touching Text (`0px` gap)
- **Root cause**: `tailwind.config.js` overrode Tailwind's default `spacing` scale without `'0.5'`, `'1.5'`, `'2.5'`, `'3.5'`, causing utility classes like `gap-1.5` and `px-2.5` to emit zero CSS (`0px` chip gap, `0px` dot-to-text gap, `0px` padding).
- **Shared fix**:
  - [tailwind.config.js](tailwind.config.js): Restored `'0.5'`, `'1.5'`, `'2.5'`, `'3.5'` spacing scale entries globally.
  - [src/styles.scss](src/styles.scss) & [issue-detail.component.html](src/app/project/components/issues/issue-detail/issue-detail.component.html): Added shared `.j-label-chips` (`display: flex; flex-wrap: wrap; gap: 8px`), `.j-label-chip` (`gap: 6px; padding: 5px 10px; min-height: 30px; border-radius: 9999px`), and `.j-label-chip-dot` (`width: 8px; height: 8px`), plus light/dark theme tokens.
- **Screenshots**: Before [`./qa/before/issue-detail-1920.png`](./qa/before/issue-detail-1920.png) -> After Light [`./qa/after/issue-detail-light-1920.png`](./qa/after/issue-detail-light-1920.png), After Dark [`./qa/after/issue-detail-dark-compact-1440.png`](./qa/after/issue-detail-dark-compact-1440.png)

### 7. Right-Panel Heading Style Inconsistency (`STATUS`..`PRIORITY` vs `DUE DATE` & `LABELS`)
- **Root cause**: The first four field headings used `text-13 font-bold mt-4 md:mt-6`, whereas `Due Date` and `Labels` used `text-xs font-semibold`; in dark mode `html.theme-dark :where(..., label)` (`1,1,0` specificity) also colored `<label>` differently from `<div>` headings.
- **Shared fix**:
  - [src/styles.scss](src/styles.scss): Added unified `.j-field-label` (`margin-top: 20px; margin-bottom: 6px; font-size: 12px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted, #5e6c84)`) and narrowed the dark heading override to `html.theme-dark :where(h1, h2, h3, h4, h5, h6)`.
  - Applied `.j-field-label` to [issue-status](src/app/project/components/issues/issue-status/issue-status.component.html), [issue-reporter](src/app/project/components/issues/issue-reporter/issue-reporter.component.html), [issue-assignees](src/app/project/components/issues/issue-assignees/issue-assignees.component.html), [issue-priority](src/app/project/components/issues/issue-priority/issue-priority.component.html), and [issue-detail](src/app/project/components/issues/issue-detail/issue-detail.component.html).
- **Screenshots**: Before [`./qa/before/issue-detail-1920.png`](./qa/before/issue-detail-1920.png) -> After [`./qa/after/issue-detail-light-1920.png`](./qa/after/issue-detail-light-1920.png)

### 8 & 9. Due Date Native Styling & Right-Panel Control Consistency
- **Root cause**: `#issue-due-date` used full-width unpadded styling (`height: 24px`, icon pushed to right edge of `321px`), while `Status`, `Reporter`, `Priority`, and `Assignees` chips used varying `32px` heights without unified borders/padding (`button.component.scss` `.btn` `min-height: 32px` vs view-encapsulation precedence).
- **Shared fix**:
  - [src/styles.scss](src/styles.scss): Added `.j-meta-control`, `.j-date-input` (`min-height: 38px; height: 38px; min-width: 168px; width: auto; padding: 0 10px 0 12px; background: var(--surface-subtle); border: 1px solid var(--border-subtle); border-radius: 4px`), `.issue-assignee-chip` (`min-height: 38px`), and `.issue-detail-meta button.btn { min-height: 38px !important; padding: 6px 12px !important; border-radius: 4px !important; }`. Fixed `.btn-empty.is-active` dark contrast in [button.component.scss](src/app/jira-control/button/button.component.scss) (`var(--surface-accent)`).
- **Screenshots**: Before [`./qa/before/issue-detail-1920.png`](./qa/before/issue-detail-1920.png) -> After Light [`./qa/after/issue-detail-light-1920.png`](./qa/after/issue-detail-light-1920.png), After Dark [`./qa/after/issue-detail-dark-compact-1440.png`](./qa/after/issue-detail-dark-compact-1440.png), Full Page [`./qa/after/full-issue-page-1440.png`](./qa/after/full-issue-page-1440.png)

---

## Anything Not Changed / Notes
- All 9 defects were resolved cleanly with zero backend, route, or data-shape changes.
- Premature validation (`isSummaryInvalid`) waits for real user pointer/key/input interaction (`userInteractedTitle`) or a submit attempt (`submitAttempted`), avoiding spurious red borders during Angular modal/focus-trap/Quill initialization.

---

## Automated Verification Summary

- **`e2e/modal-alignment.spec.ts` (`npx playwright test -c e2e/playwright.config.ts modal-alignment.spec.ts --project=chromium`)**: **7/7 passed** (`1920x1080`, `1440x900`, `1024x768`, `768x1024`, `375x812`, Dark + `?density=compact` + axe checks, full-page `/project/issue/:id` route).
- **`npm run lint`**: **PASS** (0 errors).
- **`npm run typecheck`**: **PASS** (0 errors under strict `noImplicitAny`).
- **`npm test` (`vitest run`)**: **24/24 files, 48/48 tests passed**.
- **`npm run a11y`**: **8/8 Playwright axe checks passed** (0 serious/critical violations across Light & Dark themes).
- **`npm run e2e`**: **14/14 Chromium desktop & WebKit `375x812` mobile Playwright E2E tests passed**.
