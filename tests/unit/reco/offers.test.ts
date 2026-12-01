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
});
