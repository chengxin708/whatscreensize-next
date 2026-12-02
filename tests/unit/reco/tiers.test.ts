import { describe, it, expect } from 'vitest';
import { mainstream, rankFor, tierPicksFor, tvKind, TIER_OF_KIND } from '@/lib/reco/recommend';
import { subScores, type FamilySpecs } from '@/lib/reco/scoring';

const specs = (over: Partial<FamilySpecs>): FamilySpecs => ({
  panel_type: 'Mini-LED',
  tier: 'mid',
  native_refresh_hz: 120,
  hdmi21_ports: 2,
  peak_brightness_nits: 1500,
  dimming_zones: null,
  dolby_vision: true,
  hdr10_plus: true,
  ...over,
});

interface Tv {
  slug: string;
  brand: string;
  specs: FamilySpecs;
  scores: ReturnType<typeof subScores>;
  priceCents: number | null;
  priceIsMsrp: boolean;
}
const tv = (slug: string, brand: string, s: Partial<FamilySpecs>, price: number | null, launch = false): Tv => {
  const sp = specs(s);
  return { slug, brand, specs: sp, scores: subScores(sp), priceCents: price == null ? null : price * 100, priceIsMsrp: launch };
};

const OLED_FLAG = { panel_type: 'OLED', tier: 'flagship', native_refresh_hz: 165, hdmi21_ports: 4, peak_brightness_nits: 2900 };
const OLED_MAIN = { panel_type: 'OLED', tier: 'premium', native_refresh_hz: 165, hdmi21_ports: 4, peak_brightness_nits: 1400 };
const RGB = {
  panel_type: 'Mini-LED',
  rgb_backlight: true,
  tier: 'premium',
  native_refresh_hz: 165,
  hdmi21_ports: 4,
  peak_brightness_nits: 3500,
};
const MINI = { panel_type: 'Mini-LED', tier: 'mid', native_refresh_hz: 144, hdmi21_ports: 4, peak_brightness_nits: 2500 };
const LED = { panel_type: 'LED', tier: 'budget', native_refresh_hz: 60, hdmi21_ports: 0, peak_brightness_nits: 520 };
const LED_UNMEASURED = { ...LED, peak_brightness_nits: null };

const shelf: Tv[] = [
  tv('lg-g-65', 'LG', OLED_FLAG, 2300),
  tv('lg-c-65', 'LG', OLED_MAIN, 1399),
  tv('samsung-s90-65', 'Samsung', OLED_MAIN, 1297),
  tv('hisense-ur9-65', 'Hisense', { ...RGB, tier: 'flagship' }, 1500),
  tv('hisense-ur8-65', 'Hisense', RGB, 900),
  tv('sony-b7-65', 'Sony', RGB, 2600, true),
  tv('tcl-qm7-65', 'TCL', MINI, 798),
  tv('hisense-u7-65', 'Hisense', MINI, 800),
  tv('hisense-u8-65', 'Hisense', { ...MINI, tier: 'premium' }, 900),
  tv('samsung-qn90-65', 'Samsung', { ...MINI, peak_brightness_nits: null }, 1500),
  tv('sony-b3-65', 'Sony', LED, 798),
  tv('samsung-u8000-65', 'Samsung', LED_UNMEASURED, 300),
  tv('lg-qned75-65', 'LG', LED_UNMEASURED, null),
];
const slugs = (list: Array<{ tv: Tv }>) => list.map((p) => p.tv.slug);

describe('what makes the picture', () => {
  it('tells OLED, RGB Mini-LED, Mini-LED and plain LED apart', () => {
    expect(tvKind(specs({ panel_type: 'OLED' }))).toBe('oled');
    expect(tvKind(specs({ panel_type: 'QD-OLED' }))).toBe('oled');
    expect(tvKind(specs({ panel_type: 'Mini-LED', rgb_backlight: true }))).toBe('rgb');
    expect(tvKind(specs({ panel_type: 'Mini-LED' }))).toBe('miniled');
    expect(tvKind(specs({ panel_type: 'LED' }))).toBe('led');
  });

  it('puts OLED and RGB in the top tier, Mini-LED below, regular 4K last', () => {
    expect(TIER_OF_KIND).toEqual({ oled: 'top', rgb: 'top', miniled: 'mid', led: 'basic' });
  });
});

describe('tier picks', () => {
  const p = tierPicksFor(shelf, 'everyday');

  it('top tier: the mainstream OLED and the mainstream RGB TV, not the flagships', () => {
    expect(p.top.map((x) => x.kind)).toEqual(['oled', 'rgb']);
    expect(slugs(p.top)).toEqual(['samsung-s90-65', 'hisense-ur8-65']);
  });

  it('second tier: two Mini-LED TVs from different brands', () => {
    expect(slugs(p.mid)).toEqual(['tcl-qm7-65', 'hisense-u7-65']);
  });

  it('third tier: regular 4K, a measured model before an unmeasured one, never one without a price', () => {
    expect(slugs(p.basic)).toEqual(['sony-b3-65', 'samsung-u8000-65']);
  });

  it('keeps to the budget', () => {
    const b = tierPicksFor(shelf, 'everyday', 1000_00);
    expect(slugs(b.top)).toEqual(['hisense-ur8-65']); // no OLED under $1,000: the one RGB brand that fits
    expect(slugs(b.mid)).toEqual(['tcl-qm7-65', 'hisense-u7-65']);
  });

  it('with no OLED at a size, shows two RGB TVs from different brands', () => {
    const big = shelf.filter((t) => !t.specs.panel_type.includes('OLED'));
    const more = [...big, tv('tcl-rm9-65', 'TCL', RGB, 1900)];
    expect(slugs(tierPicksFor(more, 'everyday').top)).toEqual(['hisense-ur8-65', 'tcl-rm9-65']);
    // a brand with only a launch price is not offered: there is nowhere to buy it yet
    expect(slugs(tierPicksFor(big, 'everyday').top)).toEqual(['hisense-ur8-65']);
  });

  it('leaves a tier empty when nothing is made in it', () => {
    const noBasic = shelf.filter((t) => t.specs.panel_type !== 'LED');
    expect(tierPicksFor(noBasic, 'everyday').basic).toEqual([]);
  });
});

describe('the mainstream model', () => {
  it('prefers a model a store sells today over one with only a launch price', () => {
    const group = rankFor([tv('a', 'A', RGB, 2600, true), tv('b', 'B', { ...RGB, peak_brightness_nits: 2000 }, 3000)], 'everyday');
    expect(mainstream(group)?.slug).toBe('b');
  });

  it('is nothing when no store sells any of them today', () => {
    expect(mainstream(rankFor([tv('a', 'A', RGB, 2600, true)], 'everyday'))).toBeNull();
    expect(mainstream(rankFor([tv('a', 'A', RGB, null)], 'everyday'))).toBeNull();
  });
});
