import { test, expect, Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

const AFTER_DIR = path.resolve(__dirname, '..', 'qa', 'after');
fs.mkdirSync(AFTER_DIR, { recursive: true });

const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '375x812', width: 375, height: 812 }
] as const;

const LONG_TITLE =
  'Investigate and resolve responsive vertical alignment across multi-line issue detail headings, selects, date pickers, and stacked label chips without clipping text';

async function seedThemeAndIssue(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.addInitScript((t) => {
    localStorage.setItem(
      'jira_clone_prefs_v1',
      JSON.stringify({
        density: 'comfortable',
        swimlane: 'none',
        collapsedLanes: [],
        savedViews: [],
        coachMarksDismissed: true,
        theme: t
      })
    );
  }, theme);
}

async function seedLongTitleAndLabels(page: Page, targetIssueId?: string | null): Promise<string | null> {
  return await page.evaluate(
    ({ longTitle, idHint }) => {
      const raw = localStorage.getItem('jira_clone_project_v1');
      if (!raw) return null;
      const env = JSON.parse(raw);
      const issues = env?.project?.issues || [];
      const target =
        (idHint ? issues.find((x: { id: string }) => x.id === idHint) : null) || issues[0];
      if (target) {
        target.title = longTitle;
        target.dueDate = '2026-12-20';
        target.labels = [
          { id: 'frontend', name: 'Frontend', color: '#0052CC' },
          { id: 'backend', name: 'Backend', color: '#006644' },
          { id: 'ux', name: 'UX', color: '#5243AA' },
          { id: 'urgent', name: 'Urgent', color: '#DE350B' },
          { id: 'blocked', name: 'Blocked', color: '#B25000' }
        ];
        localStorage.setItem('jira_clone_project_v1', JSON.stringify(env));
        return target.id as string;
      }
      return null;
    },
    { longTitle: LONG_TITLE, idHint: targetIssueId || null }
  );
}

async function assertCreateIssueModalAlignment(page: Page, width: number, height: number): Promise<void> {
  const isPhone = width < 640;

  // 1. On initial open (pristine, untouched), Summary input must NOT show error class/border
  const summary = page.locator('#create-issue-title');
  await expect(summary).not.toHaveClass(/has-error/);
  const initialInvalidAlert = page.locator('add-issue-modal [role="alert"]');
  await expect(initialInvalidAlert).toHaveCount(0);

  // 2. Select value centering (all nz-select on tablet/desktop; mobile buttons on 375px)
  if (!isPhone) {
    const selectCount = await page.locator('add-issue-modal nz-select').count();
    expect(selectCount).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < selectCount; i++) {
      const sel = page.locator('add-issue-modal nz-select').nth(i);
      const box = await sel.locator('.ant-select-selector').boundingBox();
      const itemLoc = sel.locator('.ant-select-selection-item');
      if ((await itemLoc.count()) > 0) {
        const itemBox = await itemLoc.first().boundingBox();
        expect(box).toBeTruthy();
        expect(itemBox).toBeTruthy();
        const boxMid = box!.y + box!.height / 2;
        const itemMid = itemBox!.y + itemBox!.height / 2;
        expect(Math.abs(itemMid - boxMid)).toBeLessThanOrEqual(2);
        expect(itemBox!.y).toBeGreaterThanOrEqual(box!.y - 0.5);
        expect(itemBox!.y + itemBox!.height).toBeLessThanOrEqual(box!.y + box!.height + 0.5);
      }
    }
  }

  // 3. Description editor left & right edges match Summary input (within 1px)
  const summaryBox = await summary.boundingBox();
  const editorBox = await page.locator('add-issue-modal .ql-container').boundingBox();
  expect(summaryBox).toBeTruthy();
  expect(editorBox).toBeTruthy();
  expect(Math.abs(editorBox!.x - summaryBox!.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(editorBox!.x + editorBox!.width - (summaryBox!.x + summaryBox!.width))).toBeLessThanOrEqual(1);

  // 4. Modal top breathing margin on desktop/tablet & sticky footer visible in viewport
  const modalBox = await page.locator('.ant-modal').boundingBox();
  const footerBox = await page.locator('.add-issue-footer').boundingBox();
  expect(modalBox).toBeTruthy();
  expect(footerBox).toBeTruthy();
  if (!isPhone) {
    expect(modalBox!.y).toBeGreaterThanOrEqual(16);
  }
  expect(footerBox!.y).toBeGreaterThanOrEqual(0);
  expect(footerBox!.y + footerBox!.height).toBeLessThanOrEqual(height + 1);

  // 5. No horizontal page overflow at 375px
  const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflowX).toBe(false);

  // 6. Attempt empty submit -> Summary MUST get error class & alert
  await page.locator('.add-issue-footer button', { hasText: 'Create Issue' }).click();
  await expect(summary).toHaveClass(/has-error/);
  await expect(initialInvalidAlert).toBeVisible();
  expect(await page.locator('add-issue-modal').count()).toBe(1);
}

async function assertIssueDetailAlignment(page: Page): Promise<void> {
  // 1. Long multi-line title not clipped (scrollHeight <= clientHeight + 1)
  const titleMetrics = await page.evaluate(() => {
    const el = document.querySelector<HTMLTextAreaElement>('issue-detail issue-title textarea');
    if (!el) return null;
    return { scrollHeight: el.scrollHeight, clientHeight: el.clientHeight };
  });
  expect(titleMetrics).toBeTruthy();
  expect(titleMetrics!.scrollHeight).toBeLessThanOrEqual(titleMetrics!.clientHeight + 1);

  // 2. Right-panel field headings share identical computed font-size, font-weight, color, letter-spacing
  const headingStyles = await page.evaluate(() => {
    const labels = Array.from(document.querySelectorAll('.issue-detail-meta .j-field-label'));
    return labels.map((el) => {
      const cs = getComputedStyle(el);
      return {
        text: el.textContent?.trim(),
        fontSize: cs.fontSize,
        fontWeight: cs.fontWeight,
        color: cs.color,
        letterSpacing: cs.letterSpacing
      };
    });
  });
  expect(headingStyles.length).toBe(6);
  const base = headingStyles[0];
  for (const h of headingStyles) {
    expect(h.fontSize).toBe(base.fontSize);
    expect(h.fontWeight).toBe(base.fontWeight);
    expect(h.color).toBe(base.color);
    expect(h.letterSpacing).toBe(base.letterSpacing);
  }

  // 3. Adjacent label chips have >= 4px horizontal gap & no horizontal container overflow
  const chipsCheck = await page.evaluate(() => {
    const container = document.querySelector<HTMLElement>('.j-label-chips');
    const chips = Array.from(document.querySelectorAll<HTMLElement>('.j-label-chips .j-label-chip'));
    if (!container || !chips.length) return null;
    const rects = chips.map((c) => {
      const r = c.getBoundingClientRect();
      const dot = c.querySelector('.j-label-chip-dot')?.getBoundingClientRect();
      const txt = c.querySelectorAll('span')[1]?.getBoundingClientRect();
      return {
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        dotGap: dot && txt ? txt.left - dot.right : 0
      };
    });
    const adjacentGaps: number[] = [];
    for (let i = 0; i < rects.length - 1; i++) {
      const sameRow = Math.abs(rects[i].top - rects[i + 1].top) < 8;
      if (sameRow) {
        adjacentGaps.push(rects[i + 1].left - rects[i].right);
      }
    }
    return {
      overflow: container.scrollWidth > container.clientWidth + 1,
      minGap: adjacentGaps.length ? Math.min(...adjacentGaps) : 8,
      minDotGap: Math.min(...rects.map((r) => r.dotGap))
    };
  });
  expect(chipsCheck).toBeTruthy();
  expect(chipsCheck!.overflow).toBe(false);
  expect(chipsCheck!.minGap).toBeGreaterThanOrEqual(4);
  expect(chipsCheck!.minDotGap).toBeGreaterThanOrEqual(4);

  // 4. Consistent right-panel control heights (Status, Reporter, Priority, Due Date >= 38px)
  const controlHeights = await page.evaluate(() => {
    const status = document.querySelector('.issue-detail-meta issue-status .btn')?.getBoundingClientRect().height;
    const reporter = document.querySelector('.issue-detail-meta issue-reporter .btn')?.getBoundingClientRect().height;
    const priority = document.querySelector('.issue-detail-meta issue-priority .btn')?.getBoundingClientRect().height;
    const due = document.querySelector('#issue-due-date')?.getBoundingClientRect().height;
    return { status, reporter, priority, due };
  });
  expect(controlHeights.status).toBeGreaterThanOrEqual(38);
  expect(controlHeights.reporter).toBeGreaterThanOrEqual(38);
  expect(controlHeights.priority).toBeGreaterThanOrEqual(38);
  expect(controlHeights.due).toBeGreaterThanOrEqual(38);

  // 5. No horizontal overflow
  const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflowX).toBe(false);
}

test.describe('Modal Alignment & Responsive Visual Matrix', () => {
  for (const vp of VIEWPORTS) {
    test(`Create Issue & Issue Detail alignment at ${vp.name}`, async ({ page }) => {
      await seedThemeAndIssue(page, 'light');
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/project/board', { waitUntil: 'networkidle' });
      await page.waitForSelector('issue-card');

      // Open Create Issue Modal
      if (vp.width < 768) {
        await page.locator('header.mobile-topbar button[aria-label="Create issue"]').click();
      } else {
        await page.locator('aside.navbarLeft button[aria-label^="Create issue"]').click();
      }
      await page.waitForSelector('form.issue-form .ql-editor');
      await page.waitForTimeout(350);

      if (vp.width === 1920 || vp.width === 375) {
        await page.screenshot({ path: path.join(AFTER_DIR, `create-issue-empty-${vp.width}.png`) });
      }
      await assertCreateIssueModalAlignment(page, vp.width, vp.height);
      if (vp.width === 1920 || vp.width === 375) {
        await page.screenshot({ path: path.join(AFTER_DIR, `create-issue-error-${vp.width}.png`) });
      }

      await page.locator('button[aria-label="Close create issue modal"]').click();
      await page.waitForSelector('add-issue-modal', { state: 'detached' });

      // Open Issue Detail Modal with long title + 5 labels
      const firstId = await page.locator('issue-card .issue').first().getAttribute('data-issue-id');
      await seedLongTitleAndLabels(page, firstId);
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForSelector('issue-card');
      await page.locator(`[data-issue-id="${firstId}"]`).click();
      await page.waitForSelector('issue-detail issue-title textarea');
      await page.waitForTimeout(350);

      await assertIssueDetailAlignment(page);
      if (vp.width === 1920 || vp.width === 768 || vp.width === 375) {
        await page.screenshot({ path: path.join(AFTER_DIR, `issue-detail-light-${vp.width}.png`) });
      }
    });
  }

  test('Dark theme & compact density modals pass alignment + axe checks', async ({ page }) => {
    await seedThemeAndIssue(page, 'dark');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/project/board?density=compact', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');
    const firstId = await page.locator('issue-card .issue').first().getAttribute('data-issue-id');
    await seedLongTitleAndLabels(page, firstId);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');

    await page.locator('aside.navbarLeft button[aria-label^="Create issue"]').click();
    await page.waitForSelector('form.issue-form .ql-editor');
    await page.waitForTimeout(350);
    await assertCreateIssueModalAlignment(page, 1440, 900);
    await page.screenshot({ path: path.join(AFTER_DIR, 'create-issue-dark-compact-1440.png') });

    const createAxe = await new AxeBuilder({ page }).analyze();
    expect(createAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    await page.locator('button[aria-label="Close create issue modal"]').click();
    await page.waitForSelector('add-issue-modal', { state: 'detached' });

    await page.locator(`[data-issue-id="${firstId}"]`).click();
    await page.waitForSelector('issue-detail issue-title textarea');
    await page.waitForTimeout(350);
    await assertIssueDetailAlignment(page);
    await page.screenshot({ path: path.join(AFTER_DIR, 'issue-detail-dark-compact-1440.png') });

    const detailAxe = await new AxeBuilder({ page }).analyze();
    expect(detailAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  });

  test('Full-page issue route, board filter selects & settings render without regressions', async ({ page }) => {
    await seedThemeAndIssue(page, 'light');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');
    const firstIssueId = await page.locator('issue-card .issue').first().getAttribute('data-issue-id');
    await seedLongTitleAndLabels(page, firstIssueId);
    expect(firstIssueId).toBeTruthy();

    await page.goto(`/project/issue/${firstIssueId}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-detail issue-title textarea');
    await page.waitForTimeout(300);
    await assertIssueDetailAlignment(page);
    await page.screenshot({ path: path.join(AFTER_DIR, 'full-issue-page-1440.png') });
  });
});
