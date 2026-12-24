import { fetchHtml, politePause } from '../net';
import { findModelLink, parseOfficialOffers, siblingSizeUrl, type OfficialOffer } from '../parse';
import { isOneNewUnit, normalizeModel, priceIsPlausible } from '../match';
import type { RetailerAdapter, Target } from '../types';

/**
 * The maker's own store. LG, Samsung, Sony and TCL print each size's price in the page's
 * structured data; Hisense and Vizio do not sell direct, so their pages have none.
 * We start from the family's official page in the catalog. If this size is not on it, the page
 * links to the size's own page (its address carries the model number) and we read that.
 */
const pages = new Map<string, { at: number; html: Promise<string> }>();
/** A family's page is read once for all its sizes within a run, and again on the next run. */
const KEEP_MS = 45 * 60_000;

function page(url: string): Promise<string> {
  const hit = pages.get(url);
  if (hit && Date.now() - hit.at < KEEP_MS) return hit.html;
  const html = fetchHtml(url).then(({ status, html }) => {
    // one maker refusing us must not stop the checks at the others, so this is an ordinary failure, not a block
    if (status >= 400) throw new Error(`HTTP ${status} at ${new URL(url).hostname}`);
    return html;
  });
  pages.set(url, { at: Date.now(), html });
  html.catch(() => pages.delete(url));
  return html;
}

/** The offer for exactly this model: same model number, or one a longer form of the other (K65XR80M2 / K65XR80M2B). */
export function offerFor(offers: OfficialOffer[], model: string): OfficialOffer | null {
  const want = normalizeModel(model);
  if (want.length < 5) return null;
  const same = (sku: string) => {
    const s = normalizeModel(sku);
    return s === want || (s.length >= 6 && (s.startsWith(want) || want.startsWith(s)));
  };
  const hits = offers.filter((o) => same(o.sku) && o.priceCents != null && isOneNewUnit(o.name));
  return hits.find((o) => o.inStock !== false) ?? hits[0] ?? null;
}

function result(target: Target, o: OfficialOffer, url: string) {
  return {
    slug: target.slug,
    retailer: 'official' as const,
    ok: true,
    retailerItemId: o.sku.slice(0, 64),
    url,
    title: o.name.slice(0, 200),
    priceCents: o.priceCents!,
    ...(o.inStock != null ? { inStock: o.inStock } : {}),
  };
}

export const official: RetailerAdapter = {
  name: 'official',
  pause: [4, 9],
  async check(target) {
    const fail = (error: string) => ({ slug: target.slug, retailer: 'official' as const, ok: false, error });
    if (!target.officialUrl) return fail('no official page in the catalog');
    if (!target.modelNumber) return fail('no model number');
    const good = (o: OfficialOffer | null) => (o && priceIsPlausible(o.priceCents, target.msrpCents, target.sizeInches) ? o : null);

    // the page we found this size on last time, then the family's page
    const known = target.offers.find((o) => o.retailer === 'official' && o.url)?.url;
    const starts = [...new Set([known, target.officialUrl].filter((u): u is string => !!u))];
    let sawPrices = false;
    for (const url of starts) {
      const html = await page(url);
      const offers = parseOfficialOffers(html);
      sawPrices ||= offers.some((o) => o.priceCents != null);
      const here = good(offerFor(offers, target.modelNumber));
      if (here) return result(target, here, url);

      // this size's own page: linked from here, or at the address this one's suggests
      const links = [findModelLink(html, url, target.modelNumber), siblingSizeUrl(url, target.modelNumber, target.sizeInches)];
      for (const link of [...new Set(links.filter((l): l is string => !!l && l !== url))]) {
        await politePause(2, 5);
        const there = good(offerFor(parseOfficialOffers(await page(link).catch(() => '')), target.modelNumber));
        if (there) return result(target, there, link);
      }
    }
    return fail(sawPrices ? 'this size is not on the official site' : 'the official site shows no price');
  },
};
