import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * /status.json — the price checkers' status file (data/prices/status.json) as this deployment was
 * built with it, plus the build time. A monitor compares it with the copy in the repository: a newer
 * run there than here means the site stopped rebuilding.
 */
export const dynamic = 'force-static';

export function GET() {
  let status: object = { machines: {} };
  try {
    status = JSON.parse(readFileSync(path.join(process.cwd(), 'data/prices/status.json'), 'utf8'));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
  }
  return Response.json({ builtAt: new Date().toISOString(), ...status });
}
