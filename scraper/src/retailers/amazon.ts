import { fetchHtml, politePause } from '../net';
import { isAmazonCaptcha, parseAmazonProduct, parseAmazonSearch } from '../parse';
import { matchStrength, pickListing, priceIsPlausible } from '../match';
import { BlockedError, type Listing, type PriceResult, type RetailerAdapter, type Target } from '../types';

async function getPage(url: string): Promise<string> {
  const { status, html } = await fetchHtml(url);
  if (status === 503 || isAmazonCaptcha(html)) throw new BlockedError('amazon', `bot check (${status})`);
  if (status >= 400) throw new Error(`HTTP ${status}`);
  return html;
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
  if (!listing) return null;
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
      await getPage(`https://www.amazon.com/s?k=${encodeURIComponent(target.modelNumber)}&i=electronics`)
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
