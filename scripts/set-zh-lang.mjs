/**
 * Runs after `next build`. Every page shares one root layout, which renders <html lang="en">;
 * HtmlLang fixes it in the browser, but crawlers and AI answer engines read the static HTML.
 * This stamps lang="zh-CN" on the exported Chinese pages so they are not read as English.
 */
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const OUT = path.resolve(process.argv[2] ?? 'out');
if (!existsSync(OUT)) {
  console.log(`set-zh-lang: ${OUT} not found, skipping`);
  process.exit(0);
}

function* htmlFiles(dir) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) yield* htmlFiles(p);
    else if (name.endsWith('.html')) yield p;
  }
}

const files = [path.join(OUT, 'zh.html'), ...(existsSync(path.join(OUT, 'zh')) ? htmlFiles(path.join(OUT, 'zh')) : [])].filter(existsSync);
let changed = 0;
for (const file of files) {
  const html = readFileSync(file, 'utf8');
  const next = html.replace(/<html lang="en"/, '<html lang="zh-CN"');
  if (next !== html) {
    writeFileSync(file, next);
    changed++;
  }
}
console.log(`set-zh-lang: lang="zh-CN" on ${changed} of ${files.length} Chinese pages`);
