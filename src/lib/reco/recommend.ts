/**
 * Compact, serialisable TV records for the browser, plus ranking and picks.
 * The home calculator downloads one size at a time as static JSON.
 */
import type { TVListing } from '@/lib/catalog/listings';
import { storePrices, type StorePrice } from '@/lib/catalog/offers';
import type { PriceVerdict } from '@/lib/pricing/stats';
import { brightnessMeasured, isOled, overallScore, type FamilySpecs, type SubScores, type UseCase } from './scoring';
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
  /** every shown store's price today, Amazon first */
  stores: StorePrice[];
  /** the maker's own page for the family; null when there is none */
  officialUrl: string | null;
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
    stores: storePrices(l),
    officialUrl: l.family.officialUrl ?? null,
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

/* ------------------------------------------------------------------ */
/* Picks by display technology                                         */
/* ------------------------------------------------------------------ */

/** What makes the picture: self-lit pixels, an RGB Mini-LED backlight, an ordinary Mini-LED backlight, or plain LED. */
export type TvKind = 'oled' | 'rgb' | 'miniled' | 'led';

export function tvKind(s: FamilySpecs): TvKind {
  if (isOled(s.panel_type)) return 'oled';
  if (s.panel_type === 'Mini-LED') return s.rgb_backlight ? 'rgb' : 'miniled';
  return 'led';
}

/**
 * Three tiers, the way the shelves are arranged: OLED and RGB for the best picture,
 * Mini-LED (Neo QLED and the like) below them, regular 4K at the bottom.
 */
export const TV_TIERS = ['top', 'mid', 'basic'] as const;
export type TvTier = (typeof TV_TIERS)[number];
export const TIER_OF_KIND: Record<TvKind, TvTier> = { oled: 'top', rgb: 'top', miniled: 'mid', led: 'basic' };

export interface TierPick<T> {
  tv: Ranked<T>;
  kind: TvKind;
}
export type TierPicks<T> = Record<TvTier, Array<TierPick<T>>>;

/** How far below the best of its kind the mainstream pick may score. */
export const MAINSTREAM_GAP = 1.0;

type Pickable = {
  slug: string;
  brand: string;
  specs: FamilySpecs;
  scores: SubScores;
  priceCents: number | null;
  priceIsMsrp: boolean;
  /** null = the maker has no page for it (a model it no longer lists) */
  officialUrl?: string | null;
};

/**
 * The mainstream model of a group: not the flagship, the one most people should buy. Among
 * the models a store sells today, so there is always somewhere to buy it, and among those with
 * a measured brightness (failing that, any), it is the cheapest that scores within a point of the best.
 */
export function mainstream<T extends Pickable>(group: Ranked<T>[]): Ranked<T> | null {
  // a pick has to be a current model you can buy: the maker still lists it, and a store is asking a price for it today
  let pool = group.filter((t) => t.officialUrl !== null && t.priceCents != null && !t.priceIsMsrp);
  if (pool.length === 0) return null;
  const measured = pool.filter((t) => brightnessMeasured(t.specs));
  if (measured.length > 0) pool = measured;
  const best = pool.reduce((a, b) => (b.score > a.score ? b : a));
  return (
    pool
      .filter((t) => t.score >= best.score - MAINSTREAM_GAP)
      .sort((a, b) => (a.priceCents ?? Infinity) - (b.priceCents ?? Infinity) || b.score - a.score)[0] ?? null
  );
}

/**
 * Up to two picks per tier. Top: the mainstream OLED and the mainstream RGB TV (two of one kind,
 * from different brands, when the other kind isn't made at this size). Mid and basic: the
 * mainstream model, then the mainstream model from another brand.
 */
export function tierPicksFor<T extends Pickable>(items: T[], use: UseCase, budgetCents?: number | null): TierPicks<T> {
  let ranked = rankFor(items, use);
  if (budgetCents) ranked = ranked.filter((t) => t.priceCents != null && t.priceCents <= budgetCents);
  const ofKind = (k: TvKind) => ranked.filter((t) => tvKind(t.specs) === k);
  const two = (group: Ranked<T>[]): Ranked<T>[] => {
    const first = mainstream(group);
    if (!first) return [];
    const second = mainstream(group.filter((t) => t.brand !== first.brand));
    return second ? [first, second] : [first];
  };
  const tag = (kind: TvKind) => (tv: Ranked<T>): TierPick<T> => ({ tv, kind });

  const oled = mainstream(ofKind('oled'));
  const rgb = mainstream(ofKind('rgb'));
  const top: Array<TierPick<T>> =
    oled && rgb
      ? [tag('oled')(oled), tag('rgb')(rgb)]
      : oled
        ? two(ofKind('oled')).map(tag('oled'))
        : two(ofKind('rgb')).map(tag('rgb'));
  return { top, mid: two(ofKind('miniled')).map(tag('miniled')), basic: two(ofKind('led')).map(tag('led')) };
}

export const BUDGET_STEPS_USD = [600, 1000, 1500, 2500] as const;
