import type { VoteAggregateRow } from './types';

export interface RawVoteCount {
  tv_product_id: number;
  votes: number;
}

export function computeAggregate(rows: RawVoteCount[]): VoteAggregateRow[] {
  const total = rows.reduce((sum, r) => sum + r.votes, 0);
  if (total === 0) return [];
  return rows
    .map((r) => ({
      tvProductId: r.tv_product_id,
      votes: r.votes,
      pct: Math.round((r.votes / total) * 1000) / 10,
    }))
    .sort((a, b) => b.votes - a.votes);
}
