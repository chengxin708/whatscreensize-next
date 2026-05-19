import { describe, it, expect } from 'vitest';
import { computeAggregate } from '@/lib/arena/aggregate';

describe('computeAggregate', () => {
  it('computes percentages from raw counts', () => {
    const rows = [
      { tv_product_id: 1, votes: 30 },
      { tv_product_id: 2, votes: 50 },
      { tv_product_id: 3, votes: 20 },
    ];
    const out = computeAggregate(rows);
    expect(out).toEqual([
      { tvProductId: 2, votes: 50, pct: 50.0 },
      { tvProductId: 1, votes: 30, pct: 30.0 },
      { tvProductId: 3, votes: 20, pct: 20.0 },
    ]);
  });
  it('handles empty', () => {
    expect(computeAggregate([])).toEqual([]);
  });
  it('handles single', () => {
    expect(computeAggregate([{ tv_product_id: 1, votes: 5 }])).toEqual([
      { tvProductId: 1, votes: 5, pct: 100.0 },
    ]);
  });
  it('rounds to one decimal', () => {
    const rows = [
      { tv_product_id: 1, votes: 1 },
      { tv_product_id: 2, votes: 2 },
    ];
    const out = computeAggregate(rows);
    expect(out[0]).toMatchObject({ tvProductId: 2, pct: 66.7 });
    expect(out[1]).toMatchObject({ tvProductId: 1, pct: 33.3 });
  });
});
