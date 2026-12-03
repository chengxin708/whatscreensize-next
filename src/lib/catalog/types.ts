/**
 * Shapes of the JSON files under /data. The catalog is edited by hand;
 * the price files are written by the NAS scraper three times a day.
 */

export type RetailerId = 'bestbuy' | 'amazon' | 'walmart' | 'pcrichard' | 'official';

/** The order stores are listed in: Amazon first, then Best Buy, the maker's own store, and the rest. */
export const STORE_ORDER: RetailerId[] = ['amazon', 'bestbuy', 'official', 'walmart', 'pcrichard'];

export const RETAILER_NAMES: Record<RetailerId, string> = {
  bestbuy: 'Best Buy',
  amazon: 'Amazon',
  walmart: 'Walmart',
  pcrichard: 'P.C. Richard & Son',
  // the maker's own store; pages show the brand's name instead
  official: 'Official site',
};

export interface CatalogSku {
  size: number;
  /** manufacturer model number, e.g. OLED65C5PUA; null when only a retailer id is known */
  model: string | null;
  /** launch list price in USD */
  msrp: number | null;
  ids?: Partial<Record<RetailerId, string | null>>;
  /** overall TV width without stand, inches */
  widthIn?: number | null;
  /** the TV's own stand: feet near the edges, a center pedestal, or adjustable feet */
  stand?: { type: 'feet' | 'pedestal' | 'adjustable'; spanIn: number | null; altSpanIn?: number | null; depthIn?: number | null } | null;
  standSource?: string | null;
  /** false when the set ships with a wall bracket and the stand is sold separately */
  standIncluded?: boolean;
}

export interface CatalogFamily {
  slug: string; // lg-c5
  brand: string;
  family: string; // C5
  name: string; // LG C5 OLED evo
  year: number;
  tier: 'flagship' | 'premium' | 'mid' | 'budget';
  /** the maker's own US product page for this family */
  officialUrl?: string | null;
  panel: 'OLED' | 'QD-OLED' | 'Mini-LED' | 'LED';
  /** Mini-LED only: red, green and blue LEDs behind the panel instead of white or blue ones */
  backlight?: 'rgb' | null;
  panelDetail?: string | null;
  refreshHz: number | null;
  hdmi21: number | null;
  peakNits: number | null;
  zones: number | null;
  dolbyVision: boolean | null;
  hdr10Plus: boolean | null;
  os: string | null;
  notes?: string | null;
  sources?: string[];
  /** official product photos; `sizes` limits one to the sizes that share its design (empty = all) */
  images?: Array<{ file: string; sizes?: number[]; credit: string; source: string }>;
  skus: CatalogSku[];
}

export interface Catalog {
  families: CatalogFamily[];
}

export interface OfferRecord {
  itemId?: string;
  url?: string;
  priceCents?: number;
  listPriceCents?: number;
  inStock?: boolean;
  checkedAt?: string; // ISO
  lastSuccessAt?: string; // ISO
  error?: string;
}

export interface OffersFile {
  updatedAt: string | null;
  offers: Record<string, Partial<Record<RetailerId, OfferRecord>>>;
}

/** sku slug → [day, lowest in-stock cents] sorted by day */
export type HistoryFile = Record<string, Array<[string, number]>>;

export function skuSlug(familySlug: string, size: number): string {
  return `${familySlug}-${size}`;
}
