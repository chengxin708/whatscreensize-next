export type Retailer = 'bestbuy' | 'amazon' | 'walmart' | 'pcrichard' | 'official';
export const RETAILERS: Retailer[] = ['bestbuy', 'amazon', 'walmart', 'pcrichard', 'official'];
/** The stores the site shows by preference, in order; the others stand in only when neither has a model. */
export const PRIMARY_RETAILERS: Retailer[] = ['amazon', 'bestbuy', 'official'];

/** One SKU the website wants priced, as returned by GET /api/ingest/targets. */
export interface Target {
  /** tv and monitor listings exclude accessories; accessory listings are arms/stands themselves */
  kind?: 'tv' | 'monitor' | 'accessory';
  slug: string;
  modelNumber: string;
  sizeInches: number;
  brand: string;
  family: string;
  /** model year, when the catalog has it: tells two generations of one series apart */
  year?: number;
  msrpCents: number | null;
  /** the maker's own page for this model or its family, from the catalog */
  officialUrl?: string | null;
  offers: Array<{ retailer: Retailer; retailerItemId: string | null; url: string | null }>;
}

/** A listing seen on a retailer page, before we decide whether it's our TV. */
export interface Listing {
  itemId: string;
  title: string;
  url: string;
  priceCents: number | null;
  listPriceCents: number | null;
  inStock: boolean | null;
  /** sold by the retailer itself (Amazon.com, Walmart.com, Best Buy) */
  firstParty: boolean | null;
}

/** What we send back for one (SKU, retailer) pair. */
export interface PriceResult {
  slug: string;
  retailer: Retailer;
  ok: boolean;
  retailerItemId?: string;
  url?: string;
  /** listing title we matched, kept so matches can be audited */
  title?: string;
  priceCents?: number;
  listPriceCents?: number;
  inStock?: boolean;
  error?: string;
}

export interface RetailerAdapter {
  name: Retailer;
  /** seconds to wait between requests to this retailer [min, max] */
  pause?: [number, number];
  check(target: Target): Promise<PriceResult>;
  close?(): Promise<void>;
}

/** Thrown when a retailer serves a bot check; the run stops using that retailer for the day. */
export class BlockedError extends Error {
  constructor(public retailer: Retailer, detail = 'bot check') {
    super(`${retailer}: ${detail}`);
  }
}
