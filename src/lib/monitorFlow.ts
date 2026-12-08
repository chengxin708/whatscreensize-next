/**
 * The monitor buying flow's shared answers: ① distance + screen + use → ② model → ③ things to know + price.
 * Same idea as the TV flow: localStorage for memory, URL for sharing.
 */
import { isMonitorUse, type MonitorUse } from '@/lib/reco/monitorScoring';
import { SCREEN_CLASSES, type ScreenClass } from '@/lib/reco/monitorPicks';
import type { UnitType } from '@/types/calculator';
import { unitForPage } from '@/lib/unitPref';

export interface MonitorFlow {
  /** eye-to-screen distance in cm; null until set */
  cm: number | null;
  u: UnitType;
  use: MonitorUse;
  screen: ScreenClass;
  budget: number | null;
  brand: string | null;
}

export const DEFAULT_MONITOR_FLOW: MonitorFlow = { cm: null, u: 'imperial', use: 'everyday', screen: 'any', budget: null, brand: null };
export const DEFAULT_MONITOR_CM = 70;

const KEY = 'wss-monitor-flow';
const EVENT = 'wss-monitor-flow';

function fromParams(q: URLSearchParams): Partial<MonitorFlow> {
  const out: Partial<MonitorFlow> = {};
  const cm = Number(q.get('cm'));
  if (cm >= 40 && cm <= 150) out.cm = cm;
  const u = q.get('u');
  if (u === 'metric' || u === 'imperial') out.u = u;
  const use = q.get('use');
  if (isMonitorUse(use)) out.use = use;
  const sc = q.get('screen');
  if (sc && (SCREEN_CLASSES as readonly string[]).includes(sc)) out.screen = sc as ScreenClass;
  const b = Number(q.get('budget'));
  if (b > 0) out.budget = b;
  const brand = q.get('brand');
  if (brand && /^[A-Za-z][A-Za-z ]{0,30}$/.test(brand)) out.brand = brand;
  return out;
}

export function readMonitorFlow(withUrl = false): MonitorFlow {
  if (typeof window === 'undefined') return DEFAULT_MONITOR_FLOW;
  let saved: Partial<MonitorFlow> = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    saved = {};
  }
  const fromUrl = withUrl ? fromParams(new URLSearchParams(window.location.search)) : {};
  // units follow the page's language, not the saved flow (see unitPref.ts)
  return { ...DEFAULT_MONITOR_FLOW, ...saved, ...fromUrl, u: unitForPage(fromUrl.u) };
}

export function saveMonitorFlow(f: MonitorFlow): void {
  localStorage.setItem(KEY, JSON.stringify(f));
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function onMonitorFlowChange(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function monitorFlowQuery(f: MonitorFlow): string {
  const q = new URLSearchParams();
  if (f.cm != null) q.set('cm', String(Math.round(f.cm)));
  if (f.u !== 'imperial') q.set('u', f.u);
  if (f.use !== 'everyday') q.set('use', f.use);
  if (f.screen !== 'any') q.set('screen', f.screen);
  if (f.budget) q.set('budget', String(f.budget));
  if (f.brand) q.set('brand', f.brand);
  const s = q.toString();
  return s ? `?${s}` : '';
}
