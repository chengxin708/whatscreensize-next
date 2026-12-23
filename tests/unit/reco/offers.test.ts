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

  it('keeps the price two stores agree on when a third lists a 2-pack', () => {
    // hp-527pu on 2026-12-08: Best Buy's listing was a 2 Pack
    const p = priceFields('x-65', null, file({ amazon: { priceCents: 31999 }, walmart: { priceCents: 30999 }, bestbuy: { priceCents: 80999 } }), {}, now);
    expect(p.bestOffer?.retailer).toBe('walmart');
    expect(p.priceCents).toBe(30999);
    expect(p.offers.find((o) => o.retailer === 'amazon')?.fresh).toBe(true);
  });

  it('still drops one price far below what the other stores agree on', () => {
    // sony-bravia-7-ii-75 on 2026-12-09
    const p = priceFields(
      'x-65',
      3099.99,
      file({ amazon: { priceCents: 74999 }, bestbuy: { priceCents: 199999 }, pcrichard: { priceCents: 199800 }, official: { priceCents: 199999 } }),
      {},
      now
    );
    expect(p.offers.find((o) => o.retailer === 'amazon')?.fresh).toBe(false);
    expect(p.priceCents).toBe(199800);
  });

  it('lists Amazon first and leads with the lowest price', () => {
    const p = priceFields('x-65', 2699, file({ bestbuy: { priceCents: 119999 }, amazon: { priceCents: 129700 } }), {}, now);
    expect(p.offers.map((o) => o.retailer)).toEqual(['amazon', 'bestbuy']);
    expect(p.bestOffer?.retailer).toBe('bestbuy');
    expect(p.priceCents).toBe(119999);
  });

  it('shows every store, in the listing order', () => {
    const p = priceFields(
      'x-65',
      2699,
      file({ walmart: { priceCents: 99900 }, pcrichard: { priceCents: 134999 }, official: { priceCents: 139999 }, bestbuy: { priceCents: 129999 }, amazon: { priceCents: 131000 } }),
      {},
      now,
      'LG'
    );
    expect(p.offers.map((o) => o.retailer)).toEqual(['amazon', 'bestbuy', 'official', 'walmart', 'pcrichard']);
    expect(p.offers[2].retailerName).toBe('LG'); // the maker's store goes by the maker's name
    expect(p.bestOffer?.retailer).toBe('walmart');
  });

  it('gives a tie to the store listed first, and skips one that is out of stock', () => {
    const tie = priceFields('x-65', 2699, file({ bestbuy: { priceCents: 129700 }, amazon: { priceCents: 129700 } }), {}, now);
    expect(tie.bestOffer?.retailer).toBe('amazon');
    // a few cents apart reads as the same price on the page: still Amazon's
    const cents = priceFields('x-65', 2699, file({ walmart: { priceCents: 99995 }, amazon: { priceCents: 99999 } }), {}, now);
    expect(cents.bestOffer?.retailer).toBe('amazon');
    const out = priceFields('x-65', 2699, file({ amazon: { priceCents: 119900, inStock: false }, bestbuy: { priceCents: 139999 } }), {}, now);
    expect(out.bestOffer?.retailer).toBe('bestbuy');
    expect(out.offers.map((o) => o.retailer)).toEqual(['amazon', 'bestbuy']);
  });
});
