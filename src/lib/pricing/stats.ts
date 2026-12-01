/**
 * Price history math. Input is a daily series (one lowest in-stock price per day
 * across retailers); output is what the page needs to say "is now a good time".
 */

export interface DailyPrice {
  day: string; // YYYY-MM-DD
  cents: number;
}

export interface PriceStats {
  currentCents: number;
  low90Cents: number;
  high90Cents: number;
  avg90Cents: number;
  allTimeLowCents: number;
  daysTracked: number;
  /** current vs 90-day average, negative = cheaper than usual (e.g. -0.12 = 12% below) */
  vsAvg90: number;
  verdict: PriceVerdict;
}

export type PriceVerdict = 'lowest' | 'good' | 'normal' | 'high' | 'new';

const DAY_MS = 86_400_000;

export function dayString(d: Date, timeZone = 'America/New_York'): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY_MS);
}

/** Collapse per-retailer snapshots into one lowest price per day. */
export function dailyLowest(rows: Array<{ day: string; cents: number }>): DailyPrice[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const prev = map.get(r.day);
    if (prev == null || r.cents < prev) map.set(r.day, r.cents);
  }
  return [...map.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([day, cents]) => ({ day, cents }));
}

export function computePriceStats(series: DailyPrice[], today: string): PriceStats | null {
  if (series.length === 0) return null;
  const current = series[series.length - 1].cents;
  const window = series.filter((p) => daysBetween(p.day, today) <= 90);
  const w = window.length > 0 ? window : series.slice(-1);
  const low90 = Math.min(...w.map((p) => p.cents));
  const high90 = Math.max(...w.map((p) => p.cents));
  const avg90 = Math.round(w.reduce((s, p) => s + p.cents, 0) / w.length);
  const allTimeLow = Math.min(...series.map((p) => p.cents));
  const daysTracked = daysBetween(series[0].day, today) + 1;
  const vsAvg90 = avg90 > 0 ? Math.round(((current - avg90) / avg90) * 1000) / 1000 : 0;

  let verdict: PriceVerdict;
  if (daysTracked < 14) verdict = 'new';
  else if (current <= low90 && high90 > low90) verdict = 'lowest';
  else if (vsAvg90 <= -0.05) verdict = 'good';
  else if (vsAvg90 >= 0.05) verdict = 'high';
  else verdict = 'normal';

  return {
    currentCents: current,
    low90Cents: low90,
    high90Cents: high90,
    avg90Cents: avg90,
    allTimeLowCents: allTimeLow,
    daysTracked,
    vsAvg90,
    verdict,
  };
}

export function formatUsd(cents: number | null | undefined): string {
  if (cents == null) return '—';
  const dollars = cents / 100;
  return dollars.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: dollars >= 100 ? 0 : 2,
  });
}
