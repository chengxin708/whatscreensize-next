'use client';

import { useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { PickRow, type PickKind } from './PickRow';
import { copyFor, formatDistance, formatLength, type Lang } from '@/lib/i18n/copy';
import { hrefFor, tvModelPath } from '@/lib/i18n/paths';
import { goWizard } from '@/components/flow/Wizard';
import { AppBar } from '@/components/app/AppBar';
import { CompactList, PicksCarousel, type ListRow, type PickCardData } from '@/components/app/Picks';
import { prosAndCons } from '@/lib/reco/reasons';
import { sizeFit } from '@/lib/calculators';
import { flowQuery } from '@/lib/flow';
import { useTvFlow } from '@/lib/useFlow';
import { formatUsd } from '@/lib/pricing/stats';
import { BUDGET_STEPS_USD, picksFor, rankFor, type CompactTV } from '@/lib/reco/recommend';
import { USE_CASES } from '@/lib/reco/scoring';
import { standFit, type FitStatus } from '@/lib/reco/standFit';

const FIT_DOT: Record<FitStatus, string> = { fits: 'bg-deal', tight: 'bg-tape', no: 'bg-high', unknown: '' };

/** Step ②: pick a model at this size — filters, three picks, and every TV, each leading to step ③. */
export function SizeBrowser({ lang, size, tvs, sizes }: { lang: Lang; size: number; tvs: CompactTV[]; sizes?: number[] }) {
  const t = copyFor(lang);
  const { flow, update, ready } = useTvFlow();

  const brands = useMemo(() => {
    const count = new Map<string, number>();
    for (const tv of tvs) count.set(tv.brand, (count.get(tv.brand) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([b]) => b);
  }, [tvs]);
  const brand = flow.brand && brands.includes(flow.brand) ? flow.brand : null;
  const pool = brand ? tvs.filter((tv) => tv.brand === brand) : tvs;
  const budgetCents = flow.budget ? flow.budget * 100 : null;

  const picks = useMemo(() => picksFor(pool, flow.use, budgetCents), [pool, flow.use, budgetCents]);
  const kinds = (['best', 'value', 'budget'] as PickKind[]).filter((k) => picks[k]);
  const ranked = useMemo(
    () => rankFor(pool, flow.use).filter((tv) => !budgetCents || (tv.priceCents != null && tv.priceCents <= budgetCents)),
    [pool, flow.use, budgetCents],
  );

  const carry = flowQuery(flow);
  const chooseHref = (tv: CompactTV) => `${tvModelPath(lang, tv.size, tv.familySlug)}${carry}`;
  const fitOf = (tv: CompactTV) => (flow.place === 'stand' && flow.stand != null ? standFit(tv.stand, flow.stand).status : null);

  // what we know from step ①
  const context = (() => {
    if (!ready || flow.d == null) return null;
    const dist = formatDistance(flow.d, flow.u, lang);
    const w = flow.stand != null ? formatLength(flow.stand, flow.u, lang) : null;
    const placement = flow.place === 'stand' && w ? t.flow.onStand(w) : w ? t.flow.onWallOver(w) : t.flow.onWall;
    const fit = sizeFit(size, flow.d);
    return {
      text: `${t.flow.seat(dist, t.fit[fit])}${lang === 'zh' ? '，' : ', '}${placement}`,
      good: fit === 'ideal' || fit === 'immersive',
    };
  })();

  const answers = [
    t.use[flow.use],
    flow.budget ? t.home.budgetUpTo(`$${flow.budget.toLocaleString('en-US')}`) : t.wiz.anyBudget,
    brand ?? t.wiz.allBrands,
  ].join(lang === 'zh' ? '，' : ', ');

  // phones: the size switcher opens with this size in the middle
  const chips = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = chips.current;
    const cur = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && cur) nav.scrollLeft = cur.offsetLeft - nav.clientWidth / 2 + cur.offsetWidth / 2;
  }, [size]);

  // phones: picks as swipeable cards, then every TV as a compact list
  const cards: PickCardData[] = kinds.map((k) => {
    const tv = picks[k]!;
    const { pros, cons } = prosAndCons(tv.specs, tv.scores, lang, 2);
    const fit = fitOf(tv);
    return {
      key: k,
      kind: t.pick[k],
      why: k === 'best' ? t.pick.bestWhy : k === 'value' ? t.pick.valueWhy : t.pick.budgetWhy,
      highlight: k === 'best',
      image: tv.image ? { src: tv.image.src, alt: tv.name } : null,
      name: tv.name,
      meta: t.pick.meta(tv.panel, tv.year),
      scoreLine: t.pick.scoreFor(t.use[flow.use], tv.score.toFixed(1)),
      pros: pros.map((r) => r.text),
      cons: cons.slice(0, 1).map((r) => r.text),
      priceCents: tv.priceCents,
      priceSub: tv.priceIsMsrp ? t.model.msrp : (tv.retailer ?? ''),
      badge: fit && fit !== 'unknown' ? { text: t.stand.badge[fit], tone: fit === 'no' ? 'bad' : fit === 'tight' ? 'warn' : 'good' } : null,
      href: chooseHref(tv),
    };
  });
  const rows: ListRow[] = ranked.map((tv) => {
    const fit = fitOf(tv);
    return {
      key: tv.slug,
      name: tv.name,
      meta: t.pick.meta(tv.panel, tv.year),
      score: tv.score,
      priceCents: tv.priceCents,
      priceSub: tv.priceIsMsrp ? t.model.msrp : (tv.retailer ?? ''),
      tag:
        fit === 'no'
          ? { text: t.stand.badge.no, cls: 'bg-high-soft text-high' }
          : fit === 'tight'
            ? { text: t.stand.badge.tight, cls: 'bg-[#fff4d1] text-ink' }
            : null,
      href: chooseHref(tv),
    };
  });
  const phone = (
    <div className="app-mode band min-h-[100dvh] pb-12 md:hidden">
      <AppBar lang={lang} title={t.app.tvResults(size)} heading back={{ label: t.wiz.back, onClick: () => goWizard('refine') }} />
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
        {sizes && sizes.length > 1 && (
          <nav ref={chips} aria-label={t.app.otherSizes} className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
            {sizes.map((n) => (
              <Link
                key={n}
                href={`${hrefFor(lang, `/tv/${n}`)}${carry}`}
                aria-current={n === size ? 'page' : undefined}
                className={`num shrink-0 rounded-full px-3.5 py-1.5 text-[14px] font-semibold no-underline ${
                  n === size ? 'bg-ink text-white' : 'bg-white text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]'
                }`}
              >
                {n}&quot;
              </Link>
            ))}
          </nav>
        )}
        <div className="mt-5">
          {cards.length ? (
            <PicksCarousel cards={cards} cta={t.flow.choose} hint={t.app.picksSwipe} />
          ) : (
            <p className="rounded-[14px] bg-white p-4 text-[16px] text-ink-2">{t.flow.noMatch}</p>
          )}
        </div>
        {rows.length > 0 && (
          <section className="mt-8" aria-labelledby="all-phone">
            <h2 id="all-phone" className="mb-1 text-[17px] font-semibold">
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
      {phone}
      <div className="max-md:hidden">
        {/* the questions and the picks sit on the tool band; the full list below is for reading */}
        <div className="band pt-10 pb-14">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[16px]">
            {context ? (
              <>
                <span aria-hidden="true" className={`h-3 w-3 rounded-[2px] ${context.good ? 'bg-tape' : 'bg-high'}`} />
                <span>{context.text}</span>
                <Link href={`${hrefFor(lang, '/')}${carry}`} className="link text-[15px]">
                  {t.flow.change}
                </Link>
              </>
            ) : (
              <Link href={hrefFor(lang, '/')} className="link">
                {t.flow.startHere}
              </Link>
            )}
          </div>

          <div className="mt-8 grid gap-5">
            <div>
              <p className="text-[15px] text-ink-2 mb-2">{t.home.useLabel}</p>
              <div className="seg" role="group" aria-label={t.home.useLabel}>
                {USE_CASES.map((u) => (
                  <button key={u} type="button" aria-pressed={flow.use === u} onClick={() => update({ use: u })}>
                    {t.use[u]}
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
                {BUDGET_STEPS_USD.map((b) => (
                  <button key={b} type="button" aria-pressed={flow.budget === b} onClick={() => update({ budget: b })}>
                    {t.home.budgetUpTo(`$${b.toLocaleString('en-US')}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <section className="mt-10" aria-label={t.home.picksTitle(size)}>
            {kinds.length === 0 && <p className="py-8 text-[17px] text-ink-2 border-t border-line">{t.flow.noMatch}</p>}
            {kinds.map((k) => (
              <PickRow
                key={k}
                t={t}
                lang={lang}
                kind={k}
                tv={picks[k]!}
                useLabel={t.use[flow.use]}
                standStatus={fitOf(picks[k]!)}
                chooseHref={chooseHref(picks[k]!)}
              />
            ))}
          </section>
        </div>

        {ranked.length > 0 && (
          <section className="mt-16" aria-labelledby="all-title">
            <h2 id="all-title" className="cond text-[32px] md:text-[40px] font-[800] leading-none">
              {tvs.some((tv) => tv.size !== size) ? t.sizePage.allTitleNear(size, ranked.length) : t.sizePage.allTitle(size, ranked.length)}
            </h2>
            <p className="mt-2 text-[15px] text-ink-3 max-w-[70ch]">{t.scores.method}</p>
            <ul className="mt-6 border-t-2 border-ink">
              {ranked.map((tv) => {
                const fit = fitOf(tv);
                return (
                  <li
                    key={tv.slug}
                    className="grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_5rem_8rem_9rem] items-center gap-x-6 gap-y-2 py-3.5 border-b border-line"
                  >
                    <div className="min-w-0">
                      <Link href={chooseHref(tv)} className="font-semibold text-[17px] no-underline hover:underline underline-offset-4">
                        {tv.name}
                      </Link>
                      <span className="block text-[14px] text-ink-3">
                        {t.pick.meta(tv.panel, tv.year)}
                        {fit && fit !== 'unknown' && (
                          <span className="ml-2 inline-flex items-center gap-1.5 text-ink-2">
                            <span aria-hidden="true" className={`h-2 w-2 rounded-[2px] ${FIT_DOT[fit]}`} />
                            {t.stand.badge[fit]}
                          </span>
                        )}
                      </span>
                    </div>
                    <span className="hidden md:block text-right cond num text-[24px] font-[800]">{tv.score.toFixed(1)}</span>
                    <span className="text-right">
                      <span className="block cond num text-[24px] font-[800] leading-none">{formatUsd(tv.priceCents)}</span>
                      <span className="text-[13px] text-ink-3">{tv.priceIsMsrp ? t.model.msrp : tv.retailer}</span>
                    </span>
                    <Link href={chooseHref(tv)} className="hidden md:inline-flex btn btn-quiet !min-h-[40px] justify-self-end">
                      {t.flow.choose}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
