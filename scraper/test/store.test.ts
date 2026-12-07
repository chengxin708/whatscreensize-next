// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadTargets, mergeResults, stringifyHistory, stringifyOffers, nyDay, type OffersFile } from '../src/store';
import { mergeStatus, stringifyStatus, type MachineStatus } from '../src/store';

const now = new Date('2026-12-01T12:00:00Z'); // 07:00 in New York

describe('mergeResults', () => {
  it('records successes, keeps the old price on failure, and writes the daily lowest', () => {
    const offers: OffersFile = {
      updatedAt: null,
      offers: {
        'lg-c5-65': {
          walmart: { itemId: '1', url: 'https://www.walmart.com/ip/1', priceCents: 120000, lastSuccessAt: '2026-11-30T11:00:00Z' },
        },
      },
    };
    const out = mergeResults(
      offers,
      { 'lg-c5-65': [['2026-11-30', 120000]] },
      [
        { slug: 'lg-c5-65', retailer: 'bestbuy', ok: true, priceCents: 129999, listPriceCents: 269999, url: 'https://www.bestbuy.com/x' },
        { slug: 'lg-c5-65', retailer: 'amazon', ok: true, priceCents: 124900, inStock: true },
        { slug: 'lg-c5-65', retailer: 'walmart', ok: false, error: 'walmart: bot check' },
      ],
      now
    );
    const o = out.offers.offers['lg-c5-65'];
    expect(o.bestbuy).toMatchObject({ priceCents: 129999, listPriceCents: 269999, lastSuccessAt: now.toISOString() });
    expect(o.walmart).toMatchObject({ priceCents: 120000, error: 'walmart: bot check', lastSuccessAt: '2026-11-30T11:00:00Z' });
    // yesterday's Walmart price does not count for today
    expect(out.history['lg-c5-65']).toEqual([
      ['2026-11-30', 120000],
      ['2026-12-01', 124900],
    ]);
    expect(out.offers.updatedAt).toBe(now.toISOString());
  });

  it('ignores out-of-stock prices for the daily lowest and replaces a same-day entry', () => {
    const out = mergeResults(
      { updatedAt: null, offers: {} },
      { a: [['2026-12-01', 150000]] },
      [
        { slug: 'a', retailer: 'amazon', ok: true, priceCents: 90000, inStock: false },
        { slug: 'a', retailer: 'bestbuy', ok: true, priceCents: 140000 },
      ],
      now
    );
    expect(out.history.a).toEqual([['2026-12-01', 140000]]);
  });

  it('records the lowest price of the day across every store', () => {
    const out = mergeResults(
      { updatedAt: null, offers: {} },
      {},
      [
        { slug: 'a', retailer: 'amazon', ok: true, priceCents: 129700 },
        { slug: 'a', retailer: 'official', ok: true, priceCents: 139999 },
        { slug: 'a', retailer: 'pcrichard', ok: true, priceCents: 119999 },
      ],
      now
    );
    expect(out.history.a).toEqual([['2026-12-01', 119999]]);
  });

  it('does not mutate its inputs', () => {
    const offers: OffersFile = { updatedAt: null, offers: {} };
    const history = {};
    mergeResults(offers, history, [{ slug: 'a', retailer: 'amazon', ok: true, priceCents: 100000 }], now);
    expect(offers.offers).toEqual({});
    expect(history).toEqual({});
  });
});

describe('file format', () => {
  it('writes one SKU per line and stays valid JSON', () => {
    const h = stringifyHistory({ b: [['2026-12-01', 1]], a: [['2026-12-01', 2]] });
    expect(h.split('\n')[1]).toMatch(/^ {2}"a"/);
    expect(JSON.parse(h)).toEqual({ a: [['2026-12-01', 2]], b: [['2026-12-01', 1]] });
    const o = stringifyOffers({ updatedAt: 'x', offers: { a: { amazon: { priceCents: 1 } } } });
    expect(JSON.parse(o)).toEqual({ updatedAt: 'x', offers: { a: { amazon: { priceCents: 1 } } } });
    expect(stringifyHistory({})).toBe('{}\n');
  });

  it('uses the New York calendar day', () => {
    expect(nyDay(new Date('2026-12-02T03:00:00Z'))).toBe('2026-12-01');
  });
});

describe('loadTargets', () => {
  it('reads TVs and monitors, and carries known retailer ids', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'wss-'));
    mkdirSync(path.join(dir, 'data/catalog'), { recursive: true });
    mkdirSync(path.join(dir, 'data/prices'), { recursive: true });
    writeFileSync(
      path.join(dir, 'data/catalog/tvs.json'),
      JSON.stringify({ families: [{ slug: 'lg-c6', brand: 'LG', family: 'C6', skus: [{ size: 65, model: 'OLED65C6PUA', msrp: 2699 }] }] })
    );
    writeFileSync(
      path.join(dir, 'data/catalog/monitors.json'),
      JSON.stringify({ monitors: [{ slug: 'dell-u2725qe', brand: 'Dell', model: 'U2725QE', size: 26.9, msrp: 879.99, ids: { bestbuy: '6600000' } }] })
    );
    writeFileSync(
      path.join(dir, 'data/prices/offers.json'),
      JSON.stringify({ updatedAt: null, offers: { 'lg-c6-65': { amazon: { itemId: 'B0GRK5D3RW' } } } })
    );
    const t = loadTargets(dir);
    expect(t.map((x) => x.slug)).toEqual(['lg-c6-65', 'dell-u2725qe']);
    expect(t[0].offers.find((o) => o.retailer === 'amazon')?.retailerItemId).toBe('B0GRK5D3RW');
    expect(t[1]).toMatchObject({ modelNumber: 'U2725QE', family: 'U2725QE', sizeInches: 27, msrpCents: 87999 });
    expect(t[1].offers.find((o) => o.retailer === 'bestbuy')?.retailerItemId).toBe('6600000');
  });
});

describe('status file', () => {
  const run = (finishedAt: string, over: Partial<MachineStatus> = {}): MachineStatus => ({
    startedAt: '2026-12-07T11:20:00.000Z',
    finishedAt,
    nextRunBy: '2026-12-07T21:55:00.000Z',
    skus: 120,
    ok: 265,
    failed: 277,
    blocked: [],
    stores: { amazon: { ok: 70, failed: 50 } },
    ...over,
  });

  it("replaces a machine's own entry and leaves the other machine's alone", () => {
    const first = mergeStatus(null, 'nas', run('2026-12-07T13:00:00.000Z'));
    const second = mergeStatus(first, 'office', run('2026-12-07T13:21:00.000Z', { blocked: ['amazon'] }));
    const third = mergeStatus(second, 'nas', run('2026-12-07T19:00:00.000Z'));
    expect(Object.keys(third.machines)).toEqual(['nas', 'office']);
    expect(third.machines.nas.finishedAt).toBe('2026-12-07T19:00:00.000Z');
    expect(third.machines.office).toEqual(second.machines.office);
  });

  it('writes one machine per line and reads back the same', () => {
    const file = mergeStatus(mergeStatus(null, 'office', run('2026-12-07T13:21:00.000Z')), 'nas', run('2026-12-07T13:00:00.000Z'));
    const text = stringifyStatus(file);
    expect(JSON.parse(text)).toEqual(file);
    expect(text.split('\n').filter((l) => l.includes('finishedAt'))).toHaveLength(2);
    expect(text.indexOf('"nas"')).toBeLessThan(text.indexOf('"office"'));
  });
});
