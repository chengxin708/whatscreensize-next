/**
 * Writes src/content/guides/dates.json: when each guide was first published and last changed,
 * from git history. The build reads this file, not file times, because a fresh checkout gives
 * every file today's time. Run it after editing a guide:  node scripts/guide-dates.mjs
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const DIR = path.resolve('src/content/guides');
const dates = {};
const log = (file) =>
  execFileSync('git', ['log', '--format=%cs', '--', file], { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
for (const [lang, dir] of [['en', DIR], ['zh', path.join(DIR, 'zh')]]) {
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const d = log(path.join(dir, f));
    if (!d.length) continue;
    const slug = f.replace(/\.md$/, '');
    dates[slug] ??= {};
    dates[slug][lang] = { published: d[d.length - 1], modified: d[0] };
  }
}
writeFileSync(path.join(DIR, 'dates.json'), JSON.stringify(dates, null, 2) + '\n');
console.log(`guide-dates: ${Object.keys(dates).length} guides`);
