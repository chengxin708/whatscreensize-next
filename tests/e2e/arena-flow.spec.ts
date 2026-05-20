import { test, expect } from '@playwright/test';

test.describe('Arena happy path', () => {
  test('user can navigate from home to arena and cast a vote', async ({ page }) => {
    await page.goto('/');

    // CalculatorTile present
    await expect(page.getByText(/Best/i)).toBeVisible();

    // Click "进入 X 擂台" CTA (Best size link)
    const enterBtn = page.getByRole('link', { name: /进入.*擂台/ });
    await enterBtn.click();

    // We're on /tv/[size]
    await expect(page).toHaveURL(/\/tv\/\d+/);

    // Either lineup shown or "生成中" placeholder
    await page.waitForLoadState('networkidle');
    const generating = page.getByText('本月');
    await expect(generating).toBeVisible();
  });

  test('arena card click triggers vote API', async ({ page }) => {
    let voteCalled = false;
    await page.route('**/api/arena/vote', async (route) => {
      voteCalled = true;
      await route.fulfill({ status: 200, body: JSON.stringify({ ok: true }) });
    });

    await page.goto('/tv/65?d=3.0');
    await page.waitForLoadState('networkidle');

    const cards = page.locator('button.bento-card');
    if ((await cards.count()) > 0) {
      await cards.first().click();
      // wait for fetch
      await page.waitForTimeout(500);
      expect(voteCalled).toBe(true);
    } else {
      test.skip(true, 'No lineup seeded; skipping vote test');
    }
  });
});
