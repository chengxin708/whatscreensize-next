/**
 * Compact, serialisable TV records for the browser, plus ranking and picks.
 * The home calculator downloads one size at a time as static JSON.
 */
import type { TVListing } from '@/lib/catalog/listings';
import type { PriceVerdict } from '@/lib/pricing/stats';
import { brightnessMeasured, choosePicks, overallScore, type FamilySpecs, type SubScores, type UseCase } from './scoring';
import type { StandInfo } from './standFit';

export interface CompactTV {
  slug: string;
  familySlug: string;
  name: string;
  brand: string;
  size: number;
  panel: string;
  year: number;
  specs: FamilySpecs;
  scores: SubScores;
  priceCents: number | null;
  priceIsMsrp: boolean;
  listPriceCents: number | null;
  retailer: string | null;
  url: string | null;
  verdict: PriceVerdict | null;
  vsAvg90: number | null;
  low90Cents: number | null;
  /** daily lowest price, last 90 days */
  spark: number[];
  widthIn: number | null;
  stand: StandInfo | null;
  standIncluded: boolean;
  image: { src: string; credit: string } | null;
}

export function toCompact(l: TVListing): CompactTV {
  return {
    slug: l.slug,
    familySlug: l.familySlug,
    name: l.family.name,
    brand: l.family.brand,
    size: l.sizeInches,
    panel: l.family.panel,
    year: l.family.year,
    specs: l.specs,
    scores: l.scores,
    priceCents: l.priceCents,
    priceIsMsrp: l.priceIsMsrp,
    listPriceCents: l.bestOffer?.listPriceCents ?? null,
    retailer: l.bestOffer?.retailerName ?? null,
    url: l.bestOffer?.url ?? null,
    verdict: l.stats?.verdict ?? null,
    vsAvg90: l.stats?.vsAvg90 ?? null,
    low90Cents: l.stats?.low90Cents ?? null,
    spark: l.history.slice(-90).map((p) => p.cents),
    widthIn: l.widthIn,
    stand: l.stand,
    standIncluded: l.standIncluded,
    image: l.image,
  };
}

export type Ranked<T> = T & { score: number };

export function rankFor<T extends { scores: SubScores; priceCents: number | null }>(
  items: T[],
  use: UseCase
): Ranked<T>[] {
  return items
    .map((i) => ({ ...i, score: overallScore(i.scores, use) }))
    .sort((a, b) => b.score - a.score || (a.priceCents ?? Infinity) - (b.priceCents ?? Infinity));
}

export interface PickSet<T> {
  best: Ranked<T> | null;
  value: Ranked<T> | null;
  budget: Ranked<T> | null;
}

export function picksFor<T extends { slug: string; specs: FamilySpecs; scores: SubScores; priceCents: number | null }>(
  items: T[],
  use: UseCase,
  budgetCents?: number | null
): PickSet<T> {
  const ranked = rankFor(items, use);
  // choosePicks works on numeric ids; map slugs to positions
  const withIds = ranked.map((r, i) => ({ ...r, id: i, estimated: !brightnessMeasured(r.specs) }));
  const p = choosePicks(withIds, budgetCents);
  const back = (x: (typeof withIds)[number] | null) => (x ? ranked[x.id] : null);
  return { best: back(p.best), value: back(p.value), budget: back(p.budget) };
}

export const BUDGET_STEPS_USD = [600, 1000, 1500, 2500] as const;
