import { browserContext } from '../net';
import { bestBuyCardsToListings, type BestBuyCard } from '../parse';
import { isOneNewUnit, pickListing } from '../match';
import { BlockedError, type Listing, type PriceResult, type RetailerAdapter, type Target } from '../types';

function toResult(target: Target, l: Listing): PriceResult {
  return {
    slug: target.slug,
    retailer: 'bestbuy',
    ok: true,
    retailerItemId: l.itemId.slice(0, 64),
    url: l.url,
    title: l.title.slice(0, 200),
    priceCents: l.priceCents!,
    ...(l.listPriceCents ? { listPriceCents: l.listPriceCents } : {}),
    ...(l.inStock != null ? { inStock: l.inStock } : {}),
  };
}

/** Official Best Buy Products API — used automatically when BESTBUY_API_KEY is set. */
async function checkViaApi(target: Target, apiKey: string): Promise<PriceResult> {
  const fields = 'sku,name,salePrice,regularPrice,onlineAvailability,url,modelNumber';
  const url =
    `https://api.bestbuy.com/v1/products(modelNumber=${encodeURIComponent(target.modelNumber || `${target.brand} ${target.family} ${target.sizeInches} inch`)})` +
    `?apiKey=${encodeURIComponent(apiKey)}&format=json&show=${fields}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (res.status === 403 || res.status === 429) throw new BlockedError('bestbuy', `api ${res.status}`);
  if (!res.ok) throw new Error(`api HTTP ${res.status}`);
  const data = (await res.json()) as { products?: Array<Record<string, unknown>> };
  const p = data.products?.find((x) => isOneNewUnit(String(x.name)));
  if (!p) return { slug: target.slug, retailer: 'bestbuy', ok: false, error: 'not found in api' };
  const sale = Math.round(Number(p.salePrice) * 100);
  const regular = Math.round(Number(p.regularPrice) * 100);
  return toResult(target, {
    itemId: String(p.sku),
    title: String(p.name),
    url: String(p.url).replace(/^http:/, 'https:'),
    priceCents: sale,
    listPriceCents: regular > sale ? regular : null,
    inStock: p.onlineAvailability === true,
    firstParty: true,
  });
}

/** Read product cards in the page; kept self-contained because it runs in the browser. */
function extractCards(): BestBuyCard[] {
  const cards = Array.from(
    document.querySelectorAll('[data-component-name="ProductListItemLVGridViewComponent"], li.sku-item')
  );
  return cards.map((card) => {
    const links = Array.from(card.querySelectorAll('a[href]')) as HTMLAnchorElement[];
    const productLinks = links.filter((a) => /\/(product|site)\//.test(a.href));
    const titled = productLinks
      .map((a) => ({ href: a.href, text: (a.textContent || '').replace(/\s+/g, ' ').trim() }))
      .sort((a, b) => b.text.length - a.text.length)[0];
    const heading = (card.querySelector('h2, h3, .sku-title') as HTMLElement | null)?.innerText?.trim() ?? '';
    const text = (sel: string) =>
      ((card.querySelector(sel) as HTMLElement | null)?.innerText ?? '').replace(/\s+/g, ' ').trim() || null;
    const button = Array.from(card.querySelectorAll('button')).find((b) =>
      /add to cart|sold out|unavailable|coming soon|check stores|open-?box/i.test(b.textContent || '')
    );
    return {
      href: titled?.href ?? null,
      title: (titled && titled.text.length > heading.length ? titled.text : heading) || '',
      customerPrice: text('[data-testid="price-block-customer-price"]') ?? text('.priceView-customer-price span'),
      regularPrice: text('[data-testid="price-block-regular-price"]') ?? text('.pricing-price__regular-price'),
      buttonText: button?.textContent?.trim() ?? null,
    };
  });
}

async function checkViaBrowser(target: Target): Promise<PriceResult> {
  const ctx = await browserContext();
  const page = await ctx.newPage();
  try {
    const url = `https://www.bestbuy.com/site/searchpage.jsp?st=${encodeURIComponent(target.modelNumber || `${target.brand} ${target.family} ${target.sizeInches} inch`)}&intl=nosplash`;
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    if (resp && (resp.status() === 403 || resp.status() === 429)) throw new BlockedError('bestbuy', `HTTP ${resp.status()}`);
    await page
      .waitForSelector('[data-testid="price-block-customer-price"], .priceView-customer-price', { timeout: 25_000 })
      .catch(() => {});
    // prices further down the list load as they come into view, and the first card is often a sponsored one
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, 700).catch(() => {});
      await page.waitForTimeout(350);
    }
    const title = await page.title();
    if (/access denied|captcha/i.test(title)) throw new BlockedError('bestbuy', title);
    const cards = await page.evaluate(extractCards);
    if (cards.length === 0) {
      // a real "no results" page says so; an empty page without that text is a soft block
      const noResults = await page
        .getByText(/didn.t find anything|no results|0 items/i)
        .first()
        .isVisible()
        .catch(() => false);
      if (!noResults) throw new BlockedError('bestbuy', 'page rendered no products (likely a soft block)');
      return { slug: target.slug, retailer: 'bestbuy', ok: false, error: 'not sold at Best Buy' };
    }
    const listings = bestBuyCardsToListings(cards);
    const picked = pickListing(listings, target);
    if (!picked) return { slug: target.slug, retailer: 'bestbuy', ok: false, error: 'no matching listing' };
    return toResult(target, picked);
  } finally {
    await page.close().catch(() => {});
  }
}

export function bestbuy(apiKey?: string): RetailerAdapter {
  return {
    name: 'bestbuy',
    // the browser path is watched closely by Best Buy; the API has its own rate limits
    pause: apiKey ? [1, 2] : [15, 30],
    check: (target) => (apiKey ? checkViaApi(target, apiKey) : checkViaBrowser(target)),
  };
}
