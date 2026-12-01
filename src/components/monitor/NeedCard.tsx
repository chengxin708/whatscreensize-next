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

/** "Sharp from here: 4K; close enough: QHD" for one screen choice at this distance. */
export function classHint(t: Copy, lang: Lang, cm: number, sc: ScreenClass): string {
  if (sc === 'any') return t.mwiz.anyHint;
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
  const join = (s: Set<string>) => [...s].join(lang === 'zh' ? '、' : ', ');
  const sep = lang === 'zh' ? '；' : '; ';
  if (sharp.size)
    return close.size ? `${t.mwiz.sharpWith(join(sharp))}${sep}${t.mwiz.closeWith(join(close))}` : t.mwiz.sharpWith(join(sharp));
  if (close.size) return t.mwiz.closeWith(join(close));
  return t.mwiz.allSoft;
}

/** The phone wizard's preview: the pixel density you need from here, and what that means for the chosen size. */
export function NeedCard({ t, lang, cm, unit, screen }: { t: Copy; lang: Lang; cm: number; unit: UnitType; screen: ScreenClass }) {
  const ideal = calculateMonitorSpecs(cm).idealPPI;
  return (
    <div className="bg-white px-4 py-3" aria-live="polite">
      <p className="text-[13px] text-ink-2">{t.mwiz.need(deskDistance(cm, unit, lang))}</p>
      <p className="cond num text-[40px] font-[820] leading-none">{ideal} PPI</p>
      {screen !== 'any' && (
        <p className="mt-1.5 text-[14px]">
          <span className="font-semibold">{t.mon.screen[screen]}</span>
          <span className="text-ink-2">
            {lang === 'zh' ? '：' : ': '}
            {classHint(t, lang, cm, screen)}
          </span>
        </p>
      )}
    </div>
  );
}
