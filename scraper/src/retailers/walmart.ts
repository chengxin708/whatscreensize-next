import { fetchHtml } from '../net';
import { isWalmartBlocked, parseWalmartSearch } from '../parse';
import { matchStrength, pickListing, priceIsPlausible } from '../match';
import { BlockedError, type RetailerAdapter } from '../types';

/**
 * Walmart product pages sit behind a bot wall, but search results carry price,
 * seller and stock in __NEXT_DATA__, so we search by model number every day.
 */
export const walmart: RetailerAdapter = {
  name: 'walmart',
  async check(target) {
    const { status, html } = await fetchHtml(
      `https://www.walmart.com/search?q=${encodeURIComponent(target.modelNumber || `${target.brand} ${target.family} ${target.sizeInches} inch`)}`
    );
    if (isWalmartBlocked(html)) throw new BlockedError('walmart');
    if (status >= 400) throw new Error(`HTTP ${status}`);

    const listings = parseWalmartSearch(html);
    const knownId = target.offers.find((o) => o.retailer === 'walmart' && o.retailerItemId)?.retailerItemId;
    const known = knownId ? listings.find((l) => l.itemId === knownId) : undefined;
    const picked =
      known && matchStrength(known, target) && priceIsPlausible(known.priceCents, target.msrpCents, target.sizeInches)
        ? known
        : pickListing(listings, target);

    if (!picked) return { slug: target.slug, retailer: 'walmart', ok: false, error: 'no matching listing' };
    return {
      slug: target.slug,
      retailer: 'walmart',
      ok: true,
      retailerItemId: picked.itemId,
      url: picked.url,
      title: picked.title.slice(0, 200),
      priceCents: picked.priceCents!,
      ...(picked.listPriceCents ? { listPriceCents: picked.listPriceCents } : {}),
      ...(picked.inStock != null ? { inStock: picked.inStock } : {}),
    };
  },
};
