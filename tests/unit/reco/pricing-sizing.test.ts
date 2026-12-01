import { describe, it, expect } from 'vitest';
import { computePriceStats, dailyLowest, dayString, formatUsd } from '@/lib/pricing/stats';
import { tvSizeGuide, sizeFit, fovForDiagonal, diagonalForFov, idealDistanceRange, tvWidthIn, largestSizeWithin, consoleBalance, STANDARD_STAND_IN } from '@/lib/calculators';

function series(start: string, prices: number[]) {
  const d0 = Date.parse(start + 'T00:00:00Z');
  return prices.map((cents, i) => ({ day: new Date(d0 + i * 86_400_000).toISOString().slice(0, 10), cents }));
}

describe('dailyLowest', () => {
  it('keeps the lowest price per day and sorts by day', () => {
    const out = dailyLowest([
      { day: '2026-11-02', cents: 900 },
      { day: '2026-11-01', cents: 1000 },
      { day: '2026-11-02', cents: 800 },
    ]);
    expect(out).toEqual([
      { day: '2026-11-01', cents: 1000 },
      { day: '2026-11-02', cents: 800 },
    ]);
  });
});

describe('computePriceStats', () => {
  it('returns null for an empty series', () => {
    expect(computePriceStats([], '2026-12-01')).toBeNull();
  });

  it('marks fresh products as new', () => {
    const s = series('2026-11-25', [1000, 990, 980]);
    expect(computePriceStats(s, '2026-11-27')?.verdict).toBe('new');
  });

  it('flags a 90-day low', () => {
    const s = series('2026-10-01', [...Array(40).fill(150000), 120000]);
    const st = computePriceStats(s, s[s.length - 1].day)!;
    expect(st.verdict).toBe('lowest');
    expect(st.low90Cents).toBe(120000);
    expect(st.vsAvg90).toBeLessThan(0);
  });

  it('flags a price above the average as high', () => {
    const s = series('2026-10-01', [...Array(40).fill(100000), 120000]);
    expect(computePriceStats(s, s[s.length - 1].day)!.verdict).toBe('high');
  });

  it('ignores prices older than 90 days for the window but keeps all-time low', () => {
    const s = [{ day: '2026-01-01', cents: 50000 }, ...series('2026-11-01', Array(20).fill(100000))];
    const st = computePriceStats(s, '2026-11-20')!;
    expect(st.low90Cents).toBe(100000);
    expect(st.allTimeLowCents).toBe(50000);
  });
});

describe('helpers', () => {
  it('formats dollars', () => {
    expect(formatUsd(129999)).toBe('$1,300');
    expect(formatUsd(4999)).toBe('$49.99');
    expect(formatUsd(null)).toBe('—');
  });

  it('formats New York dates', () => {
    // 03:00 UTC on Dec 2 is still Dec 1 in New York
    expect(dayString(new Date('2026-12-02T03:00:00Z'))).toBe('2026-12-01');
  });
});

describe('tv sizing', () => {
  it('round-trips field of view and diagonal', () => {
    const d = diagonalForFov(3, 30);
    expect(fovForDiagonal(3, d)).toBeCloseTo(30, 5);
  });

  it('recommends sensible sizes for common distances', () => {
    expect(tvSizeGuide(3).recommended).toBe(75);
    expect(tvSizeGuide(3).immersive).toBe(85);
    expect(tvSizeGuide(2.5).recommended).toBe(65);
    expect(tvSizeGuide(1.5).recommended).toBe(43);
  });

  it('always offers an immersive size larger than the recommended one', () => {
    for (const d of [1, 1.8, 2.2, 3.3, 4.5, 6]) {
      const g = tvSizeGuide(d);
      expect(g.immersive).toBeGreaterThanOrEqual(g.recommended);
    }
  });

  it('labels size fit by viewing angle', () => {
    expect(sizeFit(43, 4)).toBe('small');
    expect(sizeFit(75, 3)).toBe('ideal');
    expect(sizeFit(98, 3)).toBe('immersive');
    expect(sizeFit(115, 2)).toBe('too-big');
  });

  it('gives an ideal distance band that contains the recommended distance', () => {
    const r = idealDistanceRange(75);
    expect(r.min).toBeLessThan(3);
    expect(r.max).toBeGreaterThan(3);
  });
});

describe('tv stand width', () => {
  it('estimates TV body width from the diagonal', () => {
    expect(tvWidthIn(65)).toBe(57.3);
    expect(tvWidthIn(75)).toBe(66);
  });

  it('judges how a TV looks with a typical 71 in (180 cm) TV stand', () => {
    expect(STANDARD_STAND_IN).toBe(71);
    expect(consoleBalance(tvWidthIn(55), 71).status).toBe('balanced');
    expect(consoleBalance(tvWidthIn(65), 71).status).toBe('balanced');
    // 75": 66 in on a 71 in stand, nearly flush; 74 in or wider looks settled
    expect(consoleBalance(tvWidthIn(75), 71)).toMatchObject({ status: 'flush', minStandIn: 74 });
    // 85": wider than the stand, 65" is the largest that looks right
    expect(consoleBalance(tvWidthIn(85), 71)).toMatchObject({ status: 'over', largest: 65 });
    // 43": lost on a long stand, 50" is the nearest size that fills it
    expect(consoleBalance(tvWidthIn(43), 71)).toMatchObject({ status: 'small', smallest: 50 });
  });

  it('finds the largest size that stays within a stand', () => {
    expect(largestSizeWithin(60)).toBe(65);
    expect(largestSizeWithin(70)).toBe(77);
    expect(largestSizeWithin(20)).toBeNull();
  });
});
