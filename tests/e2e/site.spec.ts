import { test, expect } from '@playwright/test';

test.describe('home calculator', () => {
  test('recommends a size and three TVs, and follows the tape', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/How far is your couch/);

    // default 9 ft → 65"
    await expect(page.getByText('65-inch TV', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: '65-inch TVs worth buying' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Best picture' })).toBeVisible();

    // keyboard on the tape: 9 ft → 11 ft 6 in
    const tape = page.getByRole('slider');
    await tape.focus();
    for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowRight');
    await expect(page.getByText('85-inch TV', { exact: true })).toBeVisible();

    // the 85" data file loads and the picks switch over
    await expect(page.getByRole('heading', { name: '85-inch TVs worth buying' })).toBeVisible();
    await expect(page.locator('article').first()).toContainText(/\$/);
    await expect(page).toHaveURL(/d=3\.51/);
  });

  test('budget filter narrows the picks', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Up to $1,000' }).click();
    const prices = await page.locator('article .cond.num').allTextContents();
    for (const p of prices) {
      expect(Number(p.replace(/[$,]/g, ''))).toBeLessThanOrEqual(1000);
    }
  });
});

test('size page ranks every TV and links to model pages', async ({ page }) => {
  await page.goto('/tv/65?d=2.74');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The best 65-inch TVs');
  await expect(page.getByText(/From your seat .*Right size/)).toBeVisible();
  const rows = page.locator('tbody tr');
  expect(await rows.count()).toBeGreaterThan(10);
  await rows.first().getByRole('link').click();
  await expect(page).toHaveURL(/\/tv\/65\/[a-z0-9-]+$/);
  await expect(page.getByRole('heading', { name: 'Specs' })).toBeVisible();
});

test('language switch keeps you on the same page', async ({ page }) => {
  await page.goto('/tv/65');
  await page.getByRole('link', { name: 'Switch to Chinese' }).click();
  await expect(page).toHaveURL(/\/zh\/tv\/65$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('65 寸电视怎么选');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await page.getByRole('link', { name: '切换到英文' }).click();
  await expect(page).toHaveURL(/\/tv\/65$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('monitor finder: picks for your distance and use, with model pages', async ({ page }) => {
  await page.goto('/monitor?cm=70');
  await expect(page.getByText(/You need about 125 pixels per inch/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Top pick' })).toBeVisible();

  await page.getByRole('button', { name: 'Fast games' }).click();
  await page.getByRole('button', { name: 'About 27"' }).click();
  await expect(page).toHaveURL(/use=esports/);
  const first = page.locator('article').first();
  await expect(first).toContainText(/27"|26\.5"/);
  await expect(first).toContainText(/Hz/);

  await first.getByRole('link', { name: 'Details' }).click();
  await expect(page).toHaveURL(/\/monitor\/[a-z0-9-]+$/);
  await expect(page.getByRole('heading', { name: 'Specs' })).toBeVisible();
  await expect(page.getByText(/Pixels disappear from \d+ cm/)).toBeVisible();
});

test('distance page answers "what size TV for 10 feet"', async ({ page }) => {
  await page.goto('/tv-size/10-feet');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What size TV for 10 feet?');
  await expect(page.getByText('75-inch TV', { exact: true })).toBeVisible();
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((t) => t.includes('"FAQPage"'))).toBe(true);
  await page.getByRole('link', { name: 'Measure your exact distance' }).click();
  await expect(page).toHaveURL(/\?d=3\.05/);
});

test('nav: one section highlighted, and "Best TVs" returns to the size you worked out', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true });
  await expect(nav.locator('[aria-current="page"]')).toHaveText('TV size');

  // work out 85" on the calculator, then go to Best TVs
  await page.getByRole('slider').focus();
  for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByText('85-inch TV', { exact: true })).toBeVisible();
  await nav.getByRole('link', { name: 'Best TVs' }).click();
  await expect(page).toHaveURL(/\/tv\/85$/);
  await expect(nav.locator('[aria-current="page"]')).toHaveText('Best TVs');

  // size tabs switch the page
  await page.getByRole('navigation', { name: 'Screen size' }).getByRole('link', { name: '75"' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The best 75-inch TVs');
});

test('TV stand width: warns when the TV is wider than the stand', async ({ page }) => {
  await page.goto('/?d=3.05');
  await expect(page.getByText('75-inch TV', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'On a TV stand' }).click();
  const width = page.getByLabel('Stand width');
  await expect(width).toHaveValue('77'); // 75" TV: starts from the stand the room view already shows
  await width.fill('60');
  await expect(page.getByText(/6 in wider than your stand/)).toBeVisible();
  await expect(page.getByText(/65" is the largest size that stays within the stand/)).toBeVisible();
  await width.fill('70');
  await expect(page.getByText(/sits within your 70 in stand/)).toBeVisible();
  await expect(page).toHaveURL(/stand=70/);
});
