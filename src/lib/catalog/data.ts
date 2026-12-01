import 'server-only';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { buildListings, type TVListing } from './listings';
import { buildMonitorListings, type MonitorCatalog, type MonitorListing } from './monitors';
import { buildAccessoryListings, type AccessoryCatalog, type AccessoryListing } from './accessories';
import type { Catalog, HistoryFile, OffersFile } from './types';

const DATA_DIR = path.join(process.cwd(), 'data');

function readJson<T>(rel: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(path.join(DATA_DIR, rel), 'utf8')) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return fallback;
    throw e;
  }
}

let cache: { listings: TVListing[]; monitors: MonitorListing[]; accessories: AccessoryListing[]; updatedAt: Date | null } | null = null;

/** Everything is read once per build (the site is static). */
function load() {
  // dev server: re-read so edits to /data show up without a restart
  if (cache && process.env.NODE_ENV === 'production') return cache;
  const catalog = readJson<Catalog>('catalog/tvs.json', { families: [] });
  const offers = readJson<OffersFile>('prices/offers.json', { updatedAt: null, offers: {} });
  const history = readJson<HistoryFile>('prices/history.json', {});
  const monitorCatalog = readJson<MonitorCatalog>('catalog/monitors.json', { monitors: [] });
  const accessoryCatalog = readJson<AccessoryCatalog>('catalog/accessories.json', { items: [] });
  cache = {
    accessories: buildAccessoryListings(accessoryCatalog, offers, history),
    listings: buildListings(catalog, offers, history),
    monitors: buildMonitorListings(monitorCatalog, offers, history),
    updatedAt: offers.updatedAt ? new Date(offers.updatedAt) : null,
  };
  return cache;
}

export function allListings(): TVListing[] {
  return load().listings;
}

export function pricesUpdatedAt(): Date | null {
  return load().updatedAt;
}

export function listingsForSize(size: number): TVListing[] {
  return allListings().filter((l) => l.sizeInches === size);
}

/**
 * This size and any within 3" of it (98" with 100", 75" with 77", 115" with 116"):
 * brands cut panels slightly differently, and a shopper picking "100 inch" wants to see both.
 */
export function listingsNearSize(size: number, within = 3): TVListing[] {
  return allListings().filter((l) => Math.abs(l.sizeInches - size) <= within);
}

export function listingsForFamily(familySlug: string): TVListing[] {
  return allListings()
    .filter((l) => l.familySlug === familySlug)
    .sort((a, b) => a.sizeInches - b.sizeInches);
}

export function findListing(size: number, familySlug: string): TVListing | null {
  return allListings().find((l) => l.sizeInches === size && l.familySlug === familySlug) ?? null;
}

/** Sizes with at least `min` TVs, ascending. */
export function availableSizes(min = 1): Array<{ size: number; count: number }> {
  const counts = new Map<number, number>();
  for (const l of allListings()) counts.set(l.sizeInches, (counts.get(l.sizeInches) ?? 0) + 1);
  return [...counts.entries()]
    .filter(([, c]) => c >= min)
    .sort(([a], [b]) => a - b)
    .map(([size, count]) => ({ size, count }));
}

/** TVs at a 90-day low or clearly below their usual price, biggest drop first. */
export function deals(limit = 12): TVListing[] {
  return allListings()
    .filter((l) => l.stats && (l.stats.verdict === 'lowest' || l.stats.verdict === 'good'))
    .sort((a, b) => a.stats!.vsAvg90 - b.stats!.vsAvg90)
    .slice(0, limit);
}

export function allMonitors(): MonitorListing[] {
  return load().monitors;
}

export function findMonitor(slug: string): MonitorListing | null {
  return allMonitors().find((l) => l.m.slug === slug) ?? null;
}

export function allAccessories(): AccessoryListing[] {
  return load().accessories;
}
