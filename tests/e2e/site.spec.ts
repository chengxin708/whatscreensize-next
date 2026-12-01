import { test, expect } from '@playwright/test';

test.describe('step ① size', () => {
  test('works out the size from the tape and moves on to step ②', async ({ page, isMobile }) => {
    test.skip(!!isMobile, 'phones walk the wizard');
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/How far is your couch/);
    await expect(page.getByText('65-inch TV', { exact: true }).filter({ visible: true })).toBeVisible(); // default 9 ft

    const tape = page.getByRole('slider');
    await tape.focus();
    for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowRight');
    await expect(page.getByText('85-inch TV', { exact: true }).filter({ visible: true })).toBeVisible();
    await expect(page).toHaveURL(/d=3\.51/);

    await page.getByRole('link', { name: 'Next: the best 85-inch TVs' }).click();
    await expect(page).toHaveURL(/\/tv\/85\?.*d=3\.51/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('The best 85-inch TVs');
  });
});

test('the three steps carry your answers through to "before you buy"', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'phones walk the wizard');
  await page.goto('/?d=2.74');
  await page.getByRole('button', { name: 'On a TV stand' }).click();
  await page.getByLabel('TV stand width').fill('55');
  await page.getByRole('link', { name: 'Next: the best 65-inch TVs' }).click();

  // step ②
  const steps = page.getByRole('navigation', { name: 'Buying steps' });
  await expect(steps.locator('[aria-current="step"]')).toContainText('Best TVs');
  await expect(page.getByText(/From 9 ft: right size, on a 55 in stand/)).toBeVisible();
  await page.getByRole('button', { name: 'Games' }).click();
  await expect(page.locator('article').filter({ visible: true }).first()).toContainText(/for games/i);

  // budget filter narrows the picks
  await page.getByRole('button', { name: 'Up to $1,000' }).click();
  for (const p of await page.locator('article .cond.num').allTextContents()) {
    expect(Number(p.replace(/[$,]/g, ''))).toBeLessThanOrEqual(1000);
  }

  // step ③
  await page.locator('article').filter({ visible: true }).first().getByRole('link', { name: 'Choose this TV' }).click();
  await expect(steps.locator('[aria-current="step"]')).toContainText('Before you buy');
  await expect(page.getByRole('heading', { name: 'Before you buy' })).toBeVisible();
  await expect(page.getByText(/is the right size from 9 ft/)).toBeVisible();
  await expect(page.getByText(/(fits your 55 in stand|wider than your 55 in stand|stand measurements yet|inner position)/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Price', exact: true })).toBeVisible();

  // step ① is one click back, with the answers kept
  await steps.getByRole('link', { name: /TV size/ }).click();
  await expect(page.getByLabel('TV stand width')).toHaveValue('55');
});

test('size page lists every TV and links to step ③', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'phones: covered by the wizard test');
  await page.goto('/tv/65');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The best 65-inch TVs');
  await expect(page.getByRole('link', { name: 'Not sure about the size? Start with step 1' })).toBeVisible();
  const rows = page.locator('#all-title + p + ul > li');
  expect(await rows.count()).toBeGreaterThan(10);
  await rows.first().getByRole('link').first().click();
  await expect(page).toHaveURL(/\/tv\/65\/[a-z0-9-]+/);
  await expect(page.getByRole('heading', { name: 'Specs and scores' })).toBeVisible();
});

test('language switch keeps you on the same page', async ({ page, isMobile }) => {
  await page.goto('/tv/65');
  // phones run the flow full screen; the language sits in the app bar's menu
  if (isMobile) {
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('dialog').getByRole('link', { name: '中文' }).click();
  } else {
    await page.getByRole('link', { name: 'Switch to Chinese' }).click();
  }
  await expect(page).toHaveURL(/\/zh\/tv\/65$/);
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText(isMobile ? '65 寸电视推荐' : '65 寸电视怎么选');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  if (isMobile) {
    await page.getByRole('button', { name: '菜单' }).click();
    await page.getByRole('dialog').getByRole('link', { name: 'English' }).click();
  } else {
    await page.getByRole('link', { name: '切换到英文' }).click();
  }
  await expect(page).toHaveURL(/\/tv\/65$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('monitor steps: distance → picks → before you buy, with arms that fit', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'phones walk the monitor wizard');
  await page.goto('/monitor?cm=70');
  await expect(page.getByText(/You need about 125 pixels per inch/)).toBeVisible();
  await page.getByRole('button', { name: 'About 27"' }).click();
  await page.getByRole('button', { name: 'Fast games' }).click();
  await page.getByRole('link', { name: 'Next: monitors for your desk' }).click();

  // step ②
  await expect(page).toHaveURL(/\/monitor\/best\?.*cm=70/);
  const steps = page.getByRole('navigation', { name: 'Buying steps' });
  await expect(steps.locator('[aria-current="step"]')).toContainText('Best monitors');
  await expect(page.getByText(/you need about 125 PPI/)).toBeVisible();
  const first = page.locator('article').filter({ visible: true }).first();
  await expect(first).toContainText(/27"|26\.5"/);
  await expect(first).toContainText(/Hz/);
  await expect(page.getByRole('heading', { name: 'Monitor arms and stands' })).toBeVisible();

  // step ③
  await first.getByRole('link', { name: 'Choose this monitor' }).click();
  await expect(page).toHaveURL(/\/monitor\/[a-z0-9-]+\?.*use=esports/);
  await expect(steps.locator('[aria-current="step"]')).toContainText('Before you buy');
  await expect(page.getByRole('heading', { name: 'Sharpness from your seat' })).toBeVisible();
  await expect(page.getByText(/PPI is (sharp|close|soft)/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'For fast games' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Price', exact: true })).toBeVisible();
});

test('distance page answers "what size TV for 10 feet"', async ({ page }) => {
  await page.goto('/tv-size/10-feet');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What size TV for 10 feet?');
  await expect(page.getByText('75-inch TV', { exact: true }).filter({ visible: true })).toBeVisible();
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((t) => t.includes('"FAQPage"'))).toBe(true);
  await page.getByRole('link', { name: 'Measure your exact distance' }).click();
  await expect(page).toHaveURL(/\?d=3\.05/);
});

test('nav: TV and Monitors on top, the steps below as each section’s sub-navigation', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'on phones the home page is the wizard');
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true });
  const steps = page.getByRole('navigation', { name: 'Buying steps' });
  await expect(nav.locator('[aria-current="page"]')).toHaveText('TV');
  await expect(steps.locator('[aria-current="step"]')).toContainText('TV size');

  // work out 85", then "Best TVs" goes to that size
  await page.getByRole('slider').focus();
  for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByText('85-inch TV', { exact: true }).filter({ visible: true })).toBeVisible();
  await steps.getByRole('link', { name: /Best TVs/ }).click();
  await expect(page).toHaveURL(/\/tv\/85(\?|$)/);
  await expect(nav.locator('[aria-current="page"]')).toHaveText('TV');

  // size tabs switch the page
  await page.getByRole('navigation', { name: 'Screen size' }).getByRole('link', { name: '75"' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The best 75-inch TVs');

  // Monitors is its own section with its own steps
  await nav.getByRole('link', { name: 'Monitors' }).click();
  await expect(page).toHaveURL(/\/monitor$/);
  await expect(nav.locator('[aria-current="page"]')).toHaveText('Monitors');
  await expect(steps.locator('[aria-current="step"]')).toContainText('Monitor size');
});

test('TV stand: a typical 71 in stand to start, balance on the wall, feet and balance on the stand', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'phones set the stand on the wizard’s placement screen');
  await page.goto('/?d=3.05');
  await expect(page.getByText('75-inch TV', { exact: true }).filter({ visible: true })).toBeVisible();

  // on the wall (default): judged against a typical stand until you give yours
  const width = page.getByLabel('TV stand width');
  await expect(width).toHaveValue('71');
  await expect(page.getByText(/almost as wide as a typical 71 in TV stand/)).toBeVisible();
  await width.fill('90');
  await expect(page.getByText(/looks balanced with your 90 in TV stand/)).toBeVisible();
  await expect(page).toHaveURL(/place=wall&stand=90/);
  await width.fill('60');
  await expect(page.getByText(/looks top-heavy above it/)).toBeVisible();

  // on the stand: same width carries over
  await page.getByRole('button', { name: 'On a TV stand' }).click();
  await expect(width).toHaveValue('60');
  await expect(page.getByText(/6 in wider than your stand/)).toBeVisible();
  await expect(page.getByText(/55" is the largest size that looks balanced with this stand/)).toBeVisible();
  await expect(page).toHaveURL(/place=stand&stand=60/);
});

test('phones: the size and model questions come one screen at a time', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'desktop shows each step on one screen');
  await page.goto('/?d=2.74');
  const heading = page.locator('[role="heading"][aria-level="1"]').filter({ visible: true });
  await expect(heading).toHaveText(/How far is your couch/);
  await expect(page.getByText('1/5')).toBeVisible();

  // ① distance: 9 ft → 10 ft on the ruler
  await page.getByRole('slider').focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: 'Next', exact: true }).click();

  // ② size
  await expect(page.getByText('2/5')).toBeVisible();
  await expect(heading).toHaveText('From 10 ft, how big?');
  await page.getByRole('radio', { name: /85"/ }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();

  // ③ placement
  await expect(heading).toHaveText('Where will it go?');
  await page.getByRole('radio', { name: /On a TV stand/ }).click();
  const stand = page.getByRole('slider', { name: 'TV stand width' });
  await stand.focus();
  for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowRight'); // 71 → 80 in
  await expect(page.getByText(/almost as wide as your 80 in TV stand/).filter({ visible: true })).toBeVisible();
  await page.getByRole('link', { name: 'See the best 85" TVs' }).click();

  // ④ use and ⑤ budget/brand, on the size page
  await expect(page).toHaveURL(/\/tv\/85\?.*#use$/);
  await expect(heading).toHaveText('What will you watch most?');
  await page.getByRole('radio', { name: /Games/ }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(heading).toHaveText('Any budget or brand in mind?');
  await page.getByRole('button', { name: 'Show my picks' }).click();

  // the picks, with the answers and a way back to them
  await expect(page.getByText('Games, any budget, all brands')).toBeVisible();
  await expect(page.locator('article').filter({ visible: true }).first()).toContainText(/for games/i);
  await page.goBack();
  await expect(heading).toHaveText('Any budget or brand in mind?');
});

test('phones: the monitor questions come one screen at a time', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'desktop shows each step on one screen');
  await page.goto('/monitor?cm=70');
  const heading = page.locator('[role="heading"][aria-level="1"]').filter({ visible: true });
  await expect(heading).toHaveText('How far are your eyes from the monitor?');
  await expect(page.getByText('1/4')).toBeVisible();
  await expect(page.getByText('125 PPI', { exact: true }).filter({ visible: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();

  // screen size, each option saying what looks sharp from here
  await expect(heading).toHaveText('Which screen size?');
  const r27 = page.getByRole('radio', { name: /About 27"/ });
  await expect(r27).toContainText(/Sharp from here: .*4K/);
  await r27.click();
  await page.getByRole('link', { name: 'See monitors for your desk' }).click();

  // use, then budget and brand, on the picks page
  await expect(page).toHaveURL(/\/monitor\/best\?.*#use$/);
  await expect(heading).toHaveText('What will you use it for most?');
  await page.getByRole('radio', { name: /Work and coding/ }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(heading).toHaveText('Any budget or brand in mind?');
  await page.getByRole('button', { name: 'Show my picks' }).click();

  await expect(page.getByText('Work and coding, About 27", any budget, all brands')).toBeVisible();
  await expect(page.locator('article').filter({ visible: true }).first()).toContainText(/27"|26\.5"/);
});
