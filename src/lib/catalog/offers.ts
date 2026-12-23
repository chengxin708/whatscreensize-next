/** Shared by TVs and monitors: turn the price files into what a product page shows. */
import { computePriceStats, dayString, type DailyPrice, type PriceStats } from '@/lib/pricing/stats';
import { RETAILER_NAMES, STORE_ORDER, type HistoryFile, type OffersFile, type RetailerId } from './types';

/** Prices older than this are shown as stale, not as today's price. */
export const STALE_AFTER_MS = 3 * 86_400_000;

export interface OfferView {
  retailer: RetailerId;
  retailerName: string;
  url: string | null;
  priceCents: number | null;
  listPriceCents: number | null;
  inStock: boolean | null;
  lastSuccessAt: string | null;
  fresh: boolean;
}

/** One store's current price, as a card lists it. */
export interface StorePrice {
  name: string;
  priceCents: number;
}

/** The stores with a price you can pay today, in the order the page lists them (Amazon first). */
export function storePrices(p: Pick<PricedFields, 'offers'>): StorePrice[] {
  return p.offers
    .filter((o) => o.fresh && o.priceCents != null && o.inStock !== false)
    .map((o) => ({ name: o.retailerName, priceCents: o.priceCents! }));
}

export interface PricedFields {
  /** every store we have checked, in the order shown: Amazon, Best Buy, the maker's own site, then the others */
  offers: OfferView[];
  /** the lowest fresh, in-stock price among them: the page's big price and where it sends you */
  bestOffer: OfferView | null;
  /** price used for ranking: best offer, else MSRP */
  priceCents: number | null;
  priceIsMsrp: boolean;
  msrpCents: number | null;
  history: DailyPrice[];
  stats: PriceStats | null;
}

export function priceFields(
  slug: string,
  msrpUsd: number | null,
  offersFile: OffersFile,
  history: HistoryFile,
  now: Date,
  /** the maker, shown as the store's name for a price from its own site */
  brand?: string
): PricedFields {
  const raw = offersFile.offers[slug] ?? {};
  const all: OfferView[] = (Object.keys(raw) as RetailerId[])
    .map((retailer) => {
      const o = raw[retailer]!;
      const fresh = o.lastSuccessAt ? now.getTime() - Date.parse(o.lastSuccessAt) < STALE_AFTER_MS : false;
      return {
        retailer,
        retailerName: retailer === 'official' && brand ? brand : (RETAILER_NAMES[retailer] ?? retailer),
        url: o.url ?? null,
        priceCents: o.priceCents ?? null,
        listPriceCents: o.listPriceCents ?? null,
        inStock: o.inStock ?? null,
        lastSuccessAt: o.lastSuccessAt ?? null,
        fresh,
      };
    })
    .sort((a, b) => (a.priceCents ?? Infinity) - (b.priceCents ?? Infinity));

  // defense in depth: a price under half of what the other stores ask is almost always a mismatched listing.
  // Measured against the middle price, not the highest: one store listing a 2-pack must not rule out the
  // stores that agree on the real price. With two stores there is no majority, so the lower one is dropped.
  const prices = all.filter((o) => o.fresh && o.priceCents != null).map((o) => o.priceCents!); // ascending, like `all`
  const middle = prices.length > 1 ? prices[Math.floor(prices.length / 2)] : null;
  for (const o of all) {
    if (middle != null && o.priceCents != null && o.priceCents < middle * 0.5) o.fresh = false;
  }
  // every store is listed, Amazon first; the page leads with the lowest price you can pay today
  const usable = (o: OfferView) => o.fresh && o.priceCents != null && o.inStock !== false;
  const place = (o: OfferView) => {
    const i = STORE_ORDER.indexOf(o.retailer);
    return i === -1 ? STORE_ORDER.length : i;
  };
  const offers = [...all].sort((x, y) => place(x) - place(y));
  // a tie goes to the store listed first; from $100 up prices are shown in whole dollars, so $999.95 and $999.99 are a tie
  const shown = (o: OfferView) => (o.priceCents! >= 100_00 ? Math.round(o.priceCents! / 100) * 100 : o.priceCents!);
  const bestOffer = offers.filter(usable).reduce<OfferView | null>((low, o) => (low && shown(low) <= shown(o) ? low : o), null);
  const msrpCents = msrpUsd != null ? Math.round(msrpUsd * 100) : null;
  const hist = (history[slug] ?? []).map(([day, cents]) => ({ day, cents }));
  return {
    offers,
    bestOffer,
    priceCents: bestOffer?.priceCents ?? msrpCents,
    priceIsMsrp: !bestOffer && msrpCents != null,
    msrpCents,
    history: hist,
    stats: bestOffer ? computePriceStats(hist, dayString(now)) : null,
  };
}
