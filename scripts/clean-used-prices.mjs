/**
 * Take refurbished and used units back out of the price files.
 *
 * The daily history keeps only a price, so which store it came from is read from git: every version of
 * offers.json the price checkers committed. Each day is worked out twice, with and without the used listings
 * (by title, or by a Best Buy open-box address); a day changes only when the stored price is exactly what the used listing gave.
 * With no new unit seen that day the day is removed: nothing is estimated.
 *
 *   node scripts/clean-used-prices.mjs           # show what would change
 *   node scripts/clean-used-prices.mjs --write   # change the files
 *
 * Needs Node 22.18+ and the full git history. Safe to repeat.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { isUsedTitle } from '../scraper/src/match.ts';

const OFFERS = 'data/prices/offers.json';
const HISTORY = 'data/prices/history.json';
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
const nyDay = (iso) => fmt.format(new Date(iso));
const isUsed = (o) => isUsedTitle(o.title ?? '') || /\/openbox\b/i.test(o.url ?? '');
const usd = (cents) => (cents == null ? 'removed' : `$${(cents / 100).toFixed(2)}`);

const git = (args, input) => {
  const r = spawnSync('git', args, { input, maxBuffer: 2 ** 30 });
  if (r.status !== 0) throw new Error(`git ${args[0]}: ${r.stderr}`);
  return r.stdout;
};

/** slug → day → store → that day's prices, oldest first */
const seen = new Map();
const commits = git(['log', '--reverse', '--format=%H', '--', OFFERS]).toString().trim().split('\n');
const blobs = git(['cat-file', '--batch'], commits.map((c) => `${c}:${OFFERS}\n`).join(''));
for (let at = 0; at < blobs.length; ) {
  const eol = blobs.indexOf(10, at);
  const size = Number(blobs.subarray(at, eol).toString().split(' ')[2]);
  const file = JSON.parse(blobs.subarray(eol + 1, eol + 1 + size).toString());
  at = eol + 1 + size + 1;
  if (!file.updatedAt) continue;
  const today = nyDay(file.updatedAt);
  for (const [slug, stores] of Object.entries(file.offers)) {
    for (const [store, o] of Object.entries(stores)) {
      if (!o.priceCents || !o.lastSuccessAt || nyDay(o.lastSuccessAt) !== today) continue;
      if (!seen.has(slug)) seen.set(slug, new Map());
      const days = seen.get(slug);
      if (!days.has(today)) days.set(today, {});
      (days.get(today)[store] ??= new Map()).set(o.lastSuccessAt, { ...o, store });
    }
  }
}

/** The store's last price of the day, then the lowest in-stock one: the same rule as mergeResults in the scraper. */
function lowest(stores, keep) {
  let low = null;
  for (const prices of Object.values(stores)) {
    const last = [...prices.values()].filter(keep).at(-1);
    if (last && last.inStock !== false && (!low || last.priceCents < low.priceCents)) low = last;
  }
  return low;
}

const historyText = readFileSync(HISTORY, 'utf8').split('\n');
let changed = 0;
const unsure = [];
for (const [slug, days] of [...seen].sort()) {
  const i = historyText.findIndex((l) => l.startsWith(`  ${JSON.stringify(slug)}:`));
  if (i < 0) continue;
  const comma = historyText[i].endsWith(',') ? ',' : '';
  let series = JSON.parse(`{${historyText[i].replace(/,$/, '')}}`)[slug];
  for (const [day, stores] of days) {
    if (!Object.values(stores).some((p) => [...p.values()].some(isUsed))) continue;
    const was = lowest(stores, () => true);
    const now = lowest(stores, (o) => !isUsed(o));
    const point = series.find((p) => p[0] === day);
    if (!point || point[1] === now?.priceCents) continue;
    if (point[1] !== was?.priceCents || !isUsed(was)) {
      unsure.push(`${slug} ${day}: stored ${usd(point[1])}, worked out ${usd(was?.priceCents)} at ${was?.store}`);
      continue;
    }
    console.log(`history ${slug} ${day}: ${usd(point[1])} (${was.store}) → ${usd(now?.priceCents)}${now ? ` (${now.store})` : ''}`);
    if (now) point[1] = now.priceCents;
    else series = series.filter((p) => p !== point);
    changed++;
  }
  historyText[i] = `  ${JSON.stringify(slug)}: ${JSON.stringify(series)}${comma}`;
}

// a used listing in today's offers: forget the listing, so neither its price nor its link is shown
const offersText = readFileSync(OFFERS, 'utf8').split('\n');
for (const [i, line] of offersText.entries()) {
  if (!line.startsWith('    "')) continue;
  const [[slug, stores]] = Object.entries(JSON.parse(`{${line.replace(/,$/, '')}}`));
  let hit = false;
  for (const [store, o] of Object.entries(stores)) {
    if (!isUsed(o)) continue;
    console.log(`offer   ${slug} ${store}: ${usd(o.priceCents)} removed — ${(o.title ?? o.url).slice(0, 70)}`);
    stores[store] = { checkedAt: o.checkedAt, error: 'only a refurbished or used unit' };
    hit = true;
    changed++;
  }
  if (hit) offersText[i] = `    ${JSON.stringify(slug)}: ${JSON.stringify(stores)}${line.endsWith(',') ? ',' : ''}`;
}

for (const u of unsure) console.log(`not changed, does not add up: ${u}`);
if (process.argv.includes('--write')) {
  writeFileSync(HISTORY, historyText.join('\n'));
  writeFileSync(OFFERS, offersText.join('\n'));
}
console.log(`${changed} ${process.argv.includes('--write') ? 'changed' : 'to change (nothing written; add --write)'}, ${unsure.length} left alone`);
