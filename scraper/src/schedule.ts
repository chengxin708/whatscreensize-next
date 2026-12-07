/** Daily scheduling in a fixed time zone, without a cron dependency. */

function zoneParts(d: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), min: get('minute'), s: get('second') };
}

/** Offset (ms) of the zone from UTC at a given instant. */
function zoneOffset(d: Date, timeZone: string): number {
  const p = zoneParts(d, timeZone);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return asUtc - Math.floor(d.getTime() / 1000) * 1000;
}

/** Wall-clock time in `timeZone` → UTC instant. */
export function zonedToUtc(y: number, m: number, d: number, h: number, min: number, timeZone: string): Date {
  const guess = Date.UTC(y, m - 1, d, h, min);
  const first = guess - zoneOffset(new Date(guess), timeZone);
  // second pass handles DST transitions
  return new Date(guess - zoneOffset(new Date(first), timeZone));
}

/**
 * Next run strictly after `now` at `hhmm` (e.g. "06:15") in `timeZone`,
 * plus `jitterMinutes` of random delay so requests don't land at the same second every day.
 */
export function nextRun(now: Date, hhmm: string, timeZone: string, jitterMinutes = 0, rand = Math.random): Date {
  const [h, min] = hhmm.split(':').map(Number);
  const p = zoneParts(now, timeZone);
  let at = zonedToUtc(p.y, p.m, p.d, h, min, timeZone);
  if (at.getTime() <= now.getTime()) {
    const tomorrow = new Date(Date.UTC(p.y, p.m - 1, p.d) + 86_400_000);
    at = zonedToUtc(tomorrow.getUTCFullYear(), tomorrow.getUTCMonth() + 1, tomorrow.getUTCDate(), h, min, timeZone);
  }
  return new Date(at.getTime() + Math.floor(rand() * jitterMinutes * 60_000));
}

/** Earliest upcoming run among several daily times, e.g. "06:15,12:15,18:15". */
export function nextRunOf(now: Date, times: string, timeZone: string, jitterMinutes = 0, rand = Math.random): Date {
  const list = times
    .split(',')
    .map((t) => t.trim())
    .filter((t) => /^\d{1,2}:\d{2}$/.test(t));
  if (list.length === 0) throw new Error(`RUN_AT has no valid HH:MM times: "${times}"`);
  const candidates = list.map((t) => nextRun(now, t, timeZone, 0));
  const soonest = candidates.reduce((a, b) => (b < a ? b : a));
  return new Date(soonest.getTime() + Math.floor(rand() * jitterMinutes * 60_000));
}

/**
 * A counter that goes up by one at every scheduled time, the same on every machine with the same
 * RUN_AT and time zone. A run delayed by jitter, or started by hand, belongs to the latest time before it.
 */
export function turnOf(now: Date, times: string, timeZone: string): number {
  const p = zoneParts(now, timeZone);
  const day = Math.floor(Date.UTC(p.y, p.m - 1, p.d) / 86_400_000);
  const minutes = p.h * 60 + p.min;
  const list = times
    .split(',')
    .map((t) => t.trim())
    .filter((t) => /^\d{1,2}:\d{2}$/.test(t));
  const passed = list.filter((t) => {
    const [h, min] = t.split(':').map(Number);
    return h * 60 + min <= minutes;
  }).length;
  // before today's first time this equals yesterday's last, so the count never jumps or repeats
  return day * list.length + passed;
}

/** How long a run may take after its latest possible start before a monitor should call it missing. */
const RUN_ALLOWANCE_MS = 4 * 3_600_000;

/**
 * The deadline a monitor holds this machine to: the next scheduled time after `now`, plus the
 * longest jitter, plus the time a run is allowed to take.
 */
export function nextRunBy(now: Date, times: string, timeZone: string, jitterMinutes = 0): Date {
  return new Date(nextRunOf(now, times, timeZone, 0).getTime() + jitterMinutes * 60_000 + RUN_ALLOWANCE_MS);
}
