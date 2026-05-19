import { describe, it, expect, vi, beforeEach } from 'vitest';
import { castVote } from '@/lib/arena/voting';

const mockInsert = vi.fn();
const mockOnConflict = vi.fn();

vi.mock('@/lib/db', () => ({
  db: {
    insert: () => ({ values: () => ({ onConflictDoUpdate: mockOnConflict }) }),
  },
}));

describe('castVote', () => {
  beforeEach(() => {
    mockInsert.mockReset();
    mockOnConflict.mockReset();
  });

  it('UPSERTs a vote', async () => {
    mockOnConflict.mockResolvedValueOnce(undefined);
    await castVote({
      sessionId: 'sess-1',
      yearMonth: '2026-05',
      sizeInches: 65,
      region: 'zh-CN',
      distanceBucket: 'typical',
      tvProductId: 7,
    });
    expect(mockOnConflict).toHaveBeenCalledOnce();
    const arg = mockOnConflict.mock.calls[0][0];
    expect(arg.target).toBeDefined();
    expect(arg.set.tv_product_id).toBe(7);
  });
});
