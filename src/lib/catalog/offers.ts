/** Shared by TVs and monitors: turn the price files into what a product page shows. */
import { computePriceStats, dayString, type DailyPrice, type PriceStats } from '@/lib/pricing/stats';
import { PRIMARY_RETAILERS, RETAILER_NAMES, type HistoryFile, type OffersFile, type RetailerId } from './types';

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

/** The stores with a price you can pay today, in the order the page shows them (Amazon first). */
export function storePrices(p: Pick<PricedFields, 'offers'>): StorePrice[] {
  return p.offers
    .filter((o) => o.fresh && o.priceCents != null && o.inStock !== false)
    .map((o) => ({ name: o.retailerName, priceCents: o.priceCents! }));
}

export interface PricedFields {
  /** the stores shown, in the order shown: Amazon, Best Buy, the maker's own site; other stores only when none of them has a current price */
  offers: OfferView[];
  /** the first of those with a fresh, in-stock price: where the page sends you */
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

  // defense in depth: a price under half of another store's is almost always a mismatched listing
  const prices = all.filter((o) => o.fresh && o.priceCents != null).map((o) => o.priceCents!);
  const highest = prices.length > 1 ? Math.max(...prices) : null;
  for (const o of all) {
    if (highest != null && o.priceCents != null && o.priceCents < highest * 0.5) o.fresh = false;
  }
  // Amazon, then Best Buy, then the maker's own site. Another store is only a stand-in for when none of them sells the model today.
  const usable = (o: OfferView) => o.fresh && o.priceCents != null && o.inStock !== false;
  const rank = (o: OfferView) => {
    const i = PRIMARY_RETAILERS.indexOf(o.retailer);
    return i === -1 ? PRIMARY_RETAILERS.length : i;
  };
  const primary = all.filter((o) => rank(o) < PRIMARY_RETAILERS.length).sort((a, b) => rank(a) - rank(b));
  const offers = primary.some(usable) ? primary : [...primary, ...all.filter((o) => rank(o) === PRIMARY_RETAILERS.length)];
  const bestOffer = offers.find(usable) ?? null;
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
