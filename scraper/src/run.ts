import { closeBrowser, politePause } from './net';
import { applyToRepo, DATA_FILES, loadTargets, nyDay } from './store';
import { commitAndPush, redact, syncRepo, type GitConfig } from './git';
import { inShard, type Shard } from './shard';
import { BlockedError, type PriceResult, type RetailerAdapter, type Target } from './types';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface RunOptions {
  repoDir: string;
  /** null = work on repoDir as-is and don't commit (local testing) */
  git: GitConfig | null;
  adapters: RetailerAdapter[];
  dryRun?: boolean;
  limit?: number;
  slugs?: string[];
  kinds?: Array<'tv' | 'monitor' | 'accessory'>;
  /** this machine's share of the SKUs; null = all of them */
  shard?: Shard | null;
  /** the run counter the share is taken from (see shard.ts) */
  turn?: () => number;
  /** shown in the commit message, so the history says which machine checked */
  machine?: string;
  log?: (msg: string) => void;
}

export interface RunSummary {
  targets: number;
  ok: number;
  failed: number;
  blocked: string[];
  pushed: boolean;
}

/**
 * One full pass: read targets from the repo, check every retailer (each retailer
 * runs its own sequential, politely paced loop in parallel with the others),
 * write the price files, commit and push.
 */
export async function runOnce(opts: RunOptions): Promise<RunSummary> {
  const log = opts.log ?? ((m: string) => console.log(`[${new Date().toISOString()}] ${m}`));
  if (opts.git) {
    log(`syncing ${redact(opts.git.remote)} (${opts.git.branch})`);
    await syncRepo(opts.git);
  }

  let targets: Target[] = loadTargets(opts.repoDir);
  if (opts.slugs?.length) targets = targets.filter((t) => opts.slugs!.includes(t.slug));
  if (opts.kinds?.length) targets = targets.filter((t) => opts.kinds!.includes(t.kind ?? 'tv'));
  if (opts.shard) {
    const turn = opts.turn?.() ?? 0;
    const all = targets.length;
    targets = targets.filter((t) => inShard(t.slug, opts.shard!, turn));
    log(`share ${opts.shard.index + 1} of ${opts.shard.count}, turn ${turn}: ${targets.length} of ${all} SKUs`);
  }
  // a different order every day, so if a store cuts us off mid-run it isn't always the same SKUs that miss out
  targets = shuffle(targets);
  if (opts.limit) targets = targets.slice(0, opts.limit);
  log(`${targets.length} SKUs × ${opts.adapters.map((a) => a.name).join(', ')}`);

  const results: PriceResult[] = [];
  const summary: RunSummary = { targets: targets.length, ok: 0, failed: 0, blocked: [], pushed: false };
  const record = (r: PriceResult) => {
    results.push(r);
    if (r.ok) summary.ok++;
    else summary.failed++;
    const price = r.ok ? `$${(r.priceCents! / 100).toFixed(2)}` : `✗ ${r.error}`;
    log(`  ${r.retailer.padEnd(7)} ${r.slug.padEnd(30)} ${price}`);
  };

  await Promise.all(
    opts.adapters.map(async (adapter) => {
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        if (!t.modelNumber && !t.offers.some((o) => o.retailer === adapter.name && o.retailerItemId)) continue;
        try {
          record(await adapter.check(t));
        } catch (e) {
          if (e instanceof BlockedError) {
            record({ slug: t.slug, retailer: adapter.name, ok: false, error: e.message });
            summary.blocked.push(adapter.name);
            log(`  ${adapter.name} served a bot check — skipping it for the rest of this run`);
            return;
          }
          record({ slug: t.slug, retailer: adapter.name, ok: false, error: String((e as Error).message ?? e).slice(0, 300) });
        }
        if (i < targets.length - 1) await politePause(...(adapter.pause ?? [6, 15]));
      }
    })
  );
  await closeBrowser();

  if (opts.dryRun) {
    log(`dry run: ${summary.ok} ok, ${summary.failed} failed — files not written`);
    return summary;
  }

  const message = `chore(prices): ${nyDay(new Date())} — ${summary.ok} prices${summary.blocked.length ? `, blocked: ${summary.blocked.join(',')}` : ''}${opts.machine ? ` (${opts.machine})` : ''}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    applyToRepo(opts.repoDir, results);
    if (!opts.git) break;
    try {
      summary.pushed = await commitAndPush(opts.git, DATA_FILES, message);
      break;
    } catch (e) {
      log(`push failed (attempt ${attempt}): ${redact(String(e))}`);
      if (attempt === 3) throw e;
      await syncRepo(opts.git); // someone else pushed; start from their version and re-apply
    }
  }

  log(`done: ${summary.ok} ok, ${summary.failed} failed${summary.blocked.length ? `, blocked: ${summary.blocked.join(',')}` : ''}${summary.pushed ? ', pushed' : ''}`);
  return summary;
}
