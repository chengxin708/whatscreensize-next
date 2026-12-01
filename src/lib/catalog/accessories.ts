/** Monitor arms and desk stands: catalog shape, listings, and "will this arm hold my monitor?". */
import { priceFields, type PricedFields } from './offers';
import type { HistoryFile, OffersFile, RetailerId } from './types';

export type ArmTier = 'good' | 'premium' | 'ultimate';

export interface CatalogAccessory {
  slug: string;
  kind: 'arm' | 'stand';
  tier: ArmTier | null;
  brand: string;
  model: string | null;
  name: string;
  monitors: number | null;
  minWeightLb: number | null;
  maxWeightLb: number | null;
  maxScreenIn: number | null;
  vesa: string[] | null;
  mount: string | null;
  spring: string | null;
  heightRangeIn: number | null;
  warrantyYears: number | null;
  msrp: number | null;
  ids?: Partial<Record<RetailerId, string | null>>;
  image?: { file: string; credit: string; source: string } | null;
  notes?: string | null;
  sources?: string[];
}

export interface AccessoryCatalog {
  items: CatalogAccessory[];
}

export interface AccessoryListing extends PricedFields {
  a: Omit<CatalogAccessory, 'sources' | 'ids'>;
}

export function buildAccessoryListings(
  catalog: AccessoryCatalog,
  offersFile: OffersFile,
  history: HistoryFile,
  now = new Date()
): AccessoryListing[] {
  return catalog.items.map((item) => {
    const { sources: _s, ids: _i, ...a } = item;
    return { a, ...priceFields(item.slug, item.msrp, offersFile, history, now) };
  });
}

/** Compact form for the browser. */
export interface CompactAccessory {
  slug: string;
  kind: 'arm' | 'stand';
  tier: ArmTier | null;
  brand: string;
  name: string;
  monitors: number | null;
  minWeightLb: number | null;
  maxWeightLb: number | null;
  maxScreenIn: number | null;
  vesa: string[] | null;
  mount: string | null;
  spring: string | null;
  heightRangeIn: number | null;
  warrantyYears: number | null;
  priceCents: number | null;
  priceIsMsrp: boolean;
  retailer: string | null;
  url: string | null;
  image: { src: string; credit: string } | null;
}

export function toCompactAccessory(l: AccessoryListing): CompactAccessory {
  const a = l.a;
  return {
    slug: a.slug,
    kind: a.kind,
    tier: a.tier,
    brand: a.brand,
    name: a.name,
    monitors: a.monitors,
    minWeightLb: a.minWeightLb,
    maxWeightLb: a.maxWeightLb,
    maxScreenIn: a.maxScreenIn,
    vesa: a.vesa,
    mount: a.mount,
    spring: a.spring,
    heightRangeIn: a.heightRangeIn,
    warrantyYears: a.warrantyYears,
    priceCents: l.priceCents,
    priceIsMsrp: l.priceIsMsrp,
    retailer: l.bestOffer?.retailerName ?? null,
    url: l.bestOffer?.url ?? null,
    image: a.image ? { src: `/images/products/accessories/${a.image.file}`, credit: a.image.credit } : null,
  };
}

/* ---------------------------- compatibility ---------------------------- */

export interface MountInfo {
  size: number;
  weightLb: number | null; // panel without stand
  vesa: string | null; // "100x100" | "75x75" | "none" | "adapter"
}

export type ArmFit = 'fits' | 'too-heavy' | 'too-light' | 'too-big' | 'no-vesa' | 'adapter' | 'unknown';

export function armFit(arm: Pick<CompactAccessory, 'minWeightLb' | 'maxWeightLb' | 'maxScreenIn' | 'vesa'>, m: MountInfo): ArmFit {
  if (m.vesa === 'none') return 'no-vesa';
  if (m.vesa && m.vesa !== 'adapter' && arm.vesa && arm.vesa.length && !arm.vesa.includes(m.vesa)) return 'no-vesa';
  if (m.weightLb == null || arm.maxWeightLb == null) return 'unknown';
  if (m.weightLb > arm.maxWeightLb) return 'too-heavy';
  if (arm.minWeightLb != null && m.weightLb < arm.minWeightLb) return 'too-light';
  if (arm.maxScreenIn != null && m.size > arm.maxScreenIn + 0.5) return 'too-big';
  if (m.vesa === 'adapter') return 'adapter';
  return 'fits';
}
