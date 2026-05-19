import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchLineup } from '@/lib/arena/lineup';

const mockSelect = vi.fn();
vi.mock('@/lib/db', () => ({
  db: { select: () => ({ from: () => ({ where: () => mockSelect() }) }) },
}));

describe('fetchLineup', () => {
  beforeEach(() => mockSelect.mockReset());

  it('returns current month lineup when present', async () => {
    mockSelect.mockResolvedValueOnce([{
      year_month: '2026-05',
      size_inches: 65,
      region: 'zh-CN',
      tv_product_ids: [1, 2, 3],
    }]);
    const r = await fetchLineup({ yearMonth: '2026-05', sizeInches: 65, region: 'zh-CN' });
    expect(r.lineup?.tv_product_ids).toEqual([1, 2, 3]);
    expect(r.fallback).toBe(false);
  });

  it('falls back to previous month when current is missing', async () => {
    mockSelect
      .mockResolvedValueOnce([])  // current missing
      .mockResolvedValueOnce([{   // previous found
        year_month: '2026-04',
        size_inches: 65,
        region: 'zh-CN',
        tv_product_ids: [10, 11],
      }]);
    const r = await fetchLineup({ yearMonth: '2026-05', sizeInches: 65, region: 'zh-CN' });
    expect(r.fallback).toBe(true);
    expect(r.lineup?.tv_product_ids).toEqual([10, 11]);
  });

  it('returns null lineup when neither current nor previous exists', async () => {
    mockSelect.mockResolvedValue([]);
    const r = await fetchLineup({ yearMonth: '2026-05', sizeInches: 65, region: 'zh-CN' });
    expect(r.lineup).toBeNull();
  });
});
