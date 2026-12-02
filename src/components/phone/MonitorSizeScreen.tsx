'use client';

import Link from 'next/link';
import { RulerPicker } from '@/components/measure/RulerPicker';
import { DeskPreview } from './DeskPreview';
import { MonitorBar } from './FlowBars';
import { classRes, deskDistance } from '@/components/monitor/NeedCard';
import type { Copy, Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { monitorFlowQuery, type MonitorFlow } from '@/lib/monitorFlow';
import { idealPpi } from '@/lib/reco/monitorScoring';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Phones, monitor screen one: the desk is the control. Pick the screen size above the
 * monitor; what looks sharp from here is written on its screen. Below it, how far you sit.
 */
export function MonitorSizeScreen({
  lang,
  t,
  flow,
  update,
  cm,
}: {
  lang: Lang;
  t: Copy;
  flow: MonitorFlow;
  update: (patch: Partial<MonitorFlow>) => void;
  cm: number;
}) {
  const metric = flow.u === 'metric';
  const inches = clamp(Math.round(cm / 2.54), 16, 60);
  const cmGrid = clamp(Math.round(cm / 5) * 5, 40, 150);
  const distNum = metric ? String(cmGrid) : String(inches);
  const unitLabel = metric ? t.cam.unit.cm : t.cam.unit.in;
  const distText = deskDistance(cm, flow.u, lang);
  const need = idealPpi(cm);
  const sc = flow.screen;
  const res = sc === 'any' ? null : classRes(cm, sc);
  const join = (list: string[]) => list.join(lang === 'zh' ? '、' : ', ');
  const cap = (line: string) => line.charAt(0).toUpperCase() + line.slice(1);
  // what to buy at this size for it to look sharp from here, one point per line
  const detail = !res
    ? t.cam.needPpi
    : res.sharp.length || res.close.length
      ? [res.sharp.length ? t.mwiz.sharpWith(join(res.sharp)) : null, res.close.length ? cap(t.mwiz.closeWith(join(res.close))) : null]
          .filter(Boolean)
          .join('\n')
      : t.mwiz.allSoft;

  const seg = 'h-11 min-w-[46px] rounded-full px-2.5 text-[14px] font-semibold';
  const ruler = { height: 58, ends: { less: t.tape.less, more: t.tape.more }, ariaLabel: t.tape.label, valueText: distText };
  const q = monitorFlowQuery({ ...flow, cm });

  return (
    <div className="app-mode bleed cam lg:hidden">
      <p role="heading" aria-level={1} className="sr-only">
        {t.monitor.title}
      </p>
      <div className="cam-bar">
        <MonitorBar lang={lang} step={1} />
      </div>

      <div className="cam-view min-h-0 border-y border-line sm:border-y-0 sm:border-r">
        <DeskPreview
          t={t}
          screen={sc}
          onScreen={(s) => update({ screen: s })}
          headline={sc === 'any' ? `${need} PPI` : t.cam.screenShort[sc]}
          detail={detail}
          tone={!res || res.sharp.length ? 'good' : res.close.length ? 'warn' : 'bad'}
          distanceLabel={distText}
          distanceFrac={(cm - 40) / 110}
        />
      </div>

      <div className="cam-dial overflow-hidden px-4 pt-3">
        <div className="flex h-11 items-center justify-between gap-2">
          <p aria-live="polite" className="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap">
            <span className="cond num text-[40px] font-[840] leading-none">{distNum}</span>
            <span className="text-[16px] font-semibold">{unitLabel}</span>
            <span className="num ml-1 truncate text-[13px] text-ink-2">
              {t.cam.about(deskDistance(cm, metric ? 'imperial' : 'metric', lang))}
            </span>
          </p>
          <div
            role="group"
            aria-label={t.cam.units}
            className="flex shrink-0 rounded-full bg-white shadow-[inset_0_0_0_1px_var(--color-line)]"
          >
            <button
              type="button"
              aria-pressed={!metric}
              onClick={() => update({ u: 'imperial' })}
              className={`${seg} ${!metric ? 'bg-ink text-white' : 'text-ink-2'}`}
            >
              {t.cam.unit.in}
            </button>
            <button
              type="button"
              aria-pressed={metric}
              onClick={() => update({ u: 'metric' })}
              className={`${seg} ${metric ? 'bg-ink text-white' : 'text-ink-2'}`}
            >
              {t.cam.unit.cm}
            </button>
          </div>
        </div>
        <div className="mt-2">
          {metric ? (
            <RulerPicker
              key="cm"
              {...ruler}
              min={40}
              max={150}
              step={5}
              tickPx={14}
              value={cmGrid}
              onChange={(v) => update({ cm: v })}
              major={(v) => v % 20 === 0}
              mid={(v) => v % 10 === 0}
              label={(v) => String(v)}
            />
          ) : (
            <RulerPicker
              key="in"
              {...ruler}
              min={16}
              max={60}
              step={1}
              tickPx={16}
              value={inches}
              onChange={(v) => update({ cm: Math.round(v * 2.54) })}
              major={(v) => v % 6 === 0}
              mid={(v) => v % 3 === 0}
              label={(v) => String(v)}
            />
          )}
        </div>
      </div>

      <div className="cam-go px-4 pt-2 pb-3">
        <Link
          href={`${hrefFor(lang, '/monitor/best')}${q}`}
          className="flex h-[52px] w-full items-center justify-center rounded-full bg-ink text-[17px] font-semibold text-white no-underline"
        >
          {t.cam.seeMonitors}
        </Link>
      </div>
    </div>
  );
}
