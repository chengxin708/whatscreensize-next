import { test, expect } from '@playwright/test';

test.describe('step ① size', () => {
  test('works out the size from the tape and moves on to step ②', async ({ page, isMobile }) => {
    test.skip(!!isMobile, 'phones use the three screens');
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/How far is your couch/);
    await expect(page.getByText('65-inch TV', { exact: true }).filter({ visible: true })).toBeVisible(); // default 9 ft

    const tape = page.getByRole('slider', { name: /^Distance/ });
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
  test.skip(!!isMobile, 'phones use the three screens');
  await page.goto('/?d=2.74');
  await page.getByRole('button', { name: 'On a TV stand' }).click();
  await page.getByLabel('TV stand width', { exact: true }).fill('55');
  await page.getByRole('link', { name: 'Next: the best 65-inch TVs' }).click();

  // step ②
  const steps = page.getByRole('navigation', { name: 'Buying steps' });
  await expect(steps.locator('[aria-current="step"]')).toContainText('Best TVs');
  await expect(page.getByText(/From 9 ft: right size, on a 55 in stand/).filter({ visible: true })).toBeVisible();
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
  await expect(page.getByText(/is the right size from 9 ft/).filter({ visible: true })).toBeVisible();
  await expect(
    page.getByText(/(fits your 55 in stand|wider than your 55 in stand|stand measurements yet|inner position)/).filter({ visible: true }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Price', exact: true })).toBeVisible();

  // step ① is one click back, with the answers kept
  await steps.getByRole('link', { name: /TV size/ }).click();
  await expect(page.getByLabel('TV stand width', { exact: true })).toHaveValue('55');
});

test('size page lists every TV and links to step ③', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'phones: covered by the three-screens test');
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
  // phones run the flow full screen without the site header; the switch is in the footer
  const toZh = isMobile
    ? page.getByRole('contentinfo').getByRole('link', { name: 'Switch to Chinese' })
    : page.getByRole('link', { name: 'Switch to Chinese' });
  await toZh.click();
  await expect(page).toHaveURL(/\/zh\/tv\/65$/);
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('65 寸电视怎么选');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  const toEn = isMobile
    ? page.getByRole('contentinfo').getByRole('link', { name: '切换到英文' })
    : page.getByRole('link', { name: '切换到英文' });
  await toEn.click();
  await expect(page).toHaveURL(/\/tv\/65$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('monitor steps: distance → picks → before you buy, with arms that fit', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'phones use the three screens');
  await page.goto('/monitor?cm=70');
  await expect(page.getByText(/You need about 125 pixels per inch/).filter({ visible: true })).toBeVisible();
  await page.getByRole('button', { name: 'About 27"' }).click();
  await page.getByRole('button', { name: 'Fast games' }).click();
  await page.getByRole('link', { name: 'Next: monitors for your desk' }).click();

  // step ②
  await expect(page).toHaveURL(/\/monitor\/best\?.*cm=70/);
  const steps = page.getByRole('navigation', { name: 'Buying steps' });
  await expect(steps.locator('[aria-current="step"]')).toContainText('Best monitors');
  await expect(page.getByText(/you need about 125 PPI/).filter({ visible: true })).toBeVisible();
  const first = page.locator('article').filter({ visible: true }).first();
  await expect(first).toContainText(/27"|26\.5"/);
  await expect(first).toContainText(/Hz/);
  await expect(page.getByRole('heading', { name: 'Monitor arms and stands' })).toBeVisible();

  // step ③
  await first.getByRole('link', { name: 'Choose this monitor' }).click();
  await expect(page).toHaveURL(/\/monitor\/[a-z0-9-]+\?.*use=esports/);
  await expect(steps.locator('[aria-current="step"]')).toContainText('Before you buy');
  await expect(page.getByRole('heading', { name: 'Sharpness from your seat' })).toBeVisible();
  await expect(page.getByText(/PPI is (sharp|close|soft)/).filter({ visible: true })).toBeVisible();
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
  test.skip(!!isMobile, 'phones use the three screens');
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true });
  const steps = page.getByRole('navigation', { name: 'Buying steps' });
  await expect(nav.locator('[aria-current="page"]')).toHaveText('TV');
  await expect(steps.locator('[aria-current="step"]')).toContainText('TV size');

  // work out 85", then "Best TVs" goes to that size
  await page.getByRole('slider', { name: /^Distance/ }).focus();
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
  test.skip(!!isMobile, 'phones set the stand on screen one’s placement control');
  await page.goto('/?d=3.05');
  await expect(page.getByText('75-inch TV', { exact: true }).filter({ visible: true })).toBeVisible();

  // on the wall (default): judged against a typical stand until you give yours
  const width = page.getByLabel('TV stand width', { exact: true });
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

test('phones: how big, which one, worth it, as three screens', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'desktop shows each step on one page');
  await page.goto('/?d=2.74');
  const app = page.locator('.app-mode');
  const steps = app.getByRole('navigation', { name: 'Buying steps' });
  await expect(steps.locator('[aria-current="step"]')).toHaveText('Size');

  // screen one fits the viewport: the main button is on screen without scrolling
  const go = app.locator('.cam-go').getByRole('link');
  await expect(go).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.querySelector('.cam')!.getBoundingClientRect().height <= window.innerHeight)).toBe(true);

  // the size is picked on the TV itself: 9 ft gives 65" (right size) or 75" (cinema)
  const sizes = app.getByRole('radiogroup', { name: 'Size' });
  await expect(sizes.getByRole('radio', { name: /65"/ })).toBeChecked();
  await expect(go).toHaveText('See the best 65" TVs');

  // moving the seat changes the answer, not the scale of the room: the stand stays as drawn
  const standBox = () =>
    page.evaluate(() => {
      const el = [...document.querySelectorAll('.cam-view div')].find((d) => /^71 in$/.test(d.textContent?.trim() ?? ''));
      return el ? Math.round(el.getBoundingClientRect().width) : 0;
    });
  await expect(page.getByRole('slider', { name: 'TV stand width' })).toBeVisible(); // the room is drawn once it has been measured
  const before = await standBox();
  expect(before).toBeGreaterThan(100);
  await page.getByRole('slider', { name: 'Distance from your eyes to the screen' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(sizes.getByRole('radio', { name: /75"/ })).toBeChecked();
  await expect(sizes.getByRole('radio', { name: /85"/ })).toBeVisible();
  await expect(page).toHaveURL(/d=3\.05/);
  expect(await standBox()).toBe(before);

  // counting steps instead of measuring: 4 steps is 10 ft
  await app.getByRole('button', { name: 'steps', exact: true }).click();
  await expect(app.getByText('4', { exact: true }).first()).toBeVisible();
  await expect(app.getByText('≈ 10 ft')).toBeVisible();

  // cinema size, or any other size by hand
  await sizes.getByRole('radio', { name: /85"/ }).click();
  await expect(go).toHaveText('See the best 85" TVs');
  await app.getByRole('button', { name: 'Pick a size yourself' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '55"' }).click();
  await expect(go).toHaveText('See the best 55" TVs');
  await sizes.getByRole('radio', { name: /85"/ }).click();

  // the stand: on it or above it, and its width by dragging an end (or the arrow keys)
  await app.getByRole('button', { name: 'TV stand', exact: true }).click();
  const stand = page.getByRole('slider', { name: 'TV stand width' });
  await expect(stand).toHaveAttribute('aria-valuetext', '71 in');
  await stand.focus();
  for (let i = 0; i < 11; i++) await page.keyboard.press('ArrowLeft'); // 71 → 60 in
  await expect(stand).toHaveAttribute('aria-valuetext', '60 in');
  await expect(app.getByText('Wider than the stand')).toBeVisible();
  const g = (await stand.boundingBox())!;
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.down();
  await page.mouse.move(g.x + g.width / 2 + 30, g.y + g.height / 2, { steps: 6 });
  await page.mouse.up();
  expect(Number(await stand.getAttribute('aria-valuenow'))).toBeGreaterThan(70);
  await stand.focus();
  while ((await stand.getAttribute('aria-valuetext')) !== '60 in') await page.keyboard.press('ArrowLeft');
  await expect(go).toBeInViewport({ ratio: 1 });
  await go.click();

  // screen two: one ranked list; the answers so far, and the use re-ranks it
  await expect(page).toHaveURL(/\/tv\/85\?.*place=stand&stand=60/);
  await expect(steps.locator('[aria-current="step"]')).toHaveText('Model');
  await expect(app.getByRole('link', { name: /85", 10 ft, stand/ })).toBeVisible();
  const list = app.getByRole('list', { name: 'The best 85-inch TVs' });
  // the picks lead the list, tagged by what makes the picture: OLED, then RGB, then Mini-LED, then regular 4K
  await expect(list.getByRole('listitem').nth(0)).toContainText(/^OLED/);
  await expect(list.getByRole('listitem').nth(1)).toContainText(/^RGB/);
  await expect(list.getByRole('listitem').nth(2)).toContainText(/^Mini-LED/);
  await app.getByRole('button', { name: 'Daytime, bright room' }).click();
  await expect(page.getByRole('button', { name: 'Daytime, bright room' })).toHaveAttribute('aria-pressed', 'true');
  expect(await list.getByRole('listitem').count()).toBeGreaterThan(5);

  // budget from the sheet narrows the list
  await app.getByRole('button', { name: /^Budget/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Up to $1,500' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Show \d+ TVs?$/ })
    .click();
  await expect(app.getByRole('button', { name: 'Budget: ≤ $1,500' })).toBeVisible();
  for (const p of await list.locator('li a > span:last-child > span:first-child').allTextContents()) {
    expect(Number(p.replace(/[$,]/g, ''))).toBeLessThanOrEqual(1500);
  }

  // screen three: three verdicts, details folded away, the buy bar pinned
  await list.getByRole('link').first().click();
  await expect(page).toHaveURL(/\/tv\/\d+\/[a-z0-9-]+\?/);
  await expect(steps.locator('[aria-current="step"]')).toHaveText('Worth it?');
  await expect(page.getByRole('button', { name: /^Size: From 10 ft/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^On a TV stand: / })).toBeVisible();
  const use = page.getByRole('button', { name: /^For daytime, bright room: .* out of 10/ });
  await use.click();
  await expect(use).toHaveAttribute('aria-expanded', 'true');
  const prices = page.getByRole('button', { name: 'Prices by store' });
  await expect(prices).toHaveAttribute('aria-expanded', 'false');
  await prices.click();
  await expect(prices).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.fixed.bottom-0').getByRole('link')).toBeInViewport({ ratio: 1 });

  // back to the list, and from there to screen one with the answers kept
  await app.getByRole('link', { name: 'Back' }).click();
  await expect(page).toHaveURL(/\/tv\/85\?/);
  await steps.getByRole('link', { name: 'Size' }).click();
  await expect(app.getByRole('button', { name: 'TV stand', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('slider', { name: 'TV stand width' })).toHaveAttribute('aria-valuetext', '60 in');
});

test('phones: the monitor flow as three screens', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'desktop shows each step on one page');
  await page.goto('/monitor?cm=70');
  const app = page.locator('.app-mode');
  const steps = app.getByRole('navigation', { name: 'Buying steps' });
  await expect(steps.locator('[aria-current="step"]')).toHaveText('Size');
  await expect(app.getByText('125 PPI', { exact: true })).toBeVisible();
  const go = app.locator('.cam-go').getByRole('link', { name: 'See monitors for your desk' });
  await expect(go).toBeInViewport({ ratio: 1 });

  // the screen size is picked above the monitor; what looks sharp from here is written on it
  await app.getByRole('radio', { name: 'About 27"' }).click();
  await expect(app.getByText(/Sharp from here: .*4K/)).toBeVisible();
  await go.click();

  // the list, ranked for the use
  await expect(page).toHaveURL(/\/monitor\/best\?.*screen=27/);
  await expect(steps.locator('[aria-current="step"]')).toHaveText('Model');
  await app.getByRole('button', { name: 'Work and coding' }).click();
  const list = app.getByRole('list', { name: 'Monitors worth buying for your desk' });
  await expect(list.getByRole('listitem').first()).toContainText(/27"|26\.5"/);
  await list.getByRole('link').first().click();

  // the verdicts
  await expect(page).toHaveURL(/\/monitor\/[a-z0-9-]+\?.*use=work/);
  await expect(steps.locator('[aria-current="step"]')).toHaveText('Worth it?');
  await expect(page.getByRole('button', { name: /^Sharpness from your seat: \d+ PPI/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^For work and coding: / })).toBeVisible();
});

test('phones: the sections menu on screen one', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'desktop has the site header');
  await page.goto('/');
  await page.getByRole('button', { name: 'TV: Sections' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Monitors' }).click();
  await expect(page).toHaveURL(/\/monitor$/);
  await page.getByRole('button', { name: 'Monitors: Sections' }).click();
  // dispatched, not clicked: in dev the Next.js indicator sits over the sheet's bottom-left corner
  await page.getByRole('dialog').getByRole('link', { name: '中文' }).dispatchEvent('click');
  await expect(page).toHaveURL(/\/zh\/monitor$/);
});

test('filters land in the address bar, so a copied link shows the same list', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'same code on phones; the desktop controls are easier to drive');
  await page.goto('/tv/65');
  await page.getByRole('button', { name: 'Games' }).click();
  await page.getByRole('button', { name: 'Up to $1,500' }).click();
  await expect(page).toHaveURL(/\/tv\/65\?.*use=gaming.*budget=1500/);
  await page.goto('/monitor/best');
  await page.getByRole('button', { name: 'Photo and video' }).click();
  await page.getByRole('button', { name: 'About 27"' }).click();
  await expect(page).toHaveURL(/\/monitor\/best\?.*use=creative.*screen=27/);
});

test('the TV stand width can be typed, not only stepped', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'phones drag the stand in the picture');
  await page.goto('/?d=2.74&place=stand&stand=120');
  const width = page.getByLabel('TV stand width', { exact: true });
  await width.click();
  await width.press('End');
  for (let i = 0; i < 3; i++) await width.press('Backspace');
  await expect(width).toHaveValue(''); // an empty box stays empty while you type
  await width.pressSequentially('48');
  await expect(width).toHaveValue('48');
  await expect(page).toHaveURL(/stand=48/);
  // out of range: held until you leave the box, then brought into range
  await width.fill('5');
  await width.press('Tab');
  await expect(width).toHaveValue('24');
});

test('TV picks come in three tiers: OLED and RGB, then Mini-LED, then regular 4K', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'the rules are shared; phones tag the same picks in one list');
  await page.goto('/tv/65');
  const tier = (name: RegExp) => page.getByRole('region', { name }).filter({ visible: true });
  const top = tier(/^Best picture: OLED and RGB/);
  await expect(top.locator('article')).toHaveCount(2);
  await expect(top.locator('article').nth(0)).toContainText('OLED');
  await expect(top.locator('article').nth(1)).toContainText('RGB Mini-LED');
  await expect(tier(/^Second tier: Mini-LED/).locator('article')).toHaveCount(2);
  await expect(tier(/^Third tier: regular 4K/).locator('article')).toHaveCount(2);

  // a tight budget leaves only the tiers that have something in it
  await page.getByRole('button', { name: 'Up to $600' }).click();
  await expect(top).toHaveCount(0);
  await expect(tier(/^Third tier: regular 4K/).locator('article').first()).toBeVisible();
  // a TV with no published brightness measurement keeps its estimate mark
  await expect(page.getByText(/≈ means nobody has published a brightness measurement/).filter({ visible: true })).toBeVisible();
});

test('about, scoring and privacy pages, linked from the footer in both languages', async ({ page }) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  for (const [name, path, title] of [
    ['About', '/about', /About My Screen Size Calculator/],
    ['How we score', '/methodology', /How we score and pick/],
    ['Privacy', '/privacy', /^Privacy$/],
  ] as const) {
    await expect(footer.getByRole('link', { name, exact: true })).toHaveAttribute('href', path);
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  }
  await page.goto('/zh/methodology');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('我们怎么评分、怎么挑');
  await expect(page.getByRole('table').first()).toContainText('50%'); // brightness in a bright room, from the scoring code
  await expect(page.getByRole('contentinfo').getByRole('link', { name: '隐私', exact: true })).toHaveAttribute('href', '/zh/privacy');
});

test('units: English starts in feet and inches, Chinese in metres, and each language keeps its own choice', async ({ page, isMobile }) => {
  const unitButton = (name: string) =>
    (isMobile ? page.getByRole('group', { name: /^(Units|单位)$/ }) : page).getByRole('button', { name, exact: true }).filter({ visible: true });
  const pressed = (name: string) => expect(unitButton(name)).toHaveAttribute('aria-pressed', 'true');
  const enFeet = isMobile ? 'ft' : 'ft / in';
  const enMetres = isMobile ? 'm' : 'meters';

  await page.goto('/');
  await pressed(enFeet);
  await page.goto('/zh');
  await pressed('米');
  await page.goto('/monitor');
  await pressed('in');
  await page.goto('/zh/monitor');
  await pressed('厘米');

  // a choice made before the distance is touched sticks, also after a reload (it used to flip back on /zh)
  await page.goto('/zh');
  await unitButton('英尺').click();
  await page.waitForTimeout(500);
  await pressed('英尺');
  await page.reload();
  await pressed('英尺');

  // ...and stays on the Chinese pages: switching the English pages to metres leaves it alone
  await page.goto('/');
  await pressed(enFeet);
  await unitButton(enMetres).click();
  await pressed(enMetres);
  await page.goto('/zh');
  await pressed('英尺');
  await page.goto('/');
  await pressed(enMetres);
});

test('computers: the TV stand can be dragged wider in the room picture, as on phones', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'phones have their own room view');
  for (const path of ['/', '/tv/65/lg-c6']) {
    await page.goto(path);
    const box = page.getByRole('spinbutton', { name: 'TV stand width' }).filter({ visible: true });
    const handle = page.getByRole('slider', { name: /drag its end/ }).filter({ visible: true });
    // 71 in to start; the TV's page then shows what was dragged on step ①
    const start = Number(await box.inputValue());
    expect(start).toBeGreaterThanOrEqual(71);

    await handle.scrollIntoViewIfNeeded();
    const b = (await handle.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + b.width / 2 + i * 5, b.y + b.height / 2);
    await page.mouse.up();
    const dragged = Number(await box.inputValue());
    expect(dragged).toBeGreaterThan(start);
    await expect(page.getByText(`${dragged} in`, { exact: true }).filter({ visible: true }).first()).toBeVisible(); // written on the stand

    await handle.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(box).toHaveValue(String(dragged - 1));
  }
});
