/**
 * The TV buying flow's shared answers: ① size (distance, placement) → ② model
 * (use, budget, brand) → ③ things to know + price. Kept in localStorage so every
 * step remembers earlier ones, and mirrored in the URL so a link reproduces them.
 */
import { isUseCase, type UseCase } from '@/lib/reco/scoring';
import type { UnitType } from '@/types/calculator';

export interface TvFlow {
  /** eye-to-screen distance, meters; null until the visitor sets it */
  d: number | null;
  u: UnitType;
  /** media console width in inches; null = on the wall / not sure */
  stand: number | null;
  use: UseCase;
  budget: number | null;
  brand: string | null;
}

export const DEFAULT_FLOW: TvFlow = { d: null, u: 'imperial', stand: null, use: 'everyday', budget: null, brand: null };

const KEY = 'wss-tv-flow';
const EVENT = 'wss-tv-flow';

function fromParams(q: URLSearchParams): Partial<TvFlow> {
  const out: Partial<TvFlow> = {};
  const d = Number(q.get('d'));
  if (d >= 0.9 && d <= 6.1) out.d = d;
  const u = q.get('u');
  if (u === 'metric' || u === 'imperial') out.u = u;
  if (q.has('stand')) {
    const s = Number(q.get('stand'));
    out.stand = s >= 24 && s <= 120 ? s : null;
  }
  const use = q.get('use');
  if (isUseCase(use)) out.use = use;
  const b = Number(q.get('budget'));
  if (b > 0) out.budget = b;
  const brand = q.get('brand');
  if (brand && /^[A-Za-z][A-Za-z ]{0,30}$/.test(brand)) out.brand = brand;
  return out;
}

/** `withUrl`: on page load only, so a shared link's answers apply once and then the visitor's choices win. */
export function readFlow(withUrl = false): TvFlow {
  if (typeof window === 'undefined') return DEFAULT_FLOW;
  let saved: Partial<TvFlow> = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    saved = {};
  }
  // a shared link wins over what this browser remembered
  const fromUrl = withUrl ? fromParams(new URLSearchParams(window.location.search)) : {};
  return { ...DEFAULT_FLOW, ...saved, ...fromUrl };
}

export function saveFlow(f: TvFlow): void {
  localStorage.setItem(KEY, JSON.stringify(f));
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function onFlowChange(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

/** Query string that reproduces the flow, for links between steps. */
export function flowQuery(f: TvFlow, keys: Array<keyof TvFlow> = ['d', 'u', 'stand', 'use', 'budget', 'brand']): string {
  const q = new URLSearchParams();
  if (keys.includes('d') && f.d != null) q.set('d', f.d.toFixed(2));
  if (keys.includes('u') && f.u !== 'imperial') q.set('u', f.u);
  if (keys.includes('stand') && f.stand != null) q.set('stand', String(Math.round(f.stand)));
  if (keys.includes('use') && f.use !== 'everyday') q.set('use', f.use);
  if (keys.includes('budget') && f.budget) q.set('budget', String(f.budget));
  if (keys.includes('brand') && f.brand) q.set('brand', f.brand);
  const s = q.toString();
  return s ? `?${s}` : '';
}
