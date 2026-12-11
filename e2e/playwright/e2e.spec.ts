import { test, expect } from '@playwright/test';

test.describe('Kanban Tracker E2E Flows', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('e2e-initialized')) {
        localStorage.clear();
        sessionStorage.setItem('e2e-initialized', '1');
      }
    });
  });

  test('Create issue via modal, inline edit title, and persist across reload', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name.includes('mobile');
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');

    if (isMobile) {
      await page.locator('header.mobile-topbar button[aria-label="Create issue"]').click();
    } else {
      await page.locator('aside.navbarLeft button[aria-label^="Create issue"]').click();
    }

    await page.waitForSelector('form.issue-form');
    const summaryInput = page.locator('form.issue-form input.form-input').first();
    await summaryInput.fill('E2E Created Ticket');
    await page.locator('.add-issue-footer button', { hasText: 'Create Issue' }).click();

    const createdCard = page.locator('issue-card .issue', { hasText: 'E2E Created Ticket' }).first();
    await expect(createdCard).toBeVisible();

    await createdCard.click();
    await page.waitForSelector('issue-title textarea');
    const titleBox = page.locator('issue-title textarea');
    await titleBox.fill('E2E Renamed Ticket');
    await titleBox.press('Enter');

    await page.locator('issue-detail button[aria-label="Close issue detail"]').click();
    await expect(page.locator('issue-card .issue', { hasText: 'E2E Renamed Ticket' })).toBeVisible();

    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('issue-card .issue', { hasText: 'E2E Renamed Ticket' })).toBeVisible();
  });

  test('Move issue via Move-to menu/bottom-sheet and Undo via toast', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name.includes('mobile');
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');

    const backlogCard = page.locator('[id="Backlog"] issue-card .issue').first();
    const issueId = await backlogCard.getAttribute('data-issue-id');
    expect(issueId).toBeTruthy();

    await backlogCard.locator('.card-move-btn').click();
    if (isMobile) {
      await page.waitForSelector('.bottom-sheet-panel');
      await page.locator('.bottom-sheet-panel button.bottom-sheet-option', { hasText: 'Done' }).click();
    } else {
      await page.waitForSelector('.ant-dropdown-menu');
      await page.locator('.ant-dropdown-menu-item', { hasText: 'Done' }).click();
    }

    await expect(page.locator(`[id="Done"] [data-issue-id="${issueId}"]`)).toBeVisible();
    await expect(page.locator('.undo-toast-host')).toBeVisible();

    await page.locator('.undo-toast-action').click();
    await expect(page.locator(`[id="Backlog"] [data-issue-id="${issueId}"]`)).toBeVisible();
  });

  test('Keyboard drag-and-drop move with Space + ArrowRight + Space', async ({ page }) => {
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');

    const card = page.locator('[id="Backlog"] issue-card .issue').first();
    const issueId = await card.getAttribute('data-issue-id');
    expect(issueId).toBeTruthy();

    await card.focus();
    await page.keyboard.press('Space');
    await expect(page.locator(`[data-issue-id="${issueId}"].is-grabbed`)).toBeVisible();

    await page.keyboard.press('ArrowRight');
    await expect(page.locator(`[id="Selected"] [data-issue-id="${issueId}"].is-grabbed`)).toBeVisible();

    await page.keyboard.press('Space');
    await expect(page.locator(`[id="Selected"] [data-issue-id="${issueId}"]`)).toBeVisible();
  });

  test('Pointer drag-and-drop move via drag handle', async ({ page }) => {
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');

    const card = page.locator('[id="Backlog"] issue-card .issue').first();
    const issueId = await card.getAttribute('data-issue-id');
    const handle = card.locator('.card-drag-handle');
    const targetList = page.locator('[id="Selected"]');

    const srcBox = await handle.boundingBox();
    const dstBox = await targetList.boundingBox();
    expect(srcBox).toBeTruthy();
    expect(dstBox).toBeTruthy();

    await page.mouse.move(srcBox!.x + srcBox!.width / 2, srcBox!.y + srcBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(srcBox!.x + srcBox!.width / 2 + 12, srcBox!.y + srcBox!.height / 2, { steps: 4 });
    await page.waitForTimeout(300);
    await page.mouse.move(dstBox!.x + dstBox!.width / 2, dstBox!.y + 80, { steps: 12 });
    await page.mouse.up();

    await expect(page.locator(`[id="Selected"] [data-issue-id="${issueId}"]`)).toBeVisible();
  });

  test('Filters sync with URL query parameters and survive reload', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name.includes('mobile');
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');

    const searchSelector = isMobile ? '.mobile-board-search input' : '.board-search-input input';
    await page.fill(searchSelector, 'Spotify');
    await expect(page).toHaveURL(/q=Spotify/);

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');
    expect(await page.locator('issue-card').count()).toBeGreaterThanOrEqual(1);
    expect(await page.locator('issue-card').count()).toBeLessThan(10);
  });

  test('Command Palette and Theme Toggle persist Dark theme across reload', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name.includes('mobile');
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');

    if (isMobile) {
      await page.locator('header.mobile-topbar button[aria-label="Open command palette"]').click();
    } else {
      await page.keyboard.press('Control+k');
    }

    await page.waitForSelector('command-palette');
    await page.locator('command-palette input').fill('Theme: Dark');
    await page.locator('command-palette li[role="option"]', { hasText: 'Theme: Dark' }).click();

    await expect(page.locator('html')).toHaveClass(/theme-dark/);

    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveClass(/theme-dark/);
  });

  test('Mobile navigation drawer navigates cleanly with zero horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');

    const overflowBoard = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflowBoard).toBe(false);

    await page.locator('button[aria-label="Open navigation menu"]').click();
    await page.waitForSelector('.mobile-drawer-panel');
    await page.locator('.mobile-drawer-panel a', { hasText: 'Project Settings' }).click();

    await expect(page).toHaveURL(/\/project\/settings/);
    await page.waitForSelector('form.project-form');

    const overflowSettings = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflowSettings).toBe(false);
  });
});
