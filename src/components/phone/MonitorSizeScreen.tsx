'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { RulerPicker } from '@/components/measure/RulerPicker';
import { DeskPreview } from './DeskPreview';
import { MonitorBar } from './FlowBars';
import { classHint, classRes, deskDistance } from '@/components/monitor/NeedCard';
import type { Copy, Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { monitorFlowQuery, type MonitorFlow } from '@/lib/monitorFlow';
import { idealPpi } from '@/lib/reco/monitorScoring';
import { SCREEN_CLASSES } from '@/lib/reco/monitorPicks';

type Dial = 'distance' | 'screen';
const DIAL_KEY = 'wss-monitor-dial';
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Phones, monitor screen one: the desk stays in view with the answer on it; below it one
 * control at a time (distance, screen size), each tab showing its current value.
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
  const [dial, setDialState] = useState<Dial>('distance');
  useEffect(() => {
    if (sessionStorage.getItem(DIAL_KEY) === 'screen') setDialState('screen');
  }, []);
  const setDial = (d: Dial) => {
    setDialState(d);
    sessionStorage.setItem(DIAL_KEY, d);
  };

  const metric = flow.u === 'metric';
  const inches = clamp(Math.round(cm / 2.54), 16, 60);
  const cmGrid = clamp(Math.round(cm / 5) * 5, 40, 150);
  const distNum = metric ? String(cmGrid) : String(inches);
  const unitLabel = metric ? t.cam.unit.cm : t.cam.unit.in;
  const distText = deskDistance(cm, flow.u, lang);
  const need = idealPpi(cm);
  const sc = flow.screen;
  const join = (list: string[]) => list.join(lang === 'zh' ? '、' : ', ');

  const res = sc === 'any' ? null : classRes(cm, sc);
  const answerNote = !res
    ? t.cam.needPpi
    : res.sharp.length
      ? t.cam.sharpShort(join(res.sharp))
      : res.close.length
        ? t.cam.closeShort(join(res.close))
        : t.cam.softShort;
  const note = !res
    ? { tone: 'good' as const, text: t.cam.needPpiLong(need) }
    : {
        tone: res.sharp.length ? ('good' as const) : res.close.length ? ('warn' as const) : ('bad' as const),
        text: classHint(t, lang, cm, sc),
      };

  const tabs: Array<{ id: Dial; label: string; value: string }> = [
    { id: 'distance', label: t.cam.tabs.distance, value: distText },
    { id: 'screen', label: t.cam.tabs.screen, value: t.cam.screenShort[sc] },
  ];
  const seg = 'h-11 min-w-[46px] rounded-full px-2.5 text-[14px] font-semibold';
  const cta = 'flex h-[52px] w-full items-center justify-center rounded-full bg-ink text-[17px] font-semibold text-white no-underline';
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
          distanceCm={cm}
          screen={sc}
          screenLabel={sc === 'any' ? '' : t.cam.screenShort[sc]}
          answer={sc === 'any' ? `${need} PPI` : t.cam.screenShort[sc]}
          answerNote={answerNote}
          from={t.cam.from(distText)}
          note={note}
          mark={dial === 'distance' ? { label: distText, frac: (cm - 40) / 110 } : null}
        />
      </div>

      <div role="tablist" aria-label={t.cam.dials} className="cam-tabs flex border-b border-line bg-white sm:border-t">
        {tabs.map((tab) => {
          const on = dial === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`mdial-tab-${tab.id}`}
              aria-selected={on}
              aria-controls="mdial-panel"
              onClick={() => setDial(tab.id)}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center border-b-[3px] leading-tight ${on ? 'border-tape' : 'border-transparent'}`}
            >
              <span className="text-[12px] text-ink-2">{tab.label}</span>
              <span className={`num max-w-full truncate px-1 text-[15px] ${on ? 'font-bold' : 'font-medium'}`}>{tab.value}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id="mdial-panel" aria-labelledby={`mdial-tab-${dial}`} className="cam-dial overflow-hidden px-4 pt-3">
        {dial === 'distance' ? (
          <>
            <div className="flex h-11 items-center justify-between gap-2">
              <p aria-live="polite" className="flex items-baseline gap-1.5 whitespace-nowrap">
                <span className="cond num text-[40px] font-[840] leading-none">{distNum}</span>
                <span className="text-[16px] font-semibold">{unitLabel}</span>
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
                  height={58}
                  ends={{ less: t.tape.less, more: t.tape.more }}
                  min={40}
                  max={150}
                  step={5}
                  tickPx={14}
                  value={cmGrid}
                  onChange={(v) => update({ cm: v })}
                  major={(v) => v % 20 === 0}
                  mid={(v) => v % 10 === 0}
                  label={(v) => String(v)}
                  ariaLabel={t.tape.label}
                  valueText={distText}
                />
              ) : (
                <RulerPicker
                  key="in"
                  height={58}
                  ends={{ less: t.tape.less, more: t.tape.more }}
                  min={16}
                  max={60}
                  step={1}
                  tickPx={16}
                  value={inches}
                  onChange={(v) => update({ cm: Math.round(v * 2.54) })}
                  major={(v) => v % 6 === 0}
                  mid={(v) => v % 3 === 0}
                  label={(v) => String(v)}
                  ariaLabel={t.tape.label}
                  valueText={distText}
                />
              )}
            </div>
            <p className="mt-2 truncate text-[13px] text-ink-2">{t.cam.hintDesk(deskDistance(cm, metric ? 'imperial' : 'metric', lang))}</p>
          </>
        ) : (
          <>
            <div role="radiogroup" aria-label={t.mon.screenLabel} className="grid grid-cols-5 gap-1.5">
              {SCREEN_CLASSES.map((s) => {
                const on = sc === s;
                const r = s === 'any' ? null : classRes(cm, s);
                return (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={s === 'any' ? t.mon.screen.any : `${t.mon.screen[s]}. ${classHint(t, lang, cm, s)}`}
                    onClick={() => update({ screen: s })}
                    className={`flex h-14 min-w-0 flex-col items-center justify-center gap-1.5 rounded-[14px] bg-white ${
                      on ? 'shadow-[inset_0_0_0_2px_var(--color-ink)]' : 'shadow-[inset_0_0_0_1px_var(--color-line)]'
                    }`}
                  >
                    <span className="num max-w-full truncate px-0.5 text-[15px] font-bold leading-none">{t.cam.screenShort[s]}</span>
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${r?.sharp.length ? 'bg-deal' : r?.close.length ? 'bg-tape-deep' : r ? 'bg-high' : 'bg-transparent'}`}
                    />
                  </button>
                );
              })}
            </div>
            <p aria-live="polite" className="mt-2.5 line-clamp-2 text-[14px] leading-snug">
              {sc === 'any' ? t.mwiz.anyHint : classHint(t, lang, cm, sc)}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[13px] leading-tight text-ink-2">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-deal" />
              {t.mflow.sharpHere}
            </p>
          </>
        )}
      </div>

      <div className="cam-go px-4 pt-2 pb-3">
        {dial === 'screen' ? (
          <Link href={`${hrefFor(lang, '/monitor/best')}${q}`} className={cta}>
            {t.cam.seeMonitors}
          </Link>
        ) : (
          <button type="button" onClick={() => setDial('screen')} className={cta}>
            {t.cam.nextScreen}
          </button>
        )}
      </div>
    </div>
  );
}
