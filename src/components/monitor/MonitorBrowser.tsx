'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { MonitorStepBar } from '@/components/flow/MonitorStepBar';
import { MonitorBar } from '@/components/phone/FlowBars';
import { resName } from './NeedCard';
import { FilterBar, RankList, UseChips, type RankRow } from '@/components/phone/RankList';
import { MonitorPickRow } from './MonitorPickRow';
import { ArmsAndStands } from './ArmsAndStands';
import type { PickKind } from '@/components/tv/PickRow';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { formatUsd } from '@/lib/pricing/stats';
import { DEFAULT_MONITOR_CM, monitorFlowQuery } from '@/lib/monitorFlow';
import { useMonitorFlow } from '@/lib/useMonitorFlow';
import type { CompactMonitor } from '@/lib/catalog/monitors';
import type { CompactAccessory } from '@/lib/catalog/accessories';
import { MONITOR_USES, idealPpi } from '@/lib/reco/monitorScoring';
import { SCREEN_CLASSES, monitorEstimated, monitorPicks, sharpGrade, type SharpGrade } from '@/lib/reco/monitorPicks';

const GRADE_TONE: Record<SharpGrade, string> = {
  sharp: 'bg-deal-soft text-deal',
  fine: 'bg-[#f1f3f5] text-ink-2',
  soft: 'bg-high-soft text-high',
};

/** Monitor step ②: filters, three picks and every monitor, each leading to step ③; then arms and stands. */
export function MonitorBrowser({
  lang,
  monitors,
  accessories,
}: {
  lang: Lang;
  monitors: CompactMonitor[];
  accessories: CompactAccessory[];
}) {
  const t = copyFor(lang);
  const { flow, update, ready } = useMonitorFlow();
  const cm = flow.cm ?? DEFAULT_MONITOR_CM;

  const brands = useMemo(() => {
    const count = new Map<string, number>();
    for (const m of monitors) count.set(m.brand, (count.get(m.brand) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([b]) => b);
  }, [monitors]);
  const brand = flow.brand && brands.includes(flow.brand) ? flow.brand : null;
  const pool = brand ? monitors.filter((m) => m.brand === brand) : monitors;
  const budgetCents = flow.budget ? flow.budget * 100 : null;
  const picks = useMemo(() => monitorPicks(pool, cm, flow.use, budgetCents, flow.screen), [pool, cm, flow.use, budgetCents, flow.screen]);
  const kinds = (['best', 'value', 'budget'] as PickKind[]).filter((k) => picks[k]);
  const list = picks.ranked.filter((m) => !budgetCents || (m.priceCents != null && m.priceCents <= budgetCents));

  const q = monitorFlowQuery({ ...flow, cm });
  const chooseHref = (slug: string) => `${hrefFor(lang, `/monitor/${slug}`)}${q}`;
  const gradeLabel: Record<SharpGrade, string> = { sharp: t.monitor.sharp, fine: t.monitor.fine, soft: t.monitor.soft };
  const dist =
    flow.u === 'imperial'
      ? lang === 'zh'
        ? `${Math.round(cm / 2.54)} 英寸`
        : `${Math.round(cm / 2.54)} in`
      : lang === 'zh'
        ? `${cm} 厘米`
        : `${cm} cm`;

  // phones, screen two: one ranked list, the three picks first, re-ranked as soon as the use changes
  const GRADE_NOTE: Record<SharpGrade, 'good' | 'warn' | 'bad'> = { sharp: 'good', fine: 'warn', soft: 'bad' };
  const pickOf = new Map<string, PickKind>();
  for (const k of kinds) if (!pickOf.has(picks[k]!.slug)) pickOf.set(picks[k]!.slug, k);
  const ordered = [
    ...kinds.map((k) => picks[k]!).filter((m, i, all) => all.findIndex((x) => x.slug === m.slug) === i),
    ...list.filter((m) => !pickOf.has(m.slug)),
  ];
  const rows: RankRow[] = ordered.map((m) => {
    const g = sharpGrade(m.ppi, cm);
    return {
      key: m.slug,
      href: chooseHref(m.slug),
      name: m.name,
      meta: t.cam.monitorMeta(m.size, resName(m.resolution), m.panel, m.refreshHz),
      note: { text: gradeLabel[g], tone: GRADE_NOTE[g] },
      score: m.score,
      estimated: monitorEstimated(m, flow.use),
      priceCents: m.priceCents,
      priceSub: m.priceIsMsrp ? t.model.msrp : (m.retailer ?? ''),
      pick: pickOf.get(m.slug),
    };
  });
  const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
  const count = t.cam.countMonitor(rows.length);
  const phone = (
    <div className="app-mode bleed lg:hidden">
      <p role="heading" aria-level={1} className="sr-only">
        {t.mflow.bestTitle}
      </p>
      <div className="sticky top-0 z-20 border-b border-line bg-[var(--color-panel)]">
        <MonitorBar lang={lang} step={2} />
        <UseChips
          label={t.cam.uses}
          uses={MONITOR_USES.map((u) => ({ id: u, label: t.mon.use[u] }))}
          current={flow.use}
          onSelect={(u) => update({ use: u })}
        />
        <FilterBar
          // the bar says what is set: screen and budget always, the brand once one is chosen
          buttons={[
            t.cam.screenBtn(flow.screen === 'any' ? t.cam.any : t.cam.screenShort[flow.screen]),
            t.cam.budgetBtn(flow.budget ? `≤ ${usd(flow.budget)}` : t.cam.any),
            ...(brand ? [t.cam.brandBtn(brand)] : []),
          ]}
          count={count}
          sheetLabel={t.cam.filters}
          closeLabel={t.app.close}
          doneLabel={t.cam.show(count)}
          groups={[
            {
              title: t.mon.screenLabel,
              options: SCREEN_CLASSES.map((sc) => ({
                key: sc,
                label: t.mon.screen[sc],
                on: flow.screen === sc,
                select: () => update({ screen: sc }),
              })),
            },
            {
              title: t.home.budgetLabel,
              options: [
                { key: 'any', label: t.cam.any, on: flow.budget === null, select: () => update({ budget: null }) },
                ...t.mon.budgetSteps.map((b) => ({
                  key: String(b),
                  label: t.home.budgetUpTo(usd(b)),
                  on: flow.budget === b,
                  select: () => update({ budget: b }),
                })),
              ],
            },
            {
              title: t.flow.brand,
              options: [
                { key: 'all', label: t.cam.all, on: brand === null, select: () => update({ brand: null }) },
                ...brands.map((b) => ({ key: b, label: b, on: brand === b, select: () => update({ brand: b }) })),
              ],
            },
          ]}
        />
      </div>
      <RankList
        rows={rows}
        tags={t.cam.tags}
        empty={t.mflow.noMatch}
        scoreLabel={t.cam.scoreLabel}
        estLabel={t.scores.estimated}
        label={t.mflow.bestTitle}
      />
      {rows.some((r) => r.estimated) && <p className="px-4 py-3 text-[13px] leading-snug text-ink-3">{t.mon.estNote}</p>}
    </div>
  );

  return (
    <div>
      <div>
        {phone}
        <div className="max-lg:hidden">
          {/* the questions and the picks sit on the tool band; the full list and arms below are for reading */}
          <div className="band pb-14">
            <MonitorStepBar lang={lang} step={2} />
            <section className="pt-6">
              <h1 className="cond text-[44px] md:text-[56px] font-[820] leading-[0.98] max-w-[24ch]">{t.mflow.bestTitle}</h1>
              <p className="mt-3 text-[17px] text-ink-2 max-w-[70ch]">{t.mflow.bestLede}</p>
              <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[16px]">
                {ready && flow.cm != null ? (
                  <>
                    <span aria-hidden="true" className="h-3 w-3 rounded-[2px] bg-tape" />
                    <span>{t.mflow.context(dist, idealPpi(cm))}</span>
                    <Link href={`${hrefFor(lang, '/monitor')}${q}`} className="link text-[15px]">
                      {t.flow.change}
                    </Link>
                  </>
                ) : (
                  <Link href={hrefFor(lang, '/monitor')} className="link">
                    {t.mflow.startHere}
                  </Link>
                )}
              </p>

              {/* screen size and budget share a row, so the picks start on the first screen */}
              <div className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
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
                <div>
                  <p className="text-[15px] text-ink-2 mb-2">{t.mon.screenLabel}</p>
                  <div className="seg" role="group" aria-label={t.mon.screenLabel}>
                    {SCREEN_CLASSES.map((s) => (
                      <button key={s} type="button" aria-pressed={flow.screen === s} onClick={() => update({ screen: s })}>
                        {t.mon.screen[s]}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[15px] text-ink-2 mb-2">{t.home.budgetMax}</p>
                  <div className="seg" role="group" aria-label={t.home.budgetLabel}>
                    <button type="button" aria-pressed={flow.budget === null} onClick={() => update({ budget: null })}>
                      {t.home.budgetAny}
                    </button>
                    {t.mon.budgetSteps.map((b) => (
                      <button
                        key={b}
                        type="button"
                        aria-pressed={flow.budget === b}
                        aria-label={t.home.budgetUpTo(`$${b.toLocaleString('en-US')}`)}
                        onClick={() => update({ budget: b })}
                        className="num"
                      >
                        ${b.toLocaleString('en-US')}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[15px] text-ink-2 mb-2">{t.flow.brand}</p>
                  <div className="seg" role="group" aria-label={t.flow.brand}>
                    <button type="button" aria-pressed={brand === null} onClick={() => update({ brand: null })}>
                      {t.flow.allBrands}
                    </button>
                    {brands.map((b) => (
                      <button key={b} type="button" aria-pressed={brand === b} onClick={() => update({ brand: b })}>
                        {b}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6">
                {kinds.length === 0 && (
                  <p className="py-8 text-[17px] text-ink-2 border-t border-line max-w-[62ch]">
                    {list.length > 0 ? t.pick.noneGood(t.mon.use[flow.use]) : t.mflow.noMatch}
                  </p>
                )}
                {kinds.map((k) => (
                  <MonitorPickRow
                    key={k}
                    t={t}
                    lang={lang}
                    kind={k}
                    m={picks[k]!}
                    use={flow.use}
                    distanceCm={cm}
                    chooseHref={chooseHref(picks[k]!.slug)}
                  />
                ))}
              </div>
            </section>
          </div>

          {list.length > 0 && (
            <section className="mt-16" aria-labelledby="mon-all-title">
              <h2 id="mon-all-title" className="cond text-[32px] md:text-[40px] font-[800] leading-none">
                {t.mon.allTitle(list.length)}
              </h2>
              <p className="mt-2 text-[15px] text-ink-3 max-w-[70ch]">
                {t.mon.allLede}
                {list.some((m) => monitorEstimated(m, flow.use)) && ` ${t.mon.estNote}`}
              </p>
              <ul className="mt-6 border-t-2 border-ink">
                {list.map((m) => {
                  const g = sharpGrade(m.ppi, cm);
                  return (
                    <li
                      key={m.slug}
                      className="grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_9rem_4rem_8rem_10rem] items-center gap-x-6 gap-y-2 py-3.5 border-b border-line"
                    >
                      <div className="min-w-0">
                        <Link
                          href={chooseHref(m.slug)}
                          className="font-semibold text-[17px] no-underline hover:underline underline-offset-4"
                        >
                          {m.name}
                        </Link>
                        <span className="block text-[14px] text-ink-3 num">
                          {t.mon.meta(m.size, m.resolution.replace('x', '×'), m.panel, m.refreshHz)}
                        </span>
                      </div>
                      <span className="hidden md:block">
                        <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${GRADE_TONE[g]}`}>{gradeLabel[g]}</span>
                      </span>
                      <span className="hidden md:block text-right cond num text-[24px] font-[800]">
                        {monitorEstimated(m, flow.use) && (
                          <span aria-label={t.scores.estimated(m.score.toFixed(1))} className="mr-1 text-[16px] font-semibold text-ink-3">
                            ≈
                          </span>
                        )}
                        {m.score.toFixed(1)}
                      </span>
                      <span className="text-right">
                        <span className="block cond num text-[24px] font-[800] leading-none">{formatUsd(m.priceCents)}</span>
                        <span className="text-[13px] text-ink-3">{m.priceIsMsrp ? t.model.msrp : m.retailer}</span>
                      </span>
                      <Link href={chooseHref(m.slug)} className="hidden md:inline-flex btn btn-quiet !min-h-[40px] justify-self-end">
                        {t.mflow.chooseShort}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <ArmsAndStands lang={lang} items={accessories} monitors={monitors} defaultSlug={picks.best?.slug ?? null} />
      </div>
    </div>
  );
}
