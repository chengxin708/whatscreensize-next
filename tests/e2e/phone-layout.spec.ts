import { test, expect, type Page } from '@playwright/test';

/*
 * The phone screens are designed from the shortest viewport up. These run the same checks
 * on the sizes that broke before: a Z Fold cover with the browser bars showing, the older
 * narrow cover, a small Android, the unfolded Fold (two panes) and a phone on its side.
 */
const VIEWPORTS: Array<[string, number, number]> = [
  ['Z Fold cover', 416, 548],
  ['narrow Fold cover', 344, 640],
  ['small Android', 360, 560],
  ['iPhone SE', 375, 553],
  ['Z Fold unfolded', 768, 620],
  ['phone on its side', 740, 360],
];

/** Problems with the layout on screen right now; empty when it is fine. */
async function layoutIssues(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const issues: string[] = [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const shown = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    };
    const name = (el: Element) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
    if (document.documentElement.scrollWidth > vw + 1) issues.push('page scrolls sideways');
    const cam = document.querySelector('.cam');
    if (cam && shown(cam)) {
      if (cam.getBoundingClientRect().height > vh + 1) issues.push('screen one is taller than the viewport');
      const dial = cam.querySelector('.cam-dial')!;
      if (dial.scrollHeight > dial.clientHeight + 1) issues.push('the control area cuts off its content');
      if (cam.querySelector('.cam-view')!.getBoundingClientRect().height < 195) issues.push('the preview is under 195px tall');
      for (const el of cam.querySelectorAll('button, a')) {
        if (!shown(el)) continue;
        const b = el.getBoundingClientRect();
        if (b.bottom > vh + 1 || b.right > vw + 1 || b.left < -1 || b.top < -1) issues.push(`off screen: ${name(el)}`);
      }
    }
    for (const root of document.querySelectorAll('.app-mode, .fixed.bottom-0, [role="dialog"]'))
      for (const el of root.querySelectorAll('button, a')) {
        if (!shown(el)) continue;
        const b = el.getBoundingClientRect();
        if (b.height < 43.5 || b.width < 39.5) issues.push(`tap target ${Math.round(b.width)}x${Math.round(b.height)}: ${name(el)}`);
      }
    return issues;
  });
}

for (const [label, width, height] of VIEWPORTS) {
  test.describe(`${label} (${width}x${height})`, () => {
    test.use({ viewport: { width, height }, hasTouch: true });

    test('TV: screen one fits at every setting, then the list and the verdicts', async ({ page }, info) => {
      test.skip(info.project.name !== 'chromium', 'sizes are set here, one browser is enough');
      await page.goto('/?d=2.74');
      const app = page.locator('.app-mode');
      const sizes = app.getByRole('radiogroup', { name: 'Size' });
      await expect(sizes.getByRole('radio', { name: /65"/ })).toBeChecked();
      await expect(sizes).toBeInViewport({ ratio: 1 });
      expect(await layoutIssues(page)).toEqual([]);

      await app.getByRole('button', { name: 'steps', exact: true }).click();
      expect(await layoutIssues(page)).toEqual([]);

      // on a stand, narrow then as wide as it goes: both drag handles stay on screen
      await app.getByRole('button', { name: 'TV stand', exact: true }).click();
      const stand = page.getByRole('slider', { name: 'TV stand width' });
      await stand.focus();
      for (let i = 0; i < 47; i++) await page.keyboard.press('ArrowLeft');
      await expect(stand).toHaveAttribute('aria-valuetext', '24 in');
      expect(await layoutIssues(page)).toEqual([]);
      for (let i = 0; i < 96; i++) await page.keyboard.press('ArrowRight');
      await expect(stand).toHaveAttribute('aria-valuetext', '120 in');
      expect(await layoutIssues(page)).toEqual([]);
      for (let i = 0; i < 49; i++) await page.keyboard.press('ArrowLeft');

      // the farthest seat and the biggest TV still fit
      await page.getByRole('slider', { name: 'Distance from your eyes to the screen' }).focus();
      await page.keyboard.press('End');
      await expect(sizes.getByRole('radio', { name: /115"/ })).toBeChecked();
      expect(await layoutIssues(page)).toEqual([]);
      await page.keyboard.press('Home');
      for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight'); // the ruler is in steps: 1.5 → 3.5 steps, about 9 ft
      await expect(sizes.getByRole('radio', { name: /65"/ })).toBeChecked();

      await app.locator('.cam-go').getByRole('link').click();
      await expect(page).toHaveURL(/\/tv\/65\?/);
      await expect(app.getByRole('list', { name: 'The best 65-inch TVs' }).getByRole('listitem').first()).toBeInViewport();
      expect(await layoutIssues(page)).toEqual([]);

      await app.getByRole('button', { name: /^Budget/ }).click();
      await expect(page.getByRole('dialog').getByRole('button', { name: /^Show/ })).toBeInViewport({ ratio: 1 });
      expect(await layoutIssues(page)).toEqual([]);
      await page.keyboard.press('Escape');

      await app.getByRole('list', { name: 'The best 65-inch TVs' }).getByRole('link').first().click();
      await expect(page).toHaveURL(/\/tv\/65\/[a-z0-9-]+/);
      await expect(page.getByRole('button', { name: /^Size: / })).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.fixed.bottom-0').getByRole('link')).toBeInViewport({ ratio: 1 });
      expect(await layoutIssues(page)).toEqual([]);
    });

    test('monitors: screen one fits, in Chinese too', async ({ page }, info) => {
      test.skip(info.project.name !== 'chromium', 'sizes are set here, one browser is enough');
      for (const [path, pick] of [
        ['/monitor?cm=70&screen=any', /About 27"/],
        ['/zh/monitor?cm=70&screen=any', /27 寸左右/],
      ] as const) {
        await page.goto(path);
        const app = page.locator('.app-mode');
        await expect(app.getByText('125 PPI', { exact: true })).toBeVisible();
        expect(await layoutIssues(page)).toEqual([]);
        await app.getByRole('radio', { name: pick }).click();
        await expect(app.locator('.cam-go').getByRole('link')).toBeInViewport({ ratio: 1 });
        expect(await layoutIssues(page)).toEqual([]);
      }
    });
  });
}
