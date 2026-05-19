import { db } from '@/lib/db';
import { arenaLineups } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';
import type { Region } from './types';

export interface LineupRow {
  year_month: string;
  size_inches: number;
  region: Region;
  tv_product_ids: number[];
}

export interface LineupResult {
  lineup: LineupRow | null;
  fallback: boolean;
}

function previousYearMonth(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export async function fetchLineup(opts: {
  yearMonth: string;
  sizeInches: number;
  region: Region;
}): Promise<LineupResult> {
  const current = (await db
    .select()
    .from(arenaLineups)
    .where(
      and(
        eq(arenaLineups.year_month, opts.yearMonth),
        eq(arenaLineups.size_inches, opts.sizeInches),
        eq(arenaLineups.region, opts.region)
      )
    )) as LineupRow[];

  if (current.length > 0) return { lineup: current[0], fallback: false };

  const prev = (await db
    .select()
    .from(arenaLineups)
    .where(
      and(
        eq(arenaLineups.year_month, previousYearMonth(opts.yearMonth)),
        eq(arenaLineups.size_inches, opts.sizeInches),
        eq(arenaLineups.region, opts.region)
      )
    )) as LineupRow[];

  if (prev.length > 0) return { lineup: prev[0], fallback: true };
  return { lineup: null, fallback: false };
}
