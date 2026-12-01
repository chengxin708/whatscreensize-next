import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

export interface GitConfig {
  dir: string;
  remote: string; // https://x-access-token:TOKEN@github.com/owner/repo.git
  branch: string;
}

async function git(cfg: GitConfig, ...args: string[]): Promise<string> {
  const { stdout } = await run('git', ['-C', cfg.dir, ...args], { maxBuffer: 20 * 1024 * 1024 });
  return stdout.trim();
}

/** Clone on first run; afterwards hard-reset to the remote branch. This clone belongs to the scraper. */
export async function syncRepo(cfg: GitConfig): Promise<void> {
  if (!existsSync(path.join(cfg.dir, '.git'))) {
    await run('git', ['clone', '--depth', '20', '--branch', cfg.branch, cfg.remote, cfg.dir]);
  } else {
    await git(cfg, 'remote', 'set-url', 'origin', cfg.remote);
    await git(cfg, 'fetch', '--depth', '20', 'origin', cfg.branch);
    await git(cfg, 'reset', '--hard', `origin/${cfg.branch}`);
  }
  await git(cfg, 'config', 'user.name', 'price-bot');
  await git(cfg, 'config', 'user.email', 'price-bot@users.noreply.github.com');
}

/** Commit the data files and push. Returns false when nothing changed. */
export async function commitAndPush(cfg: GitConfig, files: string[], message: string): Promise<boolean> {
  await git(cfg, 'add', ...files);
  try {
    await git(cfg, 'diff', '--cached', '--quiet');
    return false; // no changes
  } catch {
    // non-zero exit = there are staged changes
  }
  await git(cfg, 'commit', '-m', message);
  await git(cfg, 'push', 'origin', `HEAD:${cfg.branch}`);
  return true;
}

/** Strip credentials before logging a remote URL. */
export function redact(remote: string): string {
  return remote.replace(/\/\/[^@/]+@/, '//***@');
}
