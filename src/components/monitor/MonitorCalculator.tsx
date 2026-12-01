'use client';

import { useMemo, useState } from 'react';
import { TapeMeasure } from '@/components/measure/TapeMeasure';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { calculateMonitorSpecs } from '@/lib/calculators';
import type { CategoryKey, ProcessedMonitor, UnitType } from '@/types/calculator';

const PPI_MIN = 60;
const PPI_MAX = 290;
const ppiPct = (ppi: number) => ((Math.min(PPI_MAX, Math.max(PPI_MIN, ppi)) - PPI_MIN) / (PPI_MAX - PPI_MIN)) * 100;

type Filter = 'all' | 'gaming' | 'productivity';
type Grade = 'sharp' | 'fine' | 'soft';

function grade(m: ProcessedMonitor): Grade {
  return m.isBest ? 'sharp' : m.isAcceptable ? 'fine' : 'soft';
}

export function MonitorCalculator({ lang }: { lang: Lang }) {
  const t = copyFor(lang);
  const [meters, setMeters] = useState(0.7);
  const [unit, setUnit] = useState<UnitType>(lang === 'zh' ? 'metric' : 'imperial');
  const [filter, setFilter] = useState<Filter>('all');
  const [showSoft, setShowSoft] = useState(false);

  const result = useMemo(() => calculateMonitorSpecs(Math.round(meters * 100)), [meters]);
  const ideal = result.idealPPI;

  const cats: Array<[CategoryKey, string]> = [
    ['standard', t.monitor.standard],
    ['ultrawide', t.monitor.ultrawide],
    ['superwide', t.monitor.superwide],
  ];

  const gradeLabel: Record<Grade, string> = { sharp: t.monitor.sharp, fine: t.monitor.fine, soft: t.monitor.soft };
  const gradeTone: Record<Grade, string> = {
    sharp: 'bg-deal-soft text-deal',
    fine: 'bg-[#f1f3f5] text-ink-2',
    soft: 'bg-high-soft text-high',
  };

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

      <section className="mt-12">
        <div className="flex flex-wrap items-center gap-4 justify-between">
          <div className="seg" role="group" aria-label="Filter">
            {(['all', 'gaming', 'productivity'] as Filter[]).map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f === 'all' ? t.monitor.all : f === 'gaming' ? t.monitor.gaming : t.monitor.work}
              </button>
            ))}
          </div>
          <button type="button" className="link text-[15px]" onClick={() => setShowSoft((v) => !v)} aria-pressed={showSoft}>
            {showSoft ? t.monitor.hideSoft : t.monitor.showSoft}
          </button>
        </div>

        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-[14px] text-ink-2">
          {(['sharp', 'fine', 'soft'] as Grade[]).map((g) => (
            <div key={g} className="flex items-center gap-2">
              <dt className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${gradeTone[g]}`}>{gradeLabel[g]}</dt>
              <dd>{g === 'sharp' ? t.monitor.sharpHelp : g === 'fine' ? t.monitor.fineHelp : t.monitor.softHelp}</dd>
            </div>
          ))}
        </dl>

        {cats.map(([key, label]) => {
          const items = result.categories[key].monitors.filter(
            (m) => (filter === 'all' || m.tags.includes(filter)) && (showSoft || grade(m) !== 'soft')
          );
          if (items.length === 0) return null;
          return (
            <div key={key} className="mt-12">
              <h2 className="cond text-[28px] font-[800]">{label}</h2>
              <div className="mt-4 grid grid-cols-[minmax(0,1fr)] md:grid-cols-[13rem_minmax(0,1fr)_6rem] gap-x-6 text-[13px] text-ink-3 border-b-2 border-ink pb-2">
                <span className="hidden md:block" />
                <span className="relative hidden md:block h-4">
                  <span className="absolute left-0">{PPI_MIN} {t.monitor.ppi}</span>
                  <span className="absolute -translate-x-1/2 font-semibold text-ink" style={{ left: `${ppiPct(ideal)}%` }}>
                    {ideal}
                  </span>
                  <span className="absolute right-0">{PPI_MAX}</span>
                </span>
                <span className="hidden md:block" />
              </div>
              <ul>
                {items.map((m) => {
                  const g = grade(m);
                  return (
                    <li
                      key={m.displayName}
                      className="grid gap-x-6 gap-y-2 py-4 border-b border-line md:grid-cols-[13rem_minmax(0,1fr)_6rem] md:items-center"
                    >
                      <div>
                        <p className="cond text-[24px] font-[800] leading-none num">
                          {m.size}&quot; {m.res}
                        </p>
                        <p className="text-[14px] text-ink-3 num">{m.resolution}</p>
                      </div>
                      <div className="min-w-0">
                        <div className="relative h-6" aria-hidden="true">
                          <span className="absolute top-1/2 left-0 right-0 h-px bg-line-strong" />
                          <span className="absolute top-0 bottom-0 w-[3px] bg-tape" style={{ left: `calc(${ppiPct(ideal)}% - 1px)` }} />
                          <span
                            className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${g === 'soft' ? 'bg-high' : 'bg-ink'}`}
                            style={{ left: `${ppiPct(m.ppi)}%` }}
                          />
                        </div>
                        <p className="mt-1 text-[14px] text-ink-2" lang="en">{m.notes}</p>
                      </div>
                      <div className="flex md:flex-col md:items-end gap-2 items-center">
                        <span className="num font-semibold">
                          {m.ppi} {t.monitor.ppi}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${gradeTone[g]}`}>{gradeLabel[g]}</span>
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
