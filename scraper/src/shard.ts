/**
 * Splitting one run across machines, so each store sees half the requests from each address.
 * A SKU belongs to machine `index` when (hash + turn) % count === index. The turn goes up by one
 * at every scheduled time, so the halves swap: a SKU one machine missed (off, or cut off by a
 * store) is the other machine's on the next run.
 */
export interface Shard {
  /** this machine, 0-based */
  index: number;
  /** how many machines share the work */
  count: number;
}

/** "0/2" → machine 0 of 2. Empty, or "0/1", means no splitting. */
export function parseShard(text: string | undefined): Shard | null {
  if (!text?.trim()) return null;
  const m = /^(\d+)\s*\/\s*(\d+)$/.exec(text.trim());
  if (!m) throw new Error(`SHARD must look like "0/2", got "${text}"`);
  const index = Number(m[1]);
  const count = Number(m[2]);
  if (count < 1 || index >= count) throw new Error(`SHARD "${text}": the first number must be below the second`);
  return count === 1 ? null : { index, count };
}

/** FNV-1a: small, stable across machines and Node versions. */
export function slugHash(slug: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

export function inShard(slug: string, shard: Shard | null, turn: number): boolean {
  if (!shard) return true;
  return (slugHash(slug) + turn) % shard.count === shard.index;
}
