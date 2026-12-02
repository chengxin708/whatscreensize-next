'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { TierSection } from './TierPicks';
import { copyFor, formatDistance, formatLength, type Lang } from '@/lib/i18n/copy';
import { hrefFor, tvModelPath } from '@/lib/i18n/paths';
import { TvBar } from '@/components/phone/FlowBars';
import { FilterBar, RankList, UseChips, type RankRow } from '@/components/phone/RankList';
import { sizeFit } from '@/lib/calculators';
import { flowQuery } from '@/lib/flow';
import { useTvFlow } from '@/lib/useFlow';
import { formatUsd } from '@/lib/pricing/stats';
import { BUDGET_STEPS_USD, TV_TIERS, rankFor, tierPicksFor, type CompactTV, type TvTier } from '@/lib/reco/recommend';
import { USE_CASES, brightnessMeasured } from '@/lib/reco/scoring';
import { standFit, type FitStatus } from '@/lib/reco/standFit';

const FIT_DOT: Record<FitStatus, string> = { fits: 'bg-deal', tight: 'bg-tape', no: 'bg-high', unknown: '' };

const TIER_TAG: Record<TvTier, 'best' | 'value' | 'budget'> = { top: 'best', mid: 'value', basic: 'budget' };

/** Step ②: pick a model at this size: filters, the picks in three tiers, and every TV, each leading to step ③. */
export function SizeBrowser({
  lang,
  size,
  tvs,
  summary,
}: {
  lang: Lang;
  size: number;
  tvs: CompactTV[];
  /** the everyday picks at today's prices as a sentence: on desktop it follows the picks it describes */
  summary?: string | null;
}) {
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

  // OLED and RGB first, Mini-LED second, regular 4K third; up to two mainstream models in each
  const tiers = useMemo(() => tierPicksFor(pool, flow.use, budgetCents), [pool, flow.use, budgetCents]);
  const picked = TV_TIERS.flatMap((tier) => tiers[tier].map((p) => ({ ...p, tier })));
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

  // phones, screen two: one ranked list, the picks first in tier order, re-ranked as soon as the use changes
  const pickOf = new Map(picked.map((p) => [p.tv.slug, p]));
  const ordered = [...picked.map((p) => p.tv), ...ranked.filter((tv) => !pickOf.has(tv.slug))];
  const rows: RankRow[] = ordered.map((tv) => {
    const fit = fitOf(tv);
    return {
      key: tv.slug,
      href: chooseHref(tv),
      name: tv.name,
      meta: t.cam.meta(tv.panel, tv.year),
      note: fit === 'no' ? { text: t.stand.badge.no, tone: 'bad' } : fit === 'tight' ? { text: t.stand.badge.tight, tone: 'warn' } : null,
      score: tv.score,
      estimated: !brightnessMeasured(tv.specs),
      priceCents: tv.priceCents,
      priceSub: tv.priceIsMsrp ? t.model.msrp : (tv.retailer ?? ''),
      pick: pickOf.has(tv.slug) ? TIER_TAG[pickOf.get(tv.slug)!.tier] : undefined,
      pickLabel: pickOf.has(tv.slug) ? t.tiers.tag[pickOf.get(tv.slug)!.kind] : undefined,
    };
  });
  const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
  const count = t.cam.countTv(rows.length);
  const phone = (
    <div className="app-mode bleed lg:hidden">
      <p role="heading" aria-level={1} className="sr-only">
        {t.sizePage.title(size)}
      </p>
      <div className="sticky top-0 z-20 border-b border-line bg-[var(--color-panel)]">
        <TvBar lang={lang} step={2} size={size} />
        <UseChips
          label={t.cam.uses}
          uses={USE_CASES.map((u) => ({ id: u, label: t.use[u] }))}
          current={flow.use}
          onSelect={(u) => update({ use: u })}
        />
        <FilterBar
          buttons={[t.cam.budgetBtn(flow.budget ? `≤ ${usd(flow.budget)}` : t.cam.any), t.cam.brandBtn(brand ?? t.cam.all)]}
          count={count}
          sheetLabel={t.cam.filters}
          closeLabel={t.app.close}
          doneLabel={t.cam.show(count)}
          groups={[
            {
              title: t.home.budgetLabel,
              options: [
                { key: 'any', label: t.cam.any, on: flow.budget === null, select: () => update({ budget: null }) },
                ...BUDGET_STEPS_USD.map((b) => ({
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
        empty={t.flow.noMatch}
        scoreLabel={t.cam.scoreLabel}
        estLabel={t.scores.estimated}
        label={t.sizePage.title(size)}
      />
      {rows.some((r) => r.estimated) && <p className="px-4 py-3 text-[13px] leading-snug text-ink-3">{t.scores.estNote}</p>}
    </div>
  );

  return (
    <div>
      {phone}
      <div className="max-lg:hidden">
        {/* the questions and the picks sit on the tool band; the full list below is for reading */}
        <div className="band pt-6 pb-14">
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

          {/* what you watch and what you can spend share a row, so the picks start on the first screen */}
          <div className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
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
              <p className="text-[15px] text-ink-2 mb-2">{t.home.budgetMax}</p>
              <div className="seg" role="group" aria-label={t.home.budgetLabel}>
                <button type="button" aria-pressed={flow.budget === null} onClick={() => update({ budget: null })}>
                  {t.home.budgetAny}
                </button>
                {BUDGET_STEPS_USD.map((b) => (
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

          <section className="mt-8" aria-label={t.home.picksTitle(size)}>
            {picked.length === 0 && <p className="py-8 text-[17px] text-ink-2 border-t border-line max-w-[62ch]">{t.flow.noMatch}</p>}
            {TV_TIERS.filter((tier) => tiers[tier].length > 0).map((tier) => (
              <TierSection
                key={tier}
                t={t}
                lang={lang}
                tier={tier}
                picks={tiers[tier]}
                useLabel={t.use[flow.use]}
                fitOf={fitOf}
                hrefOf={chooseHref}
              />
            ))}
          </section>
          {summary && <p className="mt-8 max-w-[70ch] border-t border-line pt-6 text-[16px] text-ink-2">{summary}</p>}
        </div>

        {ranked.length > 0 && (
          <section className="mt-16" aria-labelledby="all-title">
            <h2 id="all-title" className="cond text-[32px] md:text-[40px] font-[800] leading-none">
              {tvs.some((tv) => tv.size !== size) ? t.sizePage.allTitleNear(size, ranked.length) : t.sizePage.allTitle(size, ranked.length)}
            </h2>
            <p className="mt-2 text-[15px] text-ink-3 max-w-[70ch]">
              {t.scores.method}
              {ranked.some((tv) => !brightnessMeasured(tv.specs)) && ` ${t.scores.estNote}`}
            </p>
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
                    <span className="hidden md:block text-right cond num text-[24px] font-[800]">
                      {!brightnessMeasured(tv.specs) && (
                        <span aria-label={t.scores.estimated(tv.score.toFixed(1))} className="mr-1 text-[16px] font-semibold text-ink-3">
                          ≈
                        </span>
                      )}
                      {tv.score.toFixed(1)}
                    </span>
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
