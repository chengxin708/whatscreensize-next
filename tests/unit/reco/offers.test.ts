import { describe, it, expect } from 'vitest';
import { priceFields } from '@/lib/catalog/offers';

const now = new Date('2026-12-01T18:00:00Z');
const at = '2026-12-01T12:00:00Z';

describe('priceFields', () => {
  it('drops an offer far below another store (a mismatched accessory)', () => {
    const p = priceFields(
      'x-65',
      null,
      { updatedAt: at, offers: { 'x-65': { amazon: { priceCents: 8999, lastSuccessAt: at }, bestbuy: { priceCents: 89999, lastSuccessAt: at } } } },
      {},
      now
    );
    expect(p.bestOffer?.retailer).toBe('bestbuy');
    expect(p.offers.find((o) => o.retailer === 'amazon')?.fresh).toBe(false);
  });

  it('keeps a normal sale price', () => {
    const p = priceFields(
      'x-65',
      2699,
      { updatedAt: at, offers: { 'x-65': { amazon: { priceCents: 79990, lastSuccessAt: at }, bestbuy: { priceCents: 99999, lastSuccessAt: at } } } },
      {},
      now
    );
    expect(p.bestOffer?.retailer).toBe('amazon');
  });

  it('falls back to MSRP with no fresh offers', () => {
    const p = priceFields('x-65', 999.99, { updatedAt: null, offers: {} }, {}, now);
    expect(p).toMatchObject({ priceCents: 99999, priceIsMsrp: true, bestOffer: null });
  });
  const file = (offers: Record<string, { priceCents: number; inStock?: boolean; url?: string }>) => ({
    updatedAt: at,
    offers: { 'x-65': Object.fromEntries(Object.entries(offers).map(([r, o]) => [r, { ...o, lastSuccessAt: at }])) },
  });

  it('leads with Amazon even when Best Buy is cheaper, and lists Amazon first', () => {
    const p = priceFields('x-65', 2699, file({ bestbuy: { priceCents: 119999 }, amazon: { priceCents: 129700 } }), {}, now);
    expect(p.offers.map((o) => o.retailer)).toEqual(['amazon', 'bestbuy']);
    expect(p.bestOffer?.retailer).toBe('amazon');
    expect(p.priceCents).toBe(129700);
  });

  it('shows only Amazon and Best Buy when either has it, whatever other stores ask', () => {
    const p = priceFields(
      'x-65',
      2699,
      file({ walmart: { priceCents: 99900 }, pcrichard: { priceCents: 134999 }, bestbuy: { priceCents: 129999 } }),
      {},
      now
    );
    expect(p.offers.map((o) => o.retailer)).toEqual(['bestbuy']);
    expect(p.bestOffer?.retailer).toBe('bestbuy');
  });

  it('moves on to Best Buy when Amazon is out of stock', () => {
    const p = priceFields('x-65', 2699, file({ amazon: { priceCents: 129700, inStock: false }, bestbuy: { priceCents: 139999 } }), {}, now);
    expect(p.bestOffer?.retailer).toBe('bestbuy');
    expect(p.offers.map((o) => o.retailer)).toEqual(['amazon', 'bestbuy']);
  });

  it('falls back to another store only when neither Amazon nor Best Buy sells it today', () => {
    const p = priceFields('x-65', 2699, file({ walmart: { priceCents: 109900 }, pcrichard: { priceCents: 104999 } }), {}, now);
    expect(p.offers.map((o) => o.retailer)).toEqual(['pcrichard', 'walmart']); // cheapest first among the stand-ins
    expect(p.bestOffer?.retailer).toBe('pcrichard');
    expect(p.priceIsMsrp).toBe(false);
  });
});
