import { fetchHtml } from '../net';
import { parsePcRichardSearch } from '../parse';
import { matchStrength, pickListing, priceIsPlausible } from '../match';
import { BlockedError, type RetailerAdapter } from '../types';

/**
 * P.C. Richard & Son: search results are plain HTML, one tile per product with its own
 * model code (OLED65C6 for the OLED65C6PUA), price and list price. A search for the full
 * model number normally returns that one product.
 */
export const pcrichard: RetailerAdapter = {
  name: 'pcrichard',
  async check(target) {
    const query = target.modelNumber || `${target.brand} ${target.family} ${target.sizeInches} inch`;
    const { status, html } = await fetchHtml(`https://www.pcrichard.com/search?q=${encodeURIComponent(query)}`);
    if (status === 403 || status === 429) throw new BlockedError('pcrichard', `HTTP ${status}`);
    if (status >= 400) throw new Error(`HTTP ${status}`);

    const listings = parsePcRichardSearch(html);
    const knownId = target.offers.find((o) => o.retailer === 'pcrichard' && o.retailerItemId)?.retailerItemId;
    const known = knownId ? listings.find((l) => l.itemId === knownId) : undefined;
    const picked =
      known && matchStrength(known, target) && priceIsPlausible(known.priceCents, target.msrpCents, target.sizeInches)
        ? known
        : pickListing(listings, target);

    if (!picked) return { slug: target.slug, retailer: 'pcrichard', ok: false, error: 'no matching listing' };
    return {
      slug: target.slug,
      retailer: 'pcrichard',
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
