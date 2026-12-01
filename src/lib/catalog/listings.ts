/**
 * Pure assembly: catalog + offers + history → TVListing view models.
 * No file or network access here so it can be tested and reused client-side.
 */
import { computePriceStats, dayString, type DailyPrice, type PriceStats } from '@/lib/pricing/stats';
import { subScores, type FamilySpecs, type SubScores } from '@/lib/reco/scoring';
import {
  RETAILER_NAMES,
  skuSlug,
  type Catalog,
  type CatalogFamily,
  type HistoryFile,
  type OffersFile,
  type RetailerId,
} from './types';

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

export interface TVListing {
  slug: string; // lg-c5-65
  familySlug: string; // lg-c5
  modelNumber: string | null;
  sizeInches: number;
  msrpCents: number | null;
  family: Omit<CatalogFamily, 'skus' | 'sources'>;
  specs: FamilySpecs;
  scores: SubScores;
  offers: OfferView[];
  bestOffer: OfferView | null;
  /** price used for ranking: best fresh in-stock offer, else MSRP */
  priceCents: number | null;
  priceIsMsrp: boolean;
  history: DailyPrice[];
  stats: PriceStats | null;
}

export function familySpecs(f: CatalogFamily): FamilySpecs {
  return {
    panel_type: f.panel,
    tier: f.tier,
    native_refresh_hz: f.refreshHz,
    hdmi21_ports: f.hdmi21,
    peak_brightness_nits: f.peakNits,
    dimming_zones: f.zones,
    dolby_vision: f.dolbyVision,
    hdr10_plus: f.hdr10Plus,
  };
}

export function buildListings(
  catalog: Catalog,
  offersFile: OffersFile,
  history: HistoryFile,
  now = new Date()
): TVListing[] {
  const today = dayString(now);
  const out: TVListing[] = [];

  for (const fam of catalog.families) {
    const { skus, sources: _sources, ...familyInfo } = fam;
    const specs = familySpecs(fam);
    const scores = subScores(specs);

    for (const sku of skus) {
      const slug = skuSlug(fam.slug, sku.size);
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

      const bestOffer = offers.find((o) => o.fresh && o.priceCents != null && o.inStock !== false) ?? null;
      const msrpCents = sku.msrp != null ? Math.round(sku.msrp * 100) : null;
      const hist = (history[slug] ?? []).map(([day, cents]) => ({ day, cents }));

      out.push({
        slug,
        familySlug: fam.slug,
        modelNumber: sku.model,
        sizeInches: sku.size,
        msrpCents,
        family: familyInfo,
        specs,
        scores,
        offers,
        bestOffer,
        priceCents: bestOffer?.priceCents ?? msrpCents,
        priceIsMsrp: !bestOffer && msrpCents != null,
        history: hist,
        stats: bestOffer ? computePriceStats(hist, today) : null,
      });
    }
  }
  return out;
}
