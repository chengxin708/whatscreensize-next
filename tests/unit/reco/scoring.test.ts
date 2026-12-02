import { describe, it, expect } from 'vitest';
import {
  subScores,
  overallScore,
  contrastScore,
  brightnessScore,
  motionScore,
  choosePicks,
  type FamilySpecs,
} from '@/lib/reco/scoring';
import { prosAndCons } from '@/lib/reco/reasons';

const oled: FamilySpecs = {
  panel_type: 'OLED',
  tier: 'premium',
  native_refresh_hz: 144,
  hdmi21_ports: 4,
  peak_brightness_nits: 1000,
  dimming_zones: null,
  dolby_vision: true,
  hdr10_plus: false,
};

const miniLed: FamilySpecs = {
  panel_type: 'Mini-LED',
  tier: 'premium',
  native_refresh_hz: 144,
  hdmi21_ports: 2,
  peak_brightness_nits: 2500,
  dimming_zones: 2000,
  dolby_vision: true,
  hdr10_plus: true,
};

const budgetLed: FamilySpecs = {
  panel_type: 'LED',
  tier: 'budget',
  native_refresh_hz: 60,
  hdmi21_ports: 0,
  peak_brightness_nits: 300,
  dimming_zones: null,
  dolby_vision: false,
  hdr10_plus: true,
};

describe('sub-scores', () => {
  it('gives OLED perfect contrast and scales Mini-LED by zones', () => {
    expect(contrastScore(oled)).toBe(10);
    expect(contrastScore({ ...miniLed, dimming_zones: 100 })).toBe(6);
    expect(contrastScore({ ...miniLed, dimming_zones: 5000 })).toBe(9);
    expect(contrastScore({ ...miniLed, dimming_zones: null })).toBe(8.2); // premium tier fallback
    expect(contrastScore({ ...miniLed, tier: 'budget', dimming_zones: null })).toBe(6.5);
    expect(contrastScore(budgetLed)).toBe(3.5);
  });

  it('maps brightness on a log scale and clamps', () => {
    expect(brightnessScore({ ...oled, peak_brightness_nits: 600 })).toBe(5);
    expect(brightnessScore({ ...oled, peak_brightness_nits: 1200 })).toBe(7.5);
    expect(brightnessScore({ ...oled, peak_brightness_nits: 9000 })).toBe(10);
    expect(brightnessScore({ ...oled, peak_brightness_nits: 100 })).toBe(0);
  });

  it('falls back to a panel default when nits are unknown', () => {
    expect(brightnessScore({ ...oled, peak_brightness_nits: null })).toBeGreaterThan(0);
  });

  it('rewards high refresh, HDMI 2.1 and OLED response time', () => {
    expect(motionScore(oled)).toBe(9.5); // 8.5 + 0.5 ports + 0.5 oled
    expect(motionScore(budgetLed)).toBe(2.5); // 4 - 1.5
  });
});

describe('overall score by use case', () => {
  it('prefers OLED for movies and Mini-LED for bright rooms', () => {
    const o = subScores(oled);
    const m = subScores(miniLed);
    expect(overallScore(o, 'movies')).toBeGreaterThan(overallScore(m, 'movies'));
    expect(overallScore(m, 'bright')).toBeGreaterThan(overallScore(o, 'bright'));
  });

  it('keeps every score within 0–10', () => {
    for (const s of [oled, miniLed, budgetLed]) {
      for (const use of ['everyday', 'movies', 'bright', 'gaming', 'sports'] as const) {
        const v = overallScore(subScores(s), use);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(10);
      }
    }
  });
});

describe('choosePicks', () => {
  const items = [
    { id: 1, score: 9.0, priceCents: 250000 },
    { id: 2, score: 8.6, priceCents: 150000 },
    { id: 6, score: 8.2, priceCents: 120000 },
    { id: 3, score: 7.2, priceCents: 70000 },
    { id: 4, score: 6.0, priceCents: 50000 },
    { id: 5, score: 9.5, priceCents: null },
  ];

  it('ignores unpriced items when priced ones exist', () => {
    expect(choosePicks(items).best?.id).toBe(1);
  });

  it('picks the cheapest TV within a point of the best as value', () => {
    // 8.6 @ $1,500 and 8.2 @ $1,200 are both within 1 point of 9.0 → cheaper wins
    expect(choosePicks(items).value?.id).toBe(6);
  });

  it('picks the cheapest TV that still qualifies as budget', () => {
    // at least 10% under the value pick ($1,200): 7.2 @ $700 and 6.0 @ $500 → the cheaper one
    expect(choosePicks(items).budget?.id).toBe(4);
  });

  it('never picks a TV that scores under 6, however cheap', () => {
    const p = choosePicks([
      { id: 1, score: 9.0, priceCents: 200000 },
      { id: 2, score: 8.5, priceCents: 90000 },
      { id: 3, score: 5.9, priceCents: 30000 },
    ]);
    expect(p.value?.id).toBe(2);
    expect(p.budget).toBeNull();
  });

  it('gives no picks when nothing scores 6', () => {
    expect(choosePicks([{ id: 1, score: 4.2, priceCents: 45000 }])).toEqual({
      best: null,
      value: null,
      budget: null,
    });
  });

  it('ranks but never picks a TV whose score rests on an estimate', () => {
    const p = choosePicks([
      { id: 1, score: 9.6, priceCents: 150000, estimated: true },
      { id: 2, score: 9.0, priceCents: 200000 },
      { id: 3, score: 7.0, priceCents: 50000, estimated: true },
    ]);
    expect(p.best?.id).toBe(2);
    expect(p.value).toBeNull();
    expect(p.budget).toBeNull();
  });

  it('leaves budget empty when the cheapest good TV is not meaningfully cheaper', () => {
    const p = choosePicks([
      { id: 1, score: 9.0, priceCents: 100000 },
      { id: 2, score: 8.5, priceCents: 60000 },
      { id: 3, score: 6.6, priceCents: 54800 },
    ]);
    expect(p.value?.id).toBe(2);
    expect(p.budget).toBeNull(); // $548 is not 10% under the $600 value pick
  });

  it('respects a budget cap', () => {
    const p = choosePicks(items, 160000);
    expect(p.best?.id).toBe(2);
    expect(p.value?.id).toBe(6);
    expect(p.budget?.id).toBe(4);
  });

  it('leaves value empty when nothing cheaper comes close, and budgets off the best price', () => {
    const p = choosePicks([
      { id: 1, score: 9.4, priceCents: 700000 },
      { id: 2, score: 7.0, priceCents: 300000 },
      { id: 3, score: 6.5, priceCents: 100000 },
    ]);
    expect(p.value).toBeNull();
    expect(p.budget?.id).toBe(3); // the cheapest that still scores 6, well under the $7,000 best
  });

  it('returns nulls when nothing fits the budget', () => {
    expect(choosePicks(items, 1000)).toEqual({ best: null, value: null, budget: null });
  });

  it('picks nothing that no store sells today: no price, or only a launch price', () => {
    expect(
      choosePicks([
        { id: 1, score: 8, priceCents: null },
        { id: 2, score: 9, priceCents: 110000, priceIsMsrp: true },
      ])
    ).toEqual({ best: null, value: null, budget: null });
    const p = choosePicks([
      { id: 1, score: 9.8, priceCents: 110000, priceIsMsrp: true },
      { id: 2, score: 9.0, priceCents: 43000 },
    ]);
    expect(p.best?.id).toBe(2);
  });

  it('breaks score ties by lower price', () => {
    const p = choosePicks([
      { id: 1, score: 8, priceCents: 200000 },
      { id: 2, score: 8, priceCents: 100000 },
    ]);
    expect(p.best?.id).toBe(2);
  });
});

describe('pros and cons', () => {
  it('describes OLED and budget LED differently, in both languages', () => {
    const o = prosAndCons(oled, subScores(oled), 'en');
    expect(o.pros.map((r) => r.key)).toContain('perfect-blacks');
    const b = prosAndCons(budgetLed, subScores(budgetLed), 'zh');
    expect(b.cons.map((r) => r.key)).toEqual(expect.arrayContaining(['dim', 'gray-blacks']));
    expect(b.cons[0].text).toMatch(/[一-鿿]/);
  });

  it('caps the number of reasons', () => {
    const r = prosAndCons(miniLed, subScores(miniLed), 'en', 2);
    expect(r.pros.length).toBeLessThanOrEqual(2);
  });
});
