'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { TapeMeasure } from '@/components/measure/TapeMeasure';
import { MonitorStepBar } from '@/components/flow/MonitorStepBar';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { calculateMonitorSpecs } from '@/lib/calculators';
import { DEFAULT_MONITOR_CM, monitorFlowQuery } from '@/lib/monitorFlow';
import { useMonitorFlow } from '@/lib/useMonitorFlow';
import { MONITOR_USES } from '@/lib/reco/monitorScoring';
import { SCREEN_CLASSES, type ScreenClass, type SharpGrade } from '@/lib/reco/monitorPicks';
import type { CategoryKey, ProcessedMonitor } from '@/types/calculator';
import { WizardFrame, WizardOption, goWizard, useWizardStep } from '@/components/flow/Wizard';
import { NeedCard, classHint, deskDistance, inClass } from './NeedCard';
import { RulerPicker } from '@/components/measure/RulerPicker';

const PPI_MIN = 60;
const PPI_MAX = 290;
const ppiPct = (ppi: number) => ((Math.min(PPI_MAX, Math.max(PPI_MIN, ppi)) - PPI_MIN) / (PPI_MAX - PPI_MIN)) * 100;
const gradeOf = (m: ProcessedMonitor): SharpGrade => (m.isBest ? 'sharp' : m.isAcceptable ? 'fine' : 'soft');
const GRADE_TONE: Record<SharpGrade, string> = {
  sharp: 'bg-deal-soft text-deal',
  fine: 'bg-[#f1f3f5] text-ink-2',
  soft: 'bg-high-soft text-high',
};

/** Monitor step ①: desk distance → the pixel density you need, then screen size and use. */
export function MonitorCalculator({ lang }: { lang: Lang }) {
  const t = copyFor(lang);
  const { flow, update } = useMonitorFlow();
  const cm = flow.cm ?? DEFAULT_MONITOR_CM;
  const combos = useMemo(() => calculateMonitorSpecs(cm), [cm]);
  const ideal = combos.idealPPI;
  const cats: Array<[CategoryKey, string]> = [
    ['standard', t.monitor.standard],
    ['ultrawide', t.monitor.ultrawide],
    ['superwide', t.monitor.superwide],
  ];
  const sharpClass = (sc: ScreenClass) =>
    cats.some(([key]) => combos.categories[key].monitors.some((m) => inClass(m, key, sc) && m.isAcceptable));
  const gradeLabel: Record<SharpGrade, string> = { sharp: t.monitor.sharp, fine: t.monitor.fine, soft: t.monitor.soft };

  const tape = (
    <TapeMeasure
      meters={cm / 100}
      onChange={(m) => update({ cm: Math.round(m * 100) })}
      unit={flow.u}
      onUnitChange={(u) => update({ u })}
      t={t}
      lang={lang}
      range={{ imperial: { min: 16, max: 60, step: 1 }, metric: { min: 40, max: 150, step: 5 } }}
      format={(m, u) => (u === 'imperial' ? `${Math.round(m * 39.3701)} in` : `${Math.round(m * 100)} cm`)}
    />
  );
  const q = monitorFlowQuery({ ...flow, cm });

  // phones: distance and screen here; use and budget follow on the picks page
  const screen = useWizardStep(['screen'] as const, null);
  const index = screen === 'screen' ? 2 : 1;
  const metric = flow.u === 'metric';
  const dist = deskDistance(cm, flow.u, lang);
  const common = {
    lang,
    flowTitle: t.app.monitorFlow,
    index,
    total: t.mwiz.labels.length,
    backLabel: t.wiz.back,
    onBack: index > 1 ? () => window.history.back() : undefined,
    preview: <NeedCard t={t} lang={lang} cm={cm} unit={flow.u} screen={flow.screen} />,
  };
  const wizard =
    screen === 'screen' ? (
      <WizardFrame
        {...common}
        title={t.mwiz.screenTitle}
        primary={{ label: t.mwiz.seePicks, href: `${hrefFor(lang, '/monitor/best')}${q}#use` }}
      >
        <div role="radiogroup" aria-label={t.mon.screenLabel} className="grid gap-2.5">
          {SCREEN_CLASSES.map((s) => (
            <WizardOption
              key={s}
              selected={flow.screen === s}
              onSelect={() => update({ screen: s })}
              title={t.mon.screen[s]}
              hint={classHint(t, lang, cm, s)}
            />
          ))}
        </div>
      </WizardFrame>
    ) : (
      <WizardFrame
        {...common}
        title={t.monitor.title}
        sub={t.mwiz.distanceSub}
        primary={{ label: t.wiz.next, onClick: () => goWizard('screen') }}
      >
        <div className="flex items-end justify-between gap-3">
          <p aria-live="polite" className="flex items-baseline gap-2.5">
            <span className="cond num text-[52px] font-[840] leading-none">{dist}</span>
            <span className="num text-[15px] text-ink-3">{deskDistance(cm, metric ? 'imperial' : 'metric', lang)}</span>
          </p>
          <div className="seg" role="group" aria-label="Units">
            <button type="button" aria-pressed={!metric} onClick={() => update({ u: 'imperial' })}>
              {t.tape.unitImperialShort}
            </button>
            <button type="button" aria-pressed={metric} onClick={() => update({ u: 'metric' })}>
              {t.tape.unitMetricShort}
            </button>
          </div>
        </div>
        <div className="mt-3">
          {metric ? (
            <RulerPicker
              min={40}
              max={150}
              step={5}
              tickPx={14}
              value={Math.round(cm / 5) * 5}
              onChange={(v) => update({ cm: v })}
              major={(v) => v % 20 === 0}
              mid={(v) => v % 10 === 0}
              label={(v) => String(v)}
              ariaLabel={t.tape.label}
              valueText={dist}
            />
          ) : (
            <RulerPicker
              min={16}
              max={60}
              step={1}
              tickPx={16}
              value={Math.round(cm / 2.54)}
              onChange={(v) => update({ cm: Math.round(v * 2.54) })}
              major={(v) => v % 6 === 0}
              mid={(v) => v % 3 === 0}
              label={(v) => String(v)}
              ariaLabel={t.tape.label}
              valueText={dist}
            />
          )}
        </div>
      </WizardFrame>
    );

  return (
    <div>
      {/* phones: one question per screen */}
      <div className="md:hidden">{wizard}</div>

      {/* desktop: everything on one screen, on the tinted tool band */}
      <div className="band max-md:hidden pb-14">
        <MonitorStepBar lang={lang} step={1} />
        <section className="pt-10">
          <h1 className="cond text-[72px] font-[820] leading-[0.98] max-w-[17ch]">{t.monitor.title}</h1>
          <p className="mt-4 max-w-[60ch] text-[18px] text-ink-2">{t.monitor.lede}</p>
          <div className="mt-8">{tape}</div>
          <p className="mt-8 cond text-[40px] md:text-[56px] font-[820] leading-[1.02] max-w-[22ch]" aria-live="polite">
            {t.monitor.needs(ideal)}
          </p>

          <div className="mt-8 grid gap-5">
            <div>
              <p className="text-[15px] text-ink-2 mb-2">{t.mflow.screenLede}</p>
              <div className="seg" role="group" aria-label={t.mon.screenLabel}>
                {SCREEN_CLASSES.map((s) => (
                  <button key={s} type="button" aria-pressed={flow.screen === s} onClick={() => update({ screen: s })}>
                    {t.mon.screen[s]}
                    {s !== 'any' && sharpClass(s) && (
                      <span className="ml-2 inline-block h-2 w-2 rounded-full bg-deal" role="img" aria-label={t.mflow.sharpHere} />
                    )}
                  </button>
                ))}
              </div>
              <p className="mt-2 flex items-center gap-2 text-[13px] text-ink-3">
                <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-deal" />
                {t.mflow.sharpHere}
              </p>
            </div>
            <div>
              <p className="text-[15px] text-ink-2 mb-2">{t.mon.useLabel}</p>
              <div className="seg" role="group" aria-label={t.mon.useLabel}>
                {MONITOR_USES.map((u) => (
                  <button key={u} type="button" aria-pressed={flow.use === u} onClick={() => update({ use: u })}>
                    {t.mon.use[u]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-8">
            <Link href={`${hrefFor(lang, '/monitor/best')}${q}`} className="btn !min-h-[52px] !px-6 !text-[17px]">
              {t.mflow.next}
            </Link>
          </p>
        </section>
      </div>

      <section className="mt-20" aria-labelledby="combos-title">
        <h2 id="combos-title" className="cond text-[32px] md:text-[40px] font-[800] leading-none">
          {t.mon.combosTitle}
        </h2>
        <p className="mt-2 text-[15px] text-ink-3 max-w-[64ch]">{t.mon.combosLede}</p>
        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-[14px] text-ink-2">
          {(['sharp', 'fine', 'soft'] as SharpGrade[]).map((g) => (
            <div key={g} className="flex items-center gap-2">
              <dt className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${GRADE_TONE[g]}`}>{gradeLabel[g]}</dt>
              <dd>{g === 'sharp' ? t.monitor.sharpHelp : g === 'fine' ? t.monitor.fineHelp : t.monitor.softHelp}</dd>
            </div>
          ))}
        </dl>
        {cats.map(([key, label]) => (
          <div key={key} className="mt-10">
            <h3 className="cond text-[24px] font-[800]">{label}</h3>
            <ul className="mt-3 border-t-2 border-ink">
              {combos.categories[key].monitors.map((m) => {
                const g = gradeOf(m);
                return (
                  <li
                    key={m.displayName}
                    className="grid gap-x-6 gap-y-1 py-3 border-b border-line md:grid-cols-[11rem_minmax(0,1fr)_7rem] md:items-center"
                  >
                    <div>
                      <p className="cond text-[22px] font-[800] leading-none num">
                        {m.size}&quot; {m.res}
                      </p>
                      <p className="text-[13px] text-ink-3 num">{m.resolution}</p>
                    </div>
                    <div className="relative h-6" aria-hidden="true">
                      <span className="absolute top-1/2 left-0 right-0 h-px bg-line-strong" />
                      <span className="absolute top-0 bottom-0 w-[3px] bg-tape" style={{ left: `calc(${ppiPct(ideal)}% - 1px)` }} />
                      <span
                        className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${g === 'soft' ? 'bg-high' : 'bg-ink'}`}
                        style={{ left: `${ppiPct(m.ppi)}%` }}
                      />
                    </div>
                    <div className="flex md:justify-end items-center gap-2">
                      <span className="num text-[14px] font-semibold">{m.ppi} PPI</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${GRADE_TONE[g]}`}>{gradeLabel[g]}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
