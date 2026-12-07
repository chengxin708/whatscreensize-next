/**
 * Entry point.
 *   tsx src/main.ts                 → stay running, check prices at each RUN_AT time (America/New_York)
 *   tsx src/main.ts --once          → one pass now, then exit
 *   tsx src/main.ts --once --dry-run --limit=3 --only=amazon
 *   tsx src/main.ts --once --no-git      → update ../data in this checkout, no commit (local testing)
 *   tsx src/main.ts --once --kind=monitor,accessory   → only some product kinds
 *   tsx src/main.ts --once --shard=0/1   → every SKU, even on a machine that normally takes half
 */
import { runOnce } from './run';
import { nextRunBy, nextRunOf, turnOf } from './schedule';
import { parseShard } from './shard';
import { sleep } from './net';
import { amazon } from './retailers/amazon';
import { walmart } from './retailers/walmart';
import { bestbuy } from './retailers/bestbuy';
import { pcrichard } from './retailers/pcrichard';
import { official } from './retailers/official';
import type { RetailerAdapter } from './types';

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];

function env(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v == null || v === '') {
    console.error(`Missing env ${name}. See scraper/.env.example`);
    process.exit(1);
  }
  return v;
}

const noGit = flag('no-git') || flag('dry-run');
const repoDir = env('REPO_DIR', noGit ? '..' : '/data/repo');
const gitCfg = noGit
  ? null
  : {
      dir: repoDir,
      remote: env('GIT_REMOTE'),
      branch: env('GIT_BRANCH', 'main'),
      sshKey: process.env.GIT_SSH_KEY || undefined,
      sshBin: process.env.GIT_SSH_BIN || undefined,
    };
const runAt = env('RUN_AT', '06:15,12:15,18:15');
const timeZone = env('RUN_TZ', 'America/New_York');
const jitter = Number(env('RUN_JITTER_MINUTES', '40'));
// --shard=0/1 turns the split off for one run
const shard = parseShard(opt('shard') ?? process.env.SHARD);
const machine = process.env.MACHINE || undefined;

const all: Record<string, RetailerAdapter> = {
  bestbuy: bestbuy(process.env.BESTBUY_API_KEY || undefined),
  amazon,
  walmart,
  pcrichard,
  official,
};
const enabled = (opt('only') ?? process.env.RETAILERS ?? 'bestbuy,amazon,walmart,pcrichard,official')
  .split(',')
  .map((s) => s.trim())
  .filter((s) => all[s]);
const adapters = enabled.map((s) => all[s]);

const partial = ['only', 'limit', 'slug', 'kind'].some((name) => opt(name) != null);

const runOpts = {
  repoDir,
  git: gitCfg,
  adapters,
  dryRun: flag('dry-run'),
  limit: opt('limit') ? Number(opt('limit')) : undefined,
  slugs: opt('slug')?.split(','),
  kinds: opt('kind')?.split(',') as Array<'tv' | 'monitor' | 'accessory'> | undefined,
  shard,
  turn: () => turnOf(new Date(), runAt, timeZone),
  machine,
  // a partial run (one store, a few SKUs) must not replace the machine's entry in the status file
  nextRunBy: partial ? undefined : () => nextRunBy(new Date(), runAt, timeZone, jitter),
};

async function main() {
  if (flag('once')) {
    const s = await runOnce(runOpts);
    process.exit(s.ok === 0 && s.targets > 0 ? 2 : 0);
  }

  console.log(
    `price scraper started${machine ? ` on ${machine}` : ''} — every day at ${runAt} ${timeZone} (+0–${jitter} min), retailers: ${enabled.join(', ')}` +
      (shard ? `, share ${shard.index + 1} of ${shard.count}` : '')
  );
  for (;;) {
    const at = nextRunOf(new Date(), runAt, timeZone, jitter);
    console.log(`next run at ${at.toISOString()}`);
    // checked against the clock every half minute: one long timer would run late after the machine sleeps
    while (Date.now() < at.getTime()) await sleep(Math.min(30_000, at.getTime() - Date.now()));
    try {
      await runOnce(runOpts);
    } catch (e) {
      console.error('run failed:', e);
    }
  }
}

process.on('SIGTERM', () => process.exit(0));
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
