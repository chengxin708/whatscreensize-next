/** Monitor catalog → listings (pure) and the compact form the /monitor page ships to the browser. */
import { monitorBaseScores, ppiOf, type MonitorBaseScores, type MonitorSpecs } from '@/lib/reco/monitorScoring';
import type { PriceVerdict } from '@/lib/pricing/stats';
import { priceFields, storePrices, type PricedFields, type StorePrice } from './offers';
import type { HistoryFile, OffersFile, RetailerId } from './types';

export interface CatalogMonitor {
  slug: string; // dell-u2725qe
  brand: string;
  model: string; // U2725QE
  name: string;
  /** the maker's own US product page */
  officialUrl?: string | null;
  year: number;
  tier: 'flagship' | 'premium' | 'mid' | 'budget';
  size: number;
  aspect: string; // 16:9 | 21:9 | 32:9 | 16:10
  resolution: string; // 3840x2160
  panel: string;
  refreshHz: number | null;
  curved: boolean | null;
  peakNits: number | null;
  hdrCert: string | null;
  usbcW: number | null;
  dp: string | null;
  hdmi21: boolean | null;
  kvm: boolean | null;
  p3: number | null;
  /** the maker lists "P3 wide color" without a percentage */
  p3Claimed?: boolean;
  msrp: number | null;
  /** panel weight without its stand, pounds */
  weightLb?: number | null;
  /** VESA pattern: "100x100", "75x75", "none", or "adapter" */
  vesa?: string | null;
  mountSource?: string | null;
  ids?: Partial<Record<RetailerId, string | null>>;
  notes?: string | null;
  sources?: string[];
}

export interface MonitorCatalog {
  monitors: CatalogMonitor[];
}

export interface MonitorListing extends PricedFields {
  m: Omit<CatalogMonitor, 'sources' | 'ids'>;
  ppi: number;
  specs: MonitorSpecs;
  base: MonitorBaseScores;
}

export function monitorSpecs(m: CatalogMonitor): MonitorSpecs {
  return {
    size: m.size,
    resolution: m.resolution,
    panel: m.panel,
    refreshHz: m.refreshHz,
    peakNits: m.peakNits,
    p3: m.p3,
    p3Claimed: m.p3Claimed === true,
    usbcW: m.usbcW,
    kvm: m.kvm,
  };
}

export function buildMonitorListings(
  catalog: MonitorCatalog,
  offersFile: OffersFile,
  history: HistoryFile,
  now = new Date()
): MonitorListing[] {
  return catalog.monitors.map((cm) => {
    const { sources: _s, ids: _i, ...m } = cm;
    const specs = monitorSpecs(cm);
    return {
      m,
      ppi: ppiOf(cm.size, cm.resolution),
      specs,
      base: monitorBaseScores(specs),
      ...priceFields(cm.slug, cm.msrp, offersFile, history, now, cm.brand),
    };
  });
}

/** What the browser needs to rank monitors for any distance, use and budget. */
export interface CompactMonitor {
  slug: string;
  name: string;
  brand: string;
  model: string;
  size: number;
  aspect: string;
  resolution: string;
  panel: string;
  refreshHz: number | null;
  curved: boolean | null;
  year: number;
  ppi: number;
  specs: MonitorSpecs;
  base: MonitorBaseScores;
  priceCents: number | null;
  priceIsMsrp: boolean;
  listPriceCents: number | null;
  retailer: string | null;
  url: string | null;
  /** every shown store's price today, Amazon first */
  stores: StorePrice[];
  verdict: PriceVerdict | null;
  vsAvg90: number | null;
  spark: number[];
  weightLb: number | null;
  vesa: string | null;
}

export function toCompactMonitor(l: MonitorListing): CompactMonitor {
  return {
    slug: l.m.slug,
    name: l.m.name,
    brand: l.m.brand,
    model: l.m.model,
    size: l.m.size,
    aspect: l.m.aspect,
    resolution: l.m.resolution,
    panel: l.m.panel,
    refreshHz: l.m.refreshHz,
    curved: l.m.curved,
    year: l.m.year,
    ppi: l.ppi,
    specs: l.specs,
    base: l.base,
    priceCents: l.priceCents,
    priceIsMsrp: l.priceIsMsrp,
    listPriceCents: l.bestOffer?.listPriceCents ?? null,
    retailer: l.bestOffer?.retailerName ?? null,
    url: l.bestOffer?.url ?? null,
    stores: storePrices(l),
    verdict: l.stats?.verdict ?? null,
    vsAvg90: l.stats?.vsAvg90 ?? null,
    spark: l.history.slice(-90).map((p) => p.cents),
    weightLb: l.m.weightLb ?? null,
    vesa: l.m.vesa ?? null,
  };
}
