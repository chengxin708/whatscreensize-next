import { browserContext, fetchHtml, politePause } from '../net';
import { isAmazonCaptcha, isAmazonInterstitial, parseAmazonProduct, parseAmazonSearch } from '../parse';
import { isMultiPack, matchStrength, pickListing, priceIsPlausible } from '../match';
import { BlockedError, type Listing, type PriceResult, type RetailerAdapter, type Target } from '../types';

async function getPage(url: string): Promise<string> {
  const { status, html } = await fetchHtml(url);
  if (status === 503 || isAmazonCaptcha(html)) throw new BlockedError('amazon', `bot check (${status})`);
  if (status >= 400) throw new Error(`HTTP ${status}`);
  return html;
}

let searchNeedsBrowser = false;

/**
 * Search results. Amazon answers a plain request for the search page with a "run this script first"
 * page; a real browser passes it, so once we have seen it, searches go through the browser.
 * Product pages are not affected and stay plain requests.
 */
async function getSearch(url: string): Promise<string> {
  if (!searchNeedsBrowser) {
    const html = await getPage(url);
    if (!isAmazonInterstitial(html)) return html;
    searchNeedsBrowser = true;
  }
  const ctx = await browserContext();
  const page = await ctx.newPage();
  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    if (resp && resp.status() === 503) throw new BlockedError('amazon', 'bot check (503)');
    await page
      .waitForSelector('[data-component-type="s-search-result"], form[action*="validateCaptcha"]', { timeout: 30_000 })
      .catch(() => {});
    const html = await page.content();
    if (isAmazonCaptcha(html)) throw new BlockedError('amazon', 'bot check');
    if (isAmazonInterstitial(html)) throw new BlockedError('amazon', 'search page check not passed');
    return html;
  } finally {
    await page.close().catch(() => {});
  }
}

function toResult(target: Target, l: Listing): PriceResult {
  return {
    slug: target.slug,
    retailer: 'amazon',
    ok: true,
    retailerItemId: l.itemId,
    url: l.url,
    title: l.title.slice(0, 200),
    priceCents: l.priceCents!,
    ...(l.listPriceCents ? { listPriceCents: l.listPriceCents } : {}),
    ...(l.inStock != null ? { inStock: l.inStock } : {}),
  };
}

async function checkProduct(target: Target, asin: string): Promise<Listing | null> {
  const listing = parseAmazonProduct(await getPage(`https://www.amazon.com/dp/${asin}`), asin);
  if (!listing || isMultiPack(listing.title)) return null;
  // an accessory's ASIN comes from our own catalog, so the page is the product; only reject used/refurb
  const trusted = target.kind === 'accessory' && target.offers.some((o) => o.retailer === 'amazon' && o.retailerItemId === asin);
  if (!trusted && !matchStrength(listing, target)) return null;
  if (!priceIsPlausible(listing.priceCents, target.msrpCents, target.sizeInches)) return null;
  return listing;
}

export const amazon: RetailerAdapter = {
  name: 'amazon',
  async check(target) {
    const known = target.offers.find((o) => o.retailer === 'amazon' && o.retailerItemId)?.retailerItemId;
    if (known) {
      const listing = await checkProduct(target, known);
      if (listing) return toResult(target, listing);
      await politePause();
    }

    if (!target.modelNumber) return { slug: target.slug, retailer: 'amazon', ok: false, error: 'no model number or ASIN' };
    const search = parseAmazonSearch(
      await getSearch(`https://www.amazon.com/s?k=${encodeURIComponent(target.modelNumber)}&i=electronics`)
    );
    const picked = pickListing(search, target);
    if (!picked) return { slug: target.slug, retailer: 'amazon', ok: false, error: 'no matching listing' };

    // confirm on the product page (seller + stock); fall back to the search price
    await politePause();
    const confirmed = await checkProduct(target, picked.itemId).catch((e) => {
      if (e instanceof BlockedError) throw e;
      return null;
    });
    return toResult(target, confirmed ?? picked);
  },
};
