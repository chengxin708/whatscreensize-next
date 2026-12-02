import { execFile } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);
/** A network step that hangs must not hold up the next run. */
const GIT_TIMEOUT_MS = 5 * 60_000;
const run = (file: string, args: string[], options: { env?: NodeJS.ProcessEnv; maxBuffer?: number } = {}) =>
  exec(file, args, { timeout: GIT_TIMEOUT_MS, killSignal: 'SIGKILL', windowsHide: true, ...options });

export interface GitConfig {
  dir: string;
  /** https://x-access-token:TOKEN@github.com/owner/repo.git, or git@github.com:owner/repo.git with sshKey */
  remote: string;
  branch: string;
  /** private key of a deploy key that may write to this one repository */
  sshKey?: string;
  /** which ssh to use instead of the one git picks (on Windows keep git's own: the system ssh.exe hangs on clone) */
  sshBin?: string;
}

/** GitHub's published host key (https://api.github.com/meta), so a first connection can't be intercepted. */
const GITHUB_HOST_KEY = 'github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl\n';

const slash = (p: string) => p.replace(/\\/g, '/');
const sshEnvs = new Map<string, NodeJS.ProcessEnv>();

/** Environment that makes git use the deploy key and nothing else. */
export function sshEnv(cfg: Pick<GitConfig, 'sshKey' | 'sshBin'>): NodeJS.ProcessEnv {
  if (!cfg.sshKey) return process.env;
  const cached = sshEnvs.get(cfg.sshKey);
  if (cached) return cached;
  if (!existsSync(cfg.sshKey)) throw new Error(`GIT_SSH_KEY: no file at ${cfg.sshKey}`);
  const dir = path.join(os.tmpdir(), 'wss-scraper-ssh');
  mkdirSync(dir, { recursive: true });
  let key = cfg.sshKey;
  if (process.platform !== 'win32') {
    // a key mounted from a Windows folder shows up readable by everyone, which ssh refuses
    key = path.join(dir, 'key');
    copyFileSync(cfg.sshKey, key);
    chmodSync(key, 0o600);
  }
  const knownHosts = path.join(dir, 'known_hosts');
  writeFileSync(knownHosts, GITHUB_HOST_KEY);
  const command = [
    `"${slash(cfg.sshBin || 'ssh')}"`,
    `-i "${slash(key)}"`,
    '-o IdentitiesOnly=yes',
    '-o BatchMode=yes',
    '-o StrictHostKeyChecking=yes',
    `-o UserKnownHostsFile="${slash(knownHosts)}"`,
  ].join(' ');
  const env = { ...process.env, GIT_SSH_COMMAND: command };
  sshEnvs.set(cfg.sshKey, env);
  return env;
}

async function git(cfg: GitConfig, ...args: string[]): Promise<string> {
  const { stdout } = await run('git', ['-C', cfg.dir, ...args], { maxBuffer: 20 * 1024 * 1024, env: sshEnv(cfg) });
  return stdout.trim();
}

/** Clone on first run; afterwards hard-reset to the remote branch. This clone belongs to the scraper. */
export async function syncRepo(cfg: GitConfig): Promise<void> {
  if (!existsSync(path.join(cfg.dir, '.git'))) {
    await run('git', ['clone', '--depth', '20', '--branch', cfg.branch, cfg.remote, cfg.dir], { env: sshEnv(cfg) });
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
