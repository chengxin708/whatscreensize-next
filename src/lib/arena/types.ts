import type { BucketKey } from './buckets';

export type Region = 'zh-CN' | 'en-US';

export interface ArenaContext {
  yearMonth: string;       // 'YYYY-MM' UTC
  sizeInches: number;
  region: Region;
  distanceBucket: BucketKey;
}

export interface VoteAggregateRow {
  tvProductId: number;
  votes: number;
  pct: number; // 0..100, one decimal
}

export interface RebutReason {
  icon: string;        // emoji or icon key
  headline: string;
  mention_count: number;
  sources?: string[];
}

export interface RebuttalPayload {
  tvProductId: number;
  reasons_for: RebutReason[];
  reasons_against: RebutReason[];
}

export function currentYearMonthUTC(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}
