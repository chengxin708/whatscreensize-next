'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { TapeMeasure } from '@/components/measure/TapeMeasure';
import { MonitorPickRow } from './MonitorPickRow';
import { ArmsAndStands } from './ArmsAndStands';
import type { CompactAccessory } from '@/lib/catalog/accessories';
import type { PickKind } from '@/components/tv/PickRow';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { calculateMonitorSpecs } from '@/lib/calculators';
import { formatUsd } from '@/lib/pricing/stats';
import type { CompactMonitor } from '@/lib/catalog/monitors';
import { MONITOR_USES, isMonitorUse, type MonitorUse } from '@/lib/reco/monitorScoring';
import { SCREEN_CLASSES, monitorPicks, sharpGrade, type ScreenClass, type SharpGrade } from '@/lib/reco/monitorPicks';
import type { CategoryKey, ProcessedMonitor, UnitType } from '@/types/calculator';

const PPI_MIN = 60;
const PPI_MAX = 290;
const ppiPct = (ppi: number) => ((Math.min(PPI_MAX, Math.max(PPI_MIN, ppi)) - PPI_MIN) / (PPI_MAX - PPI_MIN)) * 100;

const gradeOf = (m: ProcessedMonitor): SharpGrade => (m.isBest ? 'sharp' : m.isAcceptable ? 'fine' : 'soft');
const GRADE_TONE: Record<SharpGrade, string> = {
  sharp: 'bg-deal-soft text-deal',
  fine: 'bg-[#f1f3f5] text-ink-2',
  soft: 'bg-high-soft text-high',
};

export function MonitorCalculator({
  lang,
  monitors,
  accessories = [],
}: {
  lang: Lang;
  monitors: CompactMonitor[];
  accessories?: CompactAccessory[];
}) {
  const t = copyFor(lang);
  const [meters, setMeters] = useState(0.7);
  const [unit, setUnit] = useState<UnitType>(lang === 'zh' ? 'metric' : 'imperial');
  const [use, setUse] = useState<MonitorUse>('everyday');
  const [screen, setScreen] = useState<ScreenClass>('any');
  const [budget, setBudget] = useState<number | null>(null);

  // share/restore the setup through the URL
  const hydrated = useRef(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const cm = Number(q.get('cm'));
    if (cm >= 40 && cm <= 150) setMeters(cm / 100);
    const u = q.get('use');
    if (isMonitorUse(u)) setUse(u);
    const sc = q.get('screen');
    if ((SCREEN_CLASSES as readonly string[]).includes(sc ?? '')) setScreen(sc as ScreenClass);
    const b = Number(q.get('budget'));
    if (b > 0) setBudget(b);
    hydrated.current = true;
  }, []);
  useEffect(() => {
    if (!hydrated.current) return;
    const id = setTimeout(() => {
      const q = new URLSearchParams();
      q.set('cm', String(Math.round(meters * 100)));
      if (use !== 'everyday') q.set('use', use);
      if (screen !== 'any') q.set('screen', screen);
      if (budget) q.set('budget', String(budget));
      window.history.replaceState(null, '', `?${q.toString()}`);
    }, 300);
    return () => clearTimeout(id);
  }, [meters, use, screen, budget]);

  const distanceCm = Math.round(meters * 100);
  const combos = useMemo(() => calculateMonitorSpecs(distanceCm), [distanceCm]);
  const ideal = combos.idealPPI;
  const picks = useMemo(
    () => monitorPicks(monitors, distanceCm, use, budget ? budget * 100 : null, screen),
    [monitors, distanceCm, use, budget, screen]
  );
  const rows = (['best', 'value', 'budget'] as PickKind[]).filter((k) => picks[k]);

  const gradeLabel: Record<SharpGrade, string> = { sharp: t.monitor.sharp, fine: t.monitor.fine, soft: t.monitor.soft };
  const cats: Array<[CategoryKey, string]> = [
    ['standard', t.monitor.standard],
    ['ultrawide', t.monitor.ultrawide],
    ['superwide', t.monitor.superwide],
  ];

  return (
    <div>
      <section className="pt-10 md:pt-14">
        <h1 className="cond text-[44px] md:text-[72px] font-[820] leading-[0.98] max-w-[17ch]">{t.monitor.title}</h1>
        <p className="mt-4 max-w-[60ch] text-[18px] text-ink-2">{t.monitor.lede}</p>
        <div className="mt-8">
          <TapeMeasure
            meters={meters}
            onChange={setMeters}
            unit={unit}
            onUnitChange={setUnit}
            t={t}
            lang={lang}
            range={{ imperial: { min: 16, max: 60, step: 1 }, metric: { min: 40, max: 150, step: 5 } }}
            format={(m, u) => (u === 'imperial' ? `${Math.round(m * 39.3701)} in` : `${Math.round(m * 100)} cm`)}
          />
        </div>
        <p className="mt-8 cond text-[40px] md:text-[56px] font-[820] leading-[1.02] max-w-[22ch]" aria-live="polite">
          {t.monitor.needs(ideal)}
        </p>
      </section>

      {monitors.length > 0 && (
        <section className="mt-16" aria-labelledby="mon-picks-title">
          <h2 id="mon-picks-title" className="cond text-[36px] md:text-[48px] font-[800] leading-none">
            {t.mon.picksTitle}
          </h2>
          <div className="mt-6 grid gap-5">
            <div>
              <p className="text-[15px] text-ink-2 mb-2">{t.mon.useLabel}</p>
              <div className="seg" role="group" aria-label={t.mon.useLabel}>
                {MONITOR_USES.map((u) => (
                  <button key={u} type="button" aria-pressed={use === u} onClick={() => setUse(u)}>
                    {t.mon.use[u]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[15px] text-ink-2 mb-2">{t.mon.screenLabel}</p>
              <div className="seg" role="group" aria-label={t.mon.screenLabel}>
                {SCREEN_CLASSES.map((s) => (
                  <button key={s} type="button" aria-pressed={screen === s} onClick={() => setScreen(s)}>
                    {t.mon.screen[s]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[15px] text-ink-2 mb-2">{t.home.budgetLabel}</p>
              <div className="seg" role="group" aria-label={t.home.budgetLabel}>
                <button type="button" aria-pressed={budget === null} onClick={() => setBudget(null)}>
                  {t.home.budgetAny}
                </button>
                {t.mon.budgetSteps.map((b) => (
                  <button key={b} type="button" aria-pressed={budget === b} onClick={() => setBudget(b)}>
                    {t.home.budgetUpTo(`$${b.toLocaleString('en-US')}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8">
            {rows.length === 0 && <p className="py-8 text-[17px] text-ink-2">{t.mon.noneMatch}</p>}
            {rows.map((k) => (
              <MonitorPickRow key={k} t={t} lang={lang} kind={k} m={picks[k]!} use={use} distanceCm={distanceCm} />
            ))}
          </div>
        </section>
      )}

      <ArmsAndStands lang={lang} items={accessories} monitors={monitors} defaultSlug={picks.best?.slug ?? null} />

      {picks.ranked.length > 0 && (
        <section className="mt-20" aria-labelledby="mon-all-title">
          <h2 id="mon-all-title" className="cond text-[32px] md:text-[40px] font-[800] leading-none">
            {t.mon.allTitle(monitors.length)}
          </h2>
          <p className="mt-2 text-[15px] text-ink-3">{t.mon.allLede}</p>
          <table className="mt-6 w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-ink text-[14px] text-ink-2">
                <th scope="col" className="py-2 pr-4 font-medium">{t.mon.colMonitor}</th>
                <th scope="col" className="py-2 pr-4 font-medium hidden md:table-cell">{t.mon.colSharp}</th>
                <th scope="col" className="py-2 pr-4 font-medium text-right">{t.sizePage.colScore}</th>
                <th scope="col" className="py-2 font-medium text-right">{t.sizePage.colPrice}</th>
              </tr>
            </thead>
            <tbody>
              {picks.ranked.map((m) => {
                const g = sharpGrade(m.ppi, distanceCm);
                return (
                  <tr key={m.slug} className="border-b border-line align-middle">
                    <th scope="row" className="py-3.5 pr-4 font-normal">
                      <Link href={hrefFor(lang, `/monitor/${m.slug}`)} className="font-semibold text-[17px] no-underline hover:underline underline-offset-4">
                        {m.name}
                      </Link>
                      <span className="block text-[14px] text-ink-3 num">{t.mon.meta(m.size, m.resolution.replace('x', '×'), m.panel, m.refreshHz)}</span>
                    </th>
                    <td className="py-3.5 pr-4 hidden md:table-cell">
                      <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${GRADE_TONE[g]}`}>{gradeLabel[g]}</span>
                      <span className="ml-2 text-[14px] text-ink-3 num">{m.ppi} PPI</span>
                    </td>
                    <td className="py-3.5 pr-4 text-right">
                      <span className="cond num text-[24px] font-[800]">{m.score.toFixed(1)}</span>
                    </td>
                    <td className="py-3.5 text-right">
                      <span className="cond num text-[24px] font-[800] leading-none block">{formatUsd(m.priceCents)}</span>
                      <span className="text-[13px] text-ink-3">{m.priceIsMsrp ? t.model.msrp : m.retailer}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      <section className="mt-20" aria-labelledby="combos-title">
        <h2 id="combos-title" className="cond text-[32px] md:text-[40px] font-[800] leading-none">{t.mon.combosTitle}</h2>
        <p className="mt-2 text-[15px] text-ink-3 max-w-[64ch]">{t.mon.combosLede}</p>
        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-[14px] text-ink-2">
          {(['sharp', 'fine', 'soft'] as SharpGrade[]).map((g) => (
            <div key={g} className="flex items-center gap-2">
              <dt className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${GRADE_TONE[g]}`}>{gradeLabel[g]}</dt>
              <dd>{g === 'sharp' ? t.monitor.sharpHelp : g === 'fine' ? t.monitor.fineHelp : t.monitor.softHelp}</dd>
            </div>
          ))}
        </dl>
        {cats.map(([key, label]) => {
          const items = combos.categories[key].monitors;
          return (
            <div key={key} className="mt-10">
              <h3 className="cond text-[24px] font-[800]">{label}</h3>
              <ul className="mt-3 border-t-2 border-ink">
                {items.map((m) => {
                  const g = gradeOf(m);
                  return (
                    <li key={m.displayName} className="grid gap-x-6 gap-y-1 py-3 border-b border-line md:grid-cols-[11rem_minmax(0,1fr)_7rem] md:items-center">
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
          );
        })}
      </section>
    </div>
  );
}
