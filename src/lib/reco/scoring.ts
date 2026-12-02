/**
 * Spec-based TV scoring. Everything here is pure so it can be unit-tested and
 * explained on the page ("why we picked this"). Scores are 0–10, one decimal.
 */

export const USE_CASES = ['everyday', 'movies', 'bright', 'gaming', 'sports'] as const;
export type UseCase = (typeof USE_CASES)[number];

export type PanelType = 'OLED' | 'QD-OLED' | 'Mini-LED' | 'LED';
export type Tier = 'flagship' | 'premium' | 'mid' | 'budget';

export interface FamilySpecs {
  panel_type: string;
  /** Mini-LED with an RGB backlight */
  rgb_backlight?: boolean;
  tier: string;
  native_refresh_hz: number | null;
  hdmi21_ports: number | null;
  peak_brightness_nits: number | null;
  dimming_zones: number | null;
  dolby_vision: boolean | null;
  hdr10_plus: boolean | null;
}

export interface SubScores {
  contrast: number;
  brightness: number;
  motion: number;
  hdr: number;
  processing: number;
}

export type ScoreKey = keyof SubScores;

export const USE_CASE_WEIGHTS: Record<UseCase, SubScores> = {
  everyday: { contrast: 0.25, brightness: 0.25, motion: 0.2, hdr: 0.1, processing: 0.2 },
  movies: { contrast: 0.4, brightness: 0.15, motion: 0.1, hdr: 0.1, processing: 0.25 },
  bright: { contrast: 0.1, brightness: 0.5, motion: 0.1, hdr: 0.1, processing: 0.2 },
  gaming: { contrast: 0.25, brightness: 0.15, motion: 0.4, hdr: 0.05, processing: 0.15 },
  sports: { contrast: 0.1, brightness: 0.3, motion: 0.3, hdr: 0.05, processing: 0.25 },
};

const clamp = (n: number, lo = 0, hi = 10) => Math.min(hi, Math.max(lo, n));
const round1 = (n: number) => Math.round(n * 10) / 10;

export function isOled(panel: string): boolean {
  return panel === 'OLED' || panel === 'QD-OLED';
}

/**
 * HDR peak assumed when nobody has measured a family yet: the low end of what its panel and
 * tier usually reach, so an unmeasured TV does not outrank a measured one on a guess.
 * A score built on this is shown as an estimate and the TV is not eligible for a pick.
 */
const ESTIMATED_NITS: Record<string, Record<string, number>> = {
  OLED: { flagship: 1500, premium: 1000, mid: 800, budget: 700 },
  'QD-OLED': { flagship: 1500, premium: 1100, mid: 900, budget: 800 },
  'Mini-LED': { flagship: 2000, premium: 1500, mid: 1000, budget: 500 },
  LED: { flagship: 500, premium: 450, mid: 400, budget: 350 },
};

/** False when the brightness score rests on an estimate, not a lab measurement. */
export function brightnessMeasured(s: Pick<FamilySpecs, 'peak_brightness_nits'>): boolean {
  return s.peak_brightness_nits != null;
}

const MINILED_CONTRAST_BY_TIER: Record<string, number> = { flagship: 8.8, premium: 8.2, mid: 7.5, budget: 6.5 };

export function contrastScore(s: FamilySpecs): number {
  if (isOled(s.panel_type)) return 10;
  const zones = s.dimming_zones ?? 0;
  if (s.panel_type === 'Mini-LED') {
    // zone counts are often unpublished; fall back on the product tier
    if (!zones) return MINILED_CONTRAST_BY_TIER[s.tier] ?? 7;
    // 100 zones → 6, 5000 zones → 9
    const t = Math.log10(zones / 100) / Math.log10(50);
    return round1(6 + 3 * clamp(t, 0, 1));
  }
  // Edge/full-array LED
  if (zones > 0) return round1(clamp(4.5 + Math.log10(zones / 10), 4.5, 6));
  return 3.5;
}

export function brightnessScore(s: FamilySpecs): number {
  const nits = s.peak_brightness_nits ?? ESTIMATED_NITS[s.panel_type]?.[s.tier] ?? 500;
  // 150 nits → 0, 600 → 5, 1200 → 7.5, 2400+ → 10
  return round1(clamp(2.5 * Math.log2(nits / 150)));
}

export function motionScore(s: FamilySpecs): number {
  const hz = s.native_refresh_hz ?? 60;
  let base = hz >= 240 ? 9.5 : hz >= 165 ? 9 : hz >= 144 ? 8.5 : hz >= 120 ? 7.5 : 4;
  const ports = s.hdmi21_ports ?? (hz >= 120 ? 2 : 0);
  base += ports >= 4 ? 0.5 : ports >= 2 ? 0 : ports === 1 ? -0.5 : -1.5;
  if (isOled(s.panel_type)) base += 0.5; // near-instant response time
  return round1(clamp(base));
}

export function hdrScore(s: FamilySpecs): number {
  const formats = (s.dolby_vision ? 1 : 0) + (s.hdr10_plus ? 1 : 0);
  return formats === 2 ? 10 : formats === 1 ? 8 : 6;
}

const TIER_SCORE: Record<string, number> = { flagship: 9.5, premium: 8.5, mid: 7, budget: 5.5 };

export function processingScore(s: FamilySpecs): number {
  return TIER_SCORE[s.tier] ?? 6;
}

export function subScores(s: FamilySpecs): SubScores {
  return {
    contrast: contrastScore(s),
    brightness: brightnessScore(s),
    motion: motionScore(s),
    hdr: hdrScore(s),
    processing: processingScore(s),
  };
}

export function overallScore(scores: SubScores, use: UseCase): number {
  const w = USE_CASE_WEIGHTS[use];
  const total = (Object.keys(w) as ScoreKey[]).reduce((sum, k) => sum + scores[k] * w[k], 0);
  return round1(total);
}

export function isUseCase(v: unknown): v is UseCase {
  return typeof v === 'string' && (USE_CASES as readonly string[]).includes(v);
}

/* ------------------------------------------------------------------ */
/* Picks                                                               */
/* ------------------------------------------------------------------ */

export interface Candidate {
  id: number;
  score: number;
  priceCents: number | null;
  /** the price is the launch price: no store has it today, so there is no link to buy it */
  priceIsMsrp?: boolean;
  /** part of the score is an estimate (a key measurement is missing): ranked, never picked */
  estimated?: boolean;
}

export interface Picks<T extends Candidate> {
  best: T | null;
  value: T | null;
  budget: T | null;
}

/**
 * Best   = highest score within budget (ties → cheaper).
 * Value  = the cheapest TV that scores within 1 point of Best and costs less than it.
 * Budget = the cheapest TV that still qualifies, when it costs at least 10% less than Value (or Best, when there is no Value).
 * Only models a store sells today are considered, so every pick can be bought.
 * A pick is a recommendation, so two things keep a TV out of all three: a score that rests on an
 * estimate, and a score under PICK_MIN_SCORE for this use. With nothing left there are no picks.
 */
export const VALUE_SCORE_GAP = 1.0;
export const BUDGET_PRICE_RATIO = 0.9;
export const PICK_MIN_SCORE = 6;

export function choosePicks<T extends Candidate>(items: T[], budgetCents?: number | null): Picks<T> {
  let pool = items.filter((i) => i.priceCents != null && i.priceCents > 0 && !i.priceIsMsrp);
  if (budgetCents) pool = pool.filter((i) => (i.priceCents ?? Infinity) <= budgetCents);
  pool = pool.filter((i) => !i.estimated && i.score >= PICK_MIN_SCORE);
  if (pool.length === 0) return { best: null, value: null, budget: null };

  const byScoreThenPrice = (a: T, b: T) =>
    b.score - a.score || (a.priceCents ?? Infinity) - (b.priceCents ?? Infinity);

  const sorted = [...pool].sort(byScoreThenPrice);
  const best = sorted[0];
  const bestPrice = best.priceCents;
  if (bestPrice == null) {
    return { best, value: sorted[1] ?? null, budget: sorted[2] ?? null };
  }

  const value =
    sorted
      .filter((i) => i.id !== best.id && i.priceCents != null && i.priceCents < bestPrice && i.score >= best.score - VALUE_SCORE_GAP)
      .sort((a, b) => a.priceCents! - b.priceCents! || b.score - a.score)[0] ?? null;

  const budgetCeiling = (value?.priceCents ?? bestPrice) * BUDGET_PRICE_RATIO;
  const budget =
    sorted
      .filter((i) => i.id !== best.id && i.id !== value?.id && i.priceCents != null && i.priceCents <= budgetCeiling)
      .sort((a, b) => a.priceCents! - b.priceCents! || b.score - a.score)[0] ?? null;

  return { best, value, budget };
}
