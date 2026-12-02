import { calculateMonitorSpecs } from '@/lib/calculators';
import type { Copy, Lang } from '@/lib/i18n/copy';
import type { ScreenClass } from '@/lib/reco/monitorPicks';
import type { CategoryKey, ProcessedMonitor, UnitType } from '@/types/calculator';

/** Which common size/resolution combos belong to each screen choice. */
export function inClass(m: ProcessedMonitor, cat: CategoryKey, sc: ScreenClass): boolean {
  if (sc === 'any') return true;
  if (sc === 'wide') return cat !== 'standard';
  if (cat !== 'standard') return false;
  return sc === '24' ? m.size < 25.5 : sc === '27' ? m.size >= 25.5 && m.size < 30 : m.size >= 30 && m.size < 34;
}

const CATS: CategoryKey[] = ['standard', 'ultrawide', 'superwide'];

export function deskDistance(cm: number, unit: UnitType, lang: Lang): string {
  if (unit === 'imperial') return `${Math.round(cm / 2.54)}${lang === 'zh' ? ' 英寸' : ' in'}`;
  return `${cm}${lang === 'zh' ? ' 厘米' : ' cm'}`;
}

/** Which resolutions look sharp, and which are close enough, for one screen choice at this distance. */
export function classRes(cm: number, sc: ScreenClass): { sharp: string[]; close: string[] } {
  const combos = calculateMonitorSpecs(cm);
  const sharp = new Set<string>();
  const close = new Set<string>();
  for (const cat of CATS) {
    for (const m of combos.categories[cat].monitors) {
      if (!inClass(m, cat, sc)) continue;
      if (m.isBest) sharp.add(m.res);
      else if (m.isAcceptable) close.add(m.res);
    }
  }
  for (const r of sharp) close.delete(r);
  return { sharp: [...sharp], close: [...close] };
}

/** "Sharp from here: 4K; close enough: QHD" for one screen choice at this distance. */
export function classHint(t: Copy, lang: Lang, cm: number, sc: ScreenClass): string {
  if (sc === 'any') return t.mwiz.anyHint;
  const { sharp, close } = classRes(cm, sc);
  const join = (list: string[]) => list.join(lang === 'zh' ? '、' : ', ');
  const sep = lang === 'zh' ? '；' : '; ';
  if (sharp.length)
    return close.length ? `${t.mwiz.sharpWith(join(sharp))}${sep}${t.mwiz.closeWith(join(close))}` : t.mwiz.sharpWith(join(sharp));
  if (close.length) return t.mwiz.closeWith(join(close));
  return t.mwiz.allSoft;
}

const RES_NAMES: Record<string, string> = {
  '1920x1080': 'FHD',
  '2560x1440': 'QHD',
  '3840x2160': '4K',
  '5120x2880': '5K',
  '6016x3384': '6K',
  '7680x4320': '8K',
  '2560x1080': 'WFHD',
  '3440x1440': 'WQHD',
  '3840x1600': 'WQHD+',
  '5120x2160': '5K2K',
  '3840x1080': 'DFHD',
  '5120x1440': 'DQHD',
  '7680x2160': 'DUHD',
};

/** "4K" for 3840x2160, for the phone list where the full numbers don't fit; other resolutions as they are. */
export function resName(resolution: string): string {
  const key = resolution.replace(/\s+/g, '').toLowerCase();
  return RES_NAMES[key] ?? resolution.replace('x', '×');
}
