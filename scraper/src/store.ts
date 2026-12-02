/**
 * Read the catalog from the repo and merge price results into the data files.
 * Pure functions + thin file helpers; the file formats are shared with the website
 * (src/lib/catalog/types.ts).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PRIMARY_RETAILERS, RETAILERS, type PriceResult, type Retailer, type Target } from './types';

interface CatalogSku {
  size: number;
  model: string | null;
  msrp: number | null;
  ids?: Partial<Record<Retailer, string | null>>;
}
interface CatalogFamily {
  slug: string;
  brand: string;
  family: string;
  year?: number;
  officialUrl?: string | null;
  skus: CatalogSku[];
}
export interface OfferRecord {
  itemId?: string;
  url?: string;
  title?: string;
  priceCents?: number;
  listPriceCents?: number;
  inStock?: boolean;
  checkedAt?: string;
  lastSuccessAt?: string;
  error?: string;
}
export interface OffersFile {
  updatedAt: string | null;
  offers: Record<string, Partial<Record<Retailer, OfferRecord>>>;
}
export type HistoryFile = Record<string, Array<[string, number]>>;

const CATALOG = 'data/catalog/tvs.json';
const MONITORS = 'data/catalog/monitors.json';
const ACCESSORIES = 'data/catalog/accessories.json';

interface CatalogAccessory {
  slug: string;
  brand: string;
  model: string | null;
  name: string;
  msrp: number | null;
  ids?: Partial<Record<Retailer, string | null>>;
}

interface CatalogMonitor {
  slug: string;
  brand: string;
  model: string;
  officialUrl?: string | null;
  size: number;
  msrp: number | null;
  ids?: Partial<Record<Retailer, string | null>>;
}
const OFFERS = 'data/prices/offers.json';
const HISTORY = 'data/prices/history.json';
export const DATA_FILES = [OFFERS, HISTORY];

const readJson = <T>(file: string, fallback: T): T => {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return fallback;
    throw e;
  }
};

export function loadTargets(repoDir: string): Target[] {
  const catalog = readJson<{ families: CatalogFamily[] }>(path.join(repoDir, CATALOG), { families: [] });
  const offers = readJson<OffersFile>(path.join(repoDir, OFFERS), { updatedAt: null, offers: {} });
  const targets: Target[] = [];
  for (const f of catalog.families) {
    for (const s of f.skus) {
      const slug = `${f.slug}-${s.size}`;
      const known = offers.offers[slug] ?? {};
      const retailers = RETAILERS;
      targets.push({
        kind: 'tv',
        slug,
        modelNumber: s.model ?? '',
        sizeInches: s.size,
        brand: f.brand,
        family: f.family,
        year: f.year,
        officialUrl: f.officialUrl ?? null,
        msrpCents: s.msrp != null ? Math.round(s.msrp * 100) : null,
        offers: retailers.map((r) => ({
          retailer: r,
          retailerItemId: known[r]?.itemId ?? s.ids?.[r] ?? null,
          url: known[r]?.url ?? null,
        })),
      });
    }
  }
  const monitors = readJson<{ monitors: CatalogMonitor[] }>(path.join(repoDir, MONITORS), { monitors: [] });
  for (const m of monitors.monitors) {
    const known = offers.offers[m.slug] ?? {};
    const retailers = RETAILERS;
    targets.push({
      kind: 'monitor',
      slug: m.slug,
      modelNumber: m.model,
      sizeInches: Math.round(m.size),
      brand: m.brand,
      // monitor titles carry the model number; use it as the family token too
      family: m.model,
      officialUrl: m.officialUrl ?? null,
      msrpCents: m.msrp != null ? Math.round(m.msrp * 100) : null,
      offers: retailers.map((r) => ({
        retailer: r,
        retailerItemId: known[r]?.itemId ?? m.ids?.[r] ?? null,
        url: known[r]?.url ?? null,
      })),
    });
  }
  const accessories = readJson<{ items: CatalogAccessory[] }>(path.join(repoDir, ACCESSORIES), { items: [] });
  for (const a of accessories.items) {
    const known = offers.offers[a.slug] ?? {};
    const retailers = RETAILERS;
    targets.push({
      kind: 'accessory',
      slug: a.slug,
      modelNumber: a.model ?? '',
      sizeInches: 0,
      brand: a.brand,
      family: a.model ?? a.name,
      msrpCents: a.msrp != null ? Math.round(a.msrp * 100) : null,
      offers: retailers.map((r) => ({
        retailer: r,
        retailerItemId: known[r]?.itemId ?? a.ids?.[r] ?? null,
        url: known[r]?.url ?? null,
      })),
    });
  }
  return targets;
}

/** America/New_York calendar day. */
export function nyDay(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

export function mergeResults(
  offers: OffersFile,
  history: HistoryFile,
  results: PriceResult[],
  now: Date
): { offers: OffersFile; history: HistoryFile } {
  const nowIso = now.toISOString();
  const today = nyDay(now);
  const nextOffers: OffersFile = { updatedAt: nowIso, offers: structuredClone(offers.offers) };
  const nextHistory: HistoryFile = structuredClone(history);
  const touched = new Set<string>();

  for (const r of results) {
    const bySlug = (nextOffers.offers[r.slug] ??= {});
    const prev = bySlug[r.retailer] ?? {};
    if (r.ok && r.priceCents != null) {
      bySlug[r.retailer] = {
        itemId: r.retailerItemId ?? prev.itemId,
        url: r.url ?? prev.url,
        title: r.title ?? prev.title,
        priceCents: r.priceCents,
        ...(r.listPriceCents ? { listPriceCents: r.listPriceCents } : {}),
        inStock: r.inStock ?? true,
        checkedAt: nowIso,
        lastSuccessAt: nowIso,
      };
      touched.add(r.slug);
    } else {
      bySlug[r.retailer] = {
        ...prev,
        ...(r.inStock === false ? { inStock: false } : {}),
        checkedAt: nowIso,
        error: (r.error ?? 'unknown error').slice(0, 200),
      };
    }
  }

  // today's price as the site shows it: Amazon's, else Best Buy's, else the lowest of the other stores;
  // in stock, from offers that succeeded today
  for (const slug of touched) {
    const bySlug = nextOffers.offers[slug] ?? {};
    const todays = (r: Retailer) => {
      const o = bySlug[r];
      return o?.lastSuccessAt && nyDay(new Date(o.lastSuccessAt)) === today && o.inStock !== false && o.priceCents ? o.priceCents : null;
    };
    const lead = PRIMARY_RETAILERS.map(todays).find((p) => p != null);
    const others = RETAILERS.filter((r) => !PRIMARY_RETAILERS.includes(r))
      .map(todays)
      .filter((p): p is number => p != null);
    if (lead == null && others.length === 0) continue;
    const low = lead ?? Math.min(...others);
    const series = (nextHistory[slug] ??= []);
    const last = series[series.length - 1];
    if (last && last[0] === today) last[1] = low;
    else series.push([today, low]);
  }

  return { offers: nextOffers, history: nextHistory };
}

/** One SKU per line so daily git diffs stay readable. */
export function stringifyHistory(h: HistoryFile): string {
  const keys = Object.keys(h).sort();
  if (keys.length === 0) return '{}\n';
  return '{\n' + keys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(h[k])}`).join(',\n') + '\n}\n';
}

export function stringifyOffers(o: OffersFile): string {
  const keys = Object.keys(o.offers).sort();
  const lines = keys.map((k) => `    ${JSON.stringify(k)}: ${JSON.stringify(o.offers[k])}`);
  return `{\n  "updatedAt": ${JSON.stringify(o.updatedAt)},\n  "offers": {\n${lines.join(',\n')}\n  }\n}\n`;
}

export function applyToRepo(repoDir: string, results: PriceResult[], now = new Date()): void {
  const offersPath = path.join(repoDir, OFFERS);
  const historyPath = path.join(repoDir, HISTORY);
  const offers = readJson<OffersFile>(offersPath, { updatedAt: null, offers: {} });
  const history = readJson<HistoryFile>(historyPath, {});
  const next = mergeResults(offers, history, results, now);
  writeFileSync(offersPath, stringifyOffers(next.offers));
  writeFileSync(historyPath, stringifyHistory(next.history));
}
