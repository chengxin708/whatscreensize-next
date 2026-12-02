// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { inShard, parseShard, slugHash } from '../src/shard';
import { turnOf } from '../src/schedule';

const slugs = Array.from({ length: 240 }, (_, i) => `brand-family-${i}-${40 + (i % 9) * 5}`);

describe('splitting a run across machines', () => {
  it('reads "0/2" and treats one machine as no split', () => {
    expect(parseShard('1/2')).toEqual({ index: 1, count: 2 });
    expect(parseShard(' 0 / 3 ')).toEqual({ index: 0, count: 3 });
    expect(parseShard('')).toBeNull();
    expect(parseShard(undefined)).toBeNull();
    expect(parseShard('0/1')).toBeNull();
    expect(() => parseShard('2/2')).toThrow();
    expect(() => parseShard('half')).toThrow();
  });

  it('gives every SKU to exactly one machine, in roughly equal halves', () => {
    const a = slugs.filter((s) => inShard(s, { index: 0, count: 2 }, 7));
    const b = slugs.filter((s) => inShard(s, { index: 1, count: 2 }, 7));
    expect(a.length + b.length).toBe(slugs.length);
    expect(a.filter((s) => b.includes(s))).toEqual([]);
    expect(Math.abs(a.length - b.length)).toBeLessThan(40);
  });

  it('swaps the halves on the next turn, so a machine that is off is covered one run later', () => {
    const now = slugs.filter((s) => inShard(s, { index: 0, count: 2 }, 10));
    const next = slugs.filter((s) => inShard(s, { index: 0, count: 2 }, 11));
    expect(next.filter((s) => now.includes(s))).toEqual([]);
    expect(now.length + next.length).toBe(slugs.length);
  });

  it('checks everything when there is no split', () => {
    expect(slugs.every((s) => inShard(s, null, 3))).toBe(true);
  });

  it('hashes the same everywhere', () => {
    expect(slugHash('lg-c6-65')).toBe(slugHash('lg-c6-65'));
    expect(slugHash('')).toBe(0x811c9dc5);
  });
});

describe('turnOf', () => {
  const times = '06:15,12:15,18:15';
  const tz = 'America/New_York';
  const at = (iso: string) => turnOf(new Date(iso), times, tz);

  it('goes up by one at each scheduled time and carries over midnight', () => {
    const early = at('2026-12-02T10:00:00Z'); // 05:00 in New York
    expect(at('2026-12-02T11:15:00Z')).toBe(early + 1); // 06:15
    expect(at('2026-12-02T11:50:00Z')).toBe(early + 1); // 06:50, a run delayed by jitter
    expect(at('2026-12-02T17:20:00Z')).toBe(early + 2); // 12:20
    expect(at('2026-12-02T23:30:00Z')).toBe(early + 3); // 18:30
    expect(at('2026-12-03T04:30:00Z')).toBe(early + 3); // 23:30, still the evening run's turn
    expect(at('2026-12-03T11:20:00Z')).toBe(early + 4); // next day 06:20
  });

  it('keeps counting with two times a day', () => {
    const two = (iso: string) => turnOf(new Date(iso), '08:00,20:00', tz);
    const first = two('2026-12-02T14:00:00Z'); // 09:00
    expect(two('2026-12-03T02:00:00Z')).toBe(first + 1); // 21:00
    expect(two('2026-12-03T14:00:00Z')).toBe(first + 2); // next day 09:00
  });

  it('never repeats the same half twice in a row', () => {
    const seq = ['2026-12-02T11:20:00Z', '2026-12-02T17:20:00Z', '2026-12-02T23:20:00Z', '2026-12-03T11:20:00Z', '2026-12-03T17:20:00Z', '2026-12-03T23:20:00Z', '2026-12-04T11:20:00Z'].map(
      (t) => at(t) % 2
    );
    for (let i = 1; i < seq.length; i++) expect(seq[i]).not.toBe(seq[i - 1]);
  });
});
