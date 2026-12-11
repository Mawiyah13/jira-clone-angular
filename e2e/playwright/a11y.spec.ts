import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function assertNoSeriousOrCriticalA11y(page: any, screenName: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const severe = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical'
  );
  if (severe.length > 0) {
    console.error(`[${screenName}] Severe axe violations:`, JSON.stringify(severe, null, 2));
  }
  expect(severe, `${screenName} should have 0 serious/critical axe violations`).toEqual([]);
  return results.violations;
}

test.describe('Accessibility (WCAG 2.2 AA)', () => {
  test('Board has 0 serious/critical violations and supports keyboard DnD', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');

    await assertNoSeriousOrCriticalA11y(page, 'board-desktop');

    // Keyboard DnD: Space to grab first Backlog card, ArrowRight to move to Selected, Space to drop
    const firstCard = page.locator('[id="Backlog"] issue-card .issue').first();
    const issueId = await firstCard.getAttribute('data-issue-id');
    expect(issueId).toBeTruthy();

    await firstCard.focus();
    await page.keyboard.press('Space');
    await expect(page.locator(`[data-issue-id="${issueId}"].is-grabbed`)).toBeVisible();

    await page.keyboard.press('ArrowRight');
    const movedCard = page.locator(`[id="Selected"] [data-issue-id="${issueId}"].is-grabbed`);
    await expect(movedCard).toBeVisible();
    await expect(movedCard).toBeFocused();

    await page.keyboard.press('Space');
    await expect(page.locator(`[id="Selected"] [data-issue-id="${issueId}"].is-grabbed`)).toHaveCount(0);
    await expect(page.locator(`[id="Selected"] [data-issue-id="${issueId}"]`)).toBeVisible();
  });

  test('Create issue modal has 0 serious/critical violations', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');

    await page.locator('aside.navbarLeft button[aria-label^="Create issue"]').click();
    await page.waitForSelector('form.issue-form');
    await page.waitForTimeout(300);
    await assertNoSeriousOrCriticalA11y(page, 'create-issue-modal');
  });

  test('Issue detail modal has 0 serious/critical violations', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');

    await page.locator('issue-card .issue').first().click();
    await page.waitForSelector('issue-title');
    await page.waitForTimeout(300);
    await assertNoSeriousOrCriticalA11y(page, 'issue-detail-modal');
  });

  test('Search drawer has 0 serious/critical violations', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');

    await page.locator('aside.navbarLeft button[aria-label^="Search issues"]').click();
    await page.waitForSelector('search-drawer');
    await page.waitForTimeout(300);
    await assertNoSeriousOrCriticalA11y(page, 'search-drawer');
  });

  test('Settings page has 0 serious/critical violations', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/project/settings', { waitUntil: 'networkidle' });
    await page.waitForSelector('form.project-form');
    await assertNoSeriousOrCriticalA11y(page, 'settings');
  });

  test('Full issue page has 0 serious/critical violations', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/project/issue/2021', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-title');
    await assertNoSeriousOrCriticalA11y(page, 'full-issue-page');
  });

  test('Mobile 375px board has 0 serious/critical violations and skip link works', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');
    await assertNoSeriousOrCriticalA11y(page, 'board-mobile-375');

    await page.keyboard.press('Tab');
    const skipLink = page.locator('a.skip-link');
    await expect(skipLink).toBeFocused();
  });

  test('Dark theme board, modal, and settings have 0 serious/critical violations', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'jira_clone_prefs_v1',
        JSON.stringify({
          density: 'comfortable',
          swimlane: 'none',
          collapsedLanes: [],
          savedViews: [],
          coachMarksDismissed: true,
          theme: 'dark'
        })
      );
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/project/board', { waitUntil: 'networkidle' });
    await page.waitForSelector('issue-card');
    expect(await page.evaluate(() => document.documentElement.classList.contains('theme-dark'))).toBe(true);
    await assertNoSeriousOrCriticalA11y(page, 'board-dark-desktop');

    await page.locator('issue-card .issue').first().click();
    await page.waitForSelector('issue-title');
    await page.waitForTimeout(250);
    await assertNoSeriousOrCriticalA11y(page, 'issue-detail-dark');

    await page.goto('/project/settings', { waitUntil: 'networkidle' });
    await page.waitForSelector('form.project-form');
    await assertNoSeriousOrCriticalA11y(page, 'settings-dark');
  });
});
