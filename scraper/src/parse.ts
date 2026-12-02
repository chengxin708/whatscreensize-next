/**
 * Pure HTML → Listing parsers. Retailers change markup often; every parser
 * returns [] / null rather than throwing so one broken page never kills a run.
 */
import type { Listing } from './types';
import { parseUsd } from './match';

const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .trim();

const stripTags = (s: string) => decode(s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));

/* ------------------------------- Amazon ------------------------------- */

export function isAmazonCaptcha(html: string): boolean {
  return /validateCaptcha|Enter the characters you see below|api-services-support@amazon\.com/i.test(html);
}

/** A page that only asks the browser to run a script and come back; plain requests never get past it. */
export function isAmazonInterstitial(html: string): boolean {
  return html.length < 20_000 && /bm-verify=|\/_sec\/verify\?provider=interstitial/.test(html);
}

export function parseAmazonSearch(html: string): Listing[] {
  const out: Listing[] = [];
  const starts = [...html.matchAll(/<div[^>]*data-component-type="s-search-result"[^>]*>/g)];
  starts.forEach((m, i) => {
    const tag = m[0];
    const asin = /data-asin="([A-Z0-9]{10})"/.exec(tag)?.[1];
    if (!asin) return;
    const end = starts[i + 1]?.index ?? Math.min(html.length, (m.index ?? 0) + 30000);
    const chunk = html.slice(m.index, end);
    const titleRaw =
      /<h2[^>]*aria-label="([^"]+)"/.exec(chunk)?.[1] ?? /<h2[^>]*>([\s\S]*?)<\/h2>/.exec(chunk)?.[1] ?? '';
    const title = stripTags(titleRaw).replace(/^Sponsored Ad\s*-\s*/i, '');
    // the first price that is not a struck-through list price
    const priceMatch = /<span class="a-price"(?![^>]*a-text-price)[^>]*>[\s\S]*?a-offscreen">([^<]+)</.exec(chunk);
    const listMatch = /a-text-price"[^>]*data-a-strike="true"[\s\S]*?a-offscreen">([^<]+)</.exec(chunk);
    out.push({
      itemId: asin,
      title,
      url: `https://www.amazon.com/dp/${asin}`,
      priceCents: parseUsd(priceMatch?.[1]),
      listPriceCents: parseUsd(listMatch?.[1]),
      inStock: null,
      firstParty: null,
    });
  });
  return out;
}

export function parseAmazonProduct(html: string, asin: string): Listing | null {
  const title = /<span id="productTitle"[^>]*>([\s\S]*?)<\/span>/.exec(html)?.[1];
  if (!title) return null;
  const coreStart = html.search(/id="corePrice(?:Display_desktop)?_feature_div"/);
  const core = coreStart >= 0 ? html.slice(coreStart, coreStart + 8000) : '';
  const price = /a-offscreen">([^<]+)</.exec(core)?.[1] ?? /id="priceblock_ourprice"[^>]*>([^<]+)/.exec(html)?.[1];
  const list = /(?:List Price|Typical price)[\s\S]{0,400}?a-offscreen">([^<]+)</.exec(html)?.[1];
  const availability = /id="availability"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1];
  const availText = availability ? stripTags(availability).toLowerCase() : '';
  const soldBy = /Sold by[\s\S]{0,600}?<span[^>]*>([^<]+)</.exec(html)?.[1] ?? '';
  const priceCents = parseUsd(price);
  const listCents = parseUsd(list);
  return {
    itemId: asin,
    title: stripTags(title),
    url: `https://www.amazon.com/dp/${asin}`,
    priceCents,
    listPriceCents: listCents && priceCents && listCents > priceCents ? listCents : null,
    inStock: availText ? !/unavailable|out of stock/.test(availText) : priceCents != null,
    firstParty: soldBy ? /amazon\.com/i.test(soldBy) : null,
  };
}

/* ------------------------------- Walmart ------------------------------ */

export function isWalmartBlocked(html: string): boolean {
  return /<title>Robot or human\?|px-captcha/i.test(html);
}

function nextData(html: string): unknown {
  const m = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
}

function* walk(o: unknown): Generator<Record<string, unknown>> {
  if (Array.isArray(o)) for (const v of o) yield* walk(v);
  else if (o && typeof o === 'object') {
    const rec = o as Record<string, unknown>;
    yield rec;
    for (const v of Object.values(rec)) yield* walk(v);
  }
}

function walmartPrice(v: unknown): number | null {
  if (typeof v === 'number') return Math.round(v * 100);
  if (typeof v === 'string') return parseUsd(v);
  if (v && typeof v === 'object' && 'price' in (v as object)) return walmartPrice((v as { price: unknown }).price);
  return null;
}

export function parseWalmartSearch(html: string): Listing[] {
  const data = nextData(html);
  if (!data) return [];
  const seen = new Set<string>();
  const out: Listing[] = [];
  for (const rec of walk(data)) {
    const id = rec.usItemId;
    if (typeof id !== 'string' || typeof rec.name !== 'string' || seen.has(id)) continue;
    if (rec.price == null && rec.priceInfo == null) continue;
    seen.add(id);
    const priceInfo = (rec.priceInfo ?? {}) as Record<string, unknown>;
    const price = walmartPrice(rec.price) ?? walmartPrice(priceInfo.currentPrice) ?? walmartPrice(priceInfo.linePrice);
    const was = walmartPrice(priceInfo.wasPrice);
    const avail = (rec.availabilityStatusV2 as { value?: string } | undefined)?.value ?? rec.availabilityStatus;
    const canonical = typeof rec.canonicalUrl === 'string' ? rec.canonicalUrl.split('?')[0] : `/ip/${id}`;
    out.push({
      itemId: id,
      title: decode(rec.name),
      url: `https://www.walmart.com${canonical.startsWith('/') ? canonical : '/' + canonical}`,
      priceCents: price,
      listPriceCents: was && price && was > price ? was : null,
      inStock: typeof avail === 'string' ? avail === 'IN_STOCK' : null,
      firstParty: typeof rec.sellerName === 'string' ? /^walmart(\.com)?$/i.test(rec.sellerName.trim()) : null,
    });
  }
  return out;
}

/* ------------------------------- Best Buy ----------------------------- */

/** Raw card data scraped in the browser (see retailers/bestbuy.ts). */
export interface BestBuyCard {
  href: string | null;
  title: string;
  customerPrice: string | null;
  regularPrice: string | null;
  buttonText: string | null;
}

export function bestBuyCardsToListings(cards: BestBuyCard[]): Listing[] {
  return cards
    .filter((c) => c.href && /bestbuy\.com\/(product|site)\//.test(c.href) && !/\/site\/combo\//.test(c.href))
    .map((c) => {
      const btn = (c.buttonText ?? '').toLowerCase();
      // "Shop Open-Box": new units are gone and the card points at returned ones. Not a price for this TV.
      const openBox = /\/openbox\b/i.test(c.href!) || /open-?box/.test(btn);
      const url = c.href!.split('#')[0].replace(/\/openbox\b.*$/i, '');
      const id = /\/product\/[^/]+\/([A-Z0-9]+)/i.exec(url)?.[1] ?? /\/(\d{7})\.p/.exec(url)?.[1] ?? url;
      const price = openBox ? null : parseUsd(c.customerPrice);
      const regular = parseUsd(c.regularPrice);
      return {
        itemId: id,
        title: c.title,
        url,
        priceCents: price,
        listPriceCents: regular && price && regular > price ? regular : null,
        inStock: openBox ? false : btn ? !/sold out|unavailable|coming soon/.test(btn) : null,
        firstParty: true,
      };
    });
}

/* --------------------------- P.C. Richard & Son --------------------------- */

/**
 * Search results: one <div class="product-tile" data-pid="OLED65C6" data-brand="LG"> per product,
 * with the name in an <h3> link, the price in <span class="sales"><span class="value" content="1349.99">
 * and the list price struck through. The title ends with the store's own model code so a model
 * number can be matched against it.
 */
export function parsePcRichardSearch(html: string): Listing[] {
  const out: Listing[] = [];
  const starts = [...html.matchAll(/<div class="product-tile[^"]*"[^>]*\bdata-pid="([^"]+)"/g)];
  starts.forEach((m, i) => {
    const pid = decode(m[1]);
    const chunk = html.slice(m.index!, starts[i + 1]?.index ?? m.index! + 30_000);
    const link = /<h3>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(chunk);
    if (!link) return;
    const name = stripTags(link[2]);
    const sale = /<span class="sales">\s*<span class="value" content="([\d.]+)"/.exec(chunk)?.[1];
    const list = /<span class="value" content="([\d.]+)">\s*<span class="sr-only">[^<]*<\/span>\s*<span class="[^"]*strike-through/.exec(chunk)?.[1];
    const struck = list ?? /strike-through[^>]*>\s*\$([\d,]+(?:\.\d{2})?)/.exec(chunk)?.[1]?.replace(/,/g, '');
    const priceCents = sale ? Math.round(Number(sale) * 100) : null;
    const listCents = struck ? Math.round(Number(struck) * 100) : null;
    out.push({
      itemId: pid,
      title: `${name} | ${pid}`,
      url: decode(link[1]),
      priceCents,
      listPriceCents: listCents && priceCents && listCents > priceCents ? listCents : null,
      inStock: /add-to-cart|Add to Cart/.test(chunk) ? true : /out of stock|sold out|unavailable/i.test(chunk) ? false : null,
      firstParty: true,
    });
  });
  return out;
}
