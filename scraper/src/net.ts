import type { Browser, BrowserContext } from 'playwright';

export const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36';

export async function fetchHtml(url: string, timeoutMs = 30_000): Promise<{ status: number; html: string }> {
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Cache-Control': 'no-cache',
      'Upgrade-Insecure-Requests': '1',
    },
  });
  return { status: res.status, html: await res.text() };
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Random pause between requests to the same retailer. */
export function politePause(minS = 6, maxS = 15): Promise<void> {
  return sleep((minS + Math.random() * (maxS - minS)) * 1000);
}

let browserPromise: Promise<Browser> | null = null;
let context: BrowserContext | null = null;

export async function browserContext(): Promise<BrowserContext> {
  if (context) return context;
  const { chromium } = await import('playwright');
  browserPromise ??= chromium.launch({ headless: true });
  const browser = await browserPromise;
  context = await browser.newContext({
    userAgent: USER_AGENT,
    locale: 'en-US',
    timezoneId: 'America/New_York',
    viewport: { width: 1366, height: 900 },
  });
  // tsx/esbuild wraps functions in __name(); functions passed to page.evaluate need it in the page too
  await context.addInitScript('globalThis.__name = globalThis.__name || ((fn) => fn);');
  // images/fonts/media are not needed to read prices
  await context.route('**/*', (route) => {
    const t = route.request().resourceType();
    return t === 'image' || t === 'media' || t === 'font' ? route.abort() : route.continue();
  });
  return context;
}

export async function closeBrowser(): Promise<void> {
  await context?.close().catch(() => {});
  context = null;
  if (browserPromise) {
    const b = await browserPromise.catch(() => null);
    await b?.close().catch(() => {});
    browserPromise = null;
  }
}
