'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { MonitorStepBar } from '@/components/flow/MonitorStepBar';
import { WizardFrame, WizardOption, goWizard, useWizardStep } from '@/components/flow/Wizard';
import { NeedCard } from './NeedCard';
import { AppBar } from '@/components/app/AppBar';
import { CompactList, PicksCarousel, type ListRow, type PickCardData } from '@/components/app/Picks';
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
import { SCREEN_CLASSES, monitorPicks, monitorProsCons, sharpGrade, type SharpGrade } from '@/lib/reco/monitorPicks';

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

  // phones, coming from the distance/screen wizard: what it's for, then budget and brand
  const screen = useWizardStep(['use', 'refine'] as const, null);
  const index = screen === 'refine' ? 4 : 3;
  const common = {
    lang,
    flowTitle: t.app.monitorFlow,
    index,
    total: t.mwiz.labels.length,
    backLabel: t.wiz.back,
    onBack: () => window.history.back(),
    preview: <NeedCard t={t} lang={lang} cm={cm} unit={flow.u} screen={flow.screen} />,
  };
  const wizard =
    screen === 'use' ? (
      <WizardFrame {...common} title={t.mwiz.useTitle} primary={{ label: t.wiz.next, onClick: () => goWizard('refine') }}>
        <div role="radiogroup" aria-label={t.mwiz.useTitle} className="grid grid-cols-2 gap-2.5">
          {MONITOR_USES.map((u) => (
            <WizardOption
              key={u}
              compact
              selected={flow.use === u}
              onSelect={() => update({ use: u })}
              title={t.mon.use[u]}
              hint={t.mwiz.useHint[u]}
            />
          ))}
        </div>
      </WizardFrame>
    ) : (
      <WizardFrame
        {...common}
        title={t.wiz.refineTitle}
        sub={t.wiz.refineSub}
        primary={{ label: t.wiz.showPicks, onClick: () => goWizard(null) }}
        secondary={{
          label: t.wiz.skip,
          onClick: () => {
            update({ budget: null, brand: null });
            goWizard(null);
          },
        }}
      >
        <p className="text-[15px] text-ink-2 mb-2">{t.home.budgetLabel}</p>
        <div className="seg" role="group" aria-label={t.home.budgetLabel}>
          <button type="button" aria-pressed={flow.budget === null} onClick={() => update({ budget: null })}>
            {t.home.budgetAny}
          </button>
          {t.mon.budgetSteps.map((b) => (
            <button key={b} type="button" aria-pressed={flow.budget === b} onClick={() => update({ budget: b })}>
              {t.home.budgetUpTo(`$${b.toLocaleString('en-US')}`)}
            </button>
          ))}
        </div>
        <p className="mt-6 text-[15px] text-ink-2 mb-2">{t.flow.brand}</p>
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
      </WizardFrame>
    );
  const answers = [
    t.mon.use[flow.use],
    flow.screen !== 'any' ? t.mon.screen[flow.screen] : null,
    flow.budget ? t.home.budgetUpTo(`$${flow.budget.toLocaleString('en-US')}`) : t.wiz.anyBudget,
    brand ?? t.wiz.allBrands,
  ]
    .filter(Boolean)
    .join(lang === 'zh' ? '，' : ', ');

  // phones: picks as swipeable cards, then every monitor as a compact list
  const GRADE_BADGE: Record<SharpGrade, 'good' | 'warn' | 'bad'> = { sharp: 'good', fine: 'warn', soft: 'bad' };
  const cards: PickCardData[] = kinds.map((k) => {
    const m = picks[k]!;
    const pc = monitorProsCons(m, cm, flow.use, lang);
    const g = sharpGrade(m.ppi, cm);
    return {
      key: k,
      kind: t.pick[k],
      why: k === 'best' ? t.pick.bestWhy : k === 'value' ? t.pick.valueWhy : t.pick.budgetWhy,
      highlight: k === 'best',
      image: null,
      name: m.name,
      meta: t.mon.meta(m.size, m.resolution.replace('x', '×'), m.panel, m.refreshHz),
      scoreLine: t.mon.scoreFor(t.mon.use[flow.use], m.score.toFixed(1)),
      pros: pc.pros.slice(0, 3).map((r) => r.text),
      cons: pc.cons.slice(0, 1).map((r) => r.text),
      priceCents: m.priceCents,
      priceSub: m.priceIsMsrp ? t.model.msrp : (m.retailer ?? ''),
      badge: { text: gradeLabel[g], tone: GRADE_BADGE[g] },
      href: chooseHref(m.slug),
    };
  });
  const rows: ListRow[] = list.map((m) => {
    const g = sharpGrade(m.ppi, cm);
    return {
      key: m.slug,
      name: m.name,
      meta: t.mon.meta(m.size, m.resolution.replace('x', '×'), m.panel, m.refreshHz),
      score: m.score,
      priceCents: m.priceCents,
      priceSub: m.priceIsMsrp ? t.model.msrp : (m.retailer ?? ''),
      tag: { text: gradeLabel[g], cls: GRADE_TONE[g] },
      href: chooseHref(m.slug),
    };
  });
  const phone = (
    <div className="app-mode band min-h-[100dvh] pb-12 md:hidden">
      <AppBar lang={lang} title={t.app.monitorResults} heading back={{ label: t.wiz.back, onClick: () => goWizard('refine') }} />
      <div className="pt-3">
        <div className="flex items-start justify-between gap-3 rounded-[14px] bg-white px-4 py-3 shadow-[inset_0_0_0_1px_var(--color-line)]">
          <div className="min-w-0">
            <p className="text-[13px] text-ink-3">{t.wiz.yourAnswers}</p>
            <p className="text-[15px] font-semibold">{ready ? answers : '\u00a0'}</p>
          </div>
          <button type="button" onClick={() => goWizard('use')} className="link shrink-0 text-[15px]">
            {t.wiz.edit}
          </button>
        </div>
        <div className="mt-5">
          {cards.length ? (
            <PicksCarousel cards={cards} cta={t.mflow.choose} hint={t.app.picksSwipe} />
          ) : (
            <p className="rounded-[14px] bg-white p-4 text-[16px] text-ink-2">{t.mflow.noMatch}</p>
          )}
        </div>
        {rows.length > 0 && (
          <section className="mt-8" aria-labelledby="mon-all-phone">
            <h2 id="mon-all-phone" className="mb-1 text-[17px] font-semibold">
              {t.app.all(rows.length)}
            </h2>
            <CompactList rows={rows} />
          </section>
        )}
      </div>
    </div>
  );

  return (
    <div>
      {screen && <div className="md:hidden">{wizard}</div>}
      <div className={screen ? 'max-md:hidden' : ''}>
        {phone}
        <div className="max-md:hidden">
          {/* the questions and the picks sit on the tool band; the full list and arms below are for reading */}
          <div className="band pb-14">
            <MonitorStepBar lang={lang} step={2} />
            <section className="pt-8">
              <h1 className="cond text-[44px] md:text-[64px] font-[820] leading-[0.98] max-w-[20ch]">{t.mflow.bestTitle}</h1>
              <p className="mt-3 text-[18px] text-ink-2 max-w-[60ch]">{t.mflow.bestLede}</p>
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

              <div className="mt-8 grid gap-5">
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
                <div>
                  <p className="text-[15px] text-ink-2 mb-2">{t.home.budgetLabel}</p>
                  <div className="seg" role="group" aria-label={t.home.budgetLabel}>
                    <button type="button" aria-pressed={flow.budget === null} onClick={() => update({ budget: null })}>
                      {t.home.budgetAny}
                    </button>
                    {t.mon.budgetSteps.map((b) => (
                      <button key={b} type="button" aria-pressed={flow.budget === b} onClick={() => update({ budget: b })}>
                        {t.home.budgetUpTo(`$${b.toLocaleString('en-US')}`)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-8">
                {kinds.length === 0 && <p className="py-8 text-[17px] text-ink-2 border-t border-line">{t.mflow.noMatch}</p>}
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
              <p className="mt-2 text-[15px] text-ink-3">{t.mon.allLede}</p>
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
                      <span className="hidden md:block text-right cond num text-[24px] font-[800]">{m.score.toFixed(1)}</span>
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
