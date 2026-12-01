import { describe, it, expect } from 'vitest';
import { distanceFaq, distanceSlug, parseDistanceSlug, homeFaq, sizeSummary, DISTANCE_FEET } from '@/lib/faq';
import { tvSizeGuide } from '@/lib/calculators';
import type { CompactTV, Ranked } from '@/lib/reco/recommend';

const tv = (over: Partial<Ranked<CompactTV>>): Ranked<CompactTV> =>
  ({
    slug: 'x-65', familySlug: 'x', name: 'Brand X1', brand: 'Brand', size: 65, panel: 'OLED', year: 2026,
    specs: {} as never, scores: {} as never, priceCents: 139999, priceIsMsrp: false, listPriceCents: null,
    retailer: 'Best Buy', url: null, verdict: null, vsAvg90: null, low90Cents: null, spark: [], score: 9.1,
    ...over,
  }) as Ranked<CompactTV>;

describe('distance pages', () => {
  it('round-trips slugs and rejects junk', () => {
    for (const ft of DISTANCE_FEET) expect(parseDistanceSlug(distanceSlug(ft))).toBe(ft);
    expect(parseDistanceSlug('10-meters')).toBeNull();
    expect(parseDistanceSlug('../etc')).toBeNull();
  });

  it('answers with the same size the calculator gives', () => {
    for (const ft of DISTANCE_FEET) {
      const [first] = distanceFaq(ft, 'en');
      expect(first.a).toContain(`${tvSizeGuide(ft * 0.3048).recommended}-inch`);
    }
  });

  it('has Chinese questions for the Chinese page', () => {
    expect(distanceFaq(10, 'zh')[0].q).toMatch(/英尺/);
  });
});

describe('size summary', () => {
  it('says where today’s price comes from, or that it is a launch price', () => {
    const s = sizeSummary(
      65,
      { best: tv({}), value: tv({ name: 'Brand Y', priceIsMsrp: true, priceCents: 99999 }), budget: null },
      'en'
    );
    expect(s).toContain('costs $1,400 at Best Buy today');
    expect(s).toContain('has a launch price of $1,000');
    expect(s).not.toMatch(/\(\s*score[^)]*\(/); // no nested parentheses
  });
});

describe('home FAQ', () => {
  it('quotes the calculator’s sizes', () => {
    const [first] = homeFaq('en');
    expect(first.a).toContain(`${tvSizeGuide(10 * 0.3048).recommended} inches at 10 feet`);
  });
});
