/** Shared by TVs and monitors: turn the price files into what a product page shows. */
import { computePriceStats, dayString, type DailyPrice, type PriceStats } from '@/lib/pricing/stats';
import { RETAILER_NAMES, type HistoryFile, type OffersFile, type RetailerId } from './types';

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

export interface PricedFields {
  offers: OfferView[];
  /** lowest fresh, in-stock price across stores */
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
  now: Date
): PricedFields {
  const raw = offersFile.offers[slug] ?? {};
  const offers: OfferView[] = (Object.keys(raw) as RetailerId[])
    .map((retailer) => {
      const o = raw[retailer]!;
      const fresh = o.lastSuccessAt ? now.getTime() - Date.parse(o.lastSuccessAt) < STALE_AFTER_MS : false;
      return {
        retailer,
        retailerName: RETAILER_NAMES[retailer] ?? retailer,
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
  const prices = offers.filter((o) => o.fresh && o.priceCents != null).map((o) => o.priceCents!);
  const highest = prices.length > 1 ? Math.max(...prices) : null;
  for (const o of offers) {
    if (highest != null && o.priceCents != null && o.priceCents < highest * 0.5) o.fresh = false;
  }
  const bestOffer = offers.find((o) => o.fresh && o.priceCents != null && o.inStock !== false) ?? null;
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
