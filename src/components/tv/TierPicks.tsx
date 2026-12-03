import Link from 'next/link';
import type { Copy, Lang } from '@/lib/i18n/copy';
import type { CompactTV, TierPick, TvTier } from '@/lib/reco/recommend';
import { brightnessMeasured } from '@/lib/reco/scoring';
import { prosAndCons } from '@/lib/reco/reasons';
import type { FitStatus } from '@/lib/reco/standFit';
import { PriceBlock, ProsCons } from './PriceBits';

const FIT_DOT: Record<Exclude<FitStatus, 'unknown'>, string> = { fits: 'bg-deal', tight: 'bg-tape', no: 'bg-high' };

/**
 * One tier of picks: what the tier is on the left, its mainstream models side by side.
 * Top is OLED and RGB, mid is Mini-LED, basic is regular 4K.
 */
export function TierSection({
  t,
  lang,
  tier,
  picks,
  useLabel,
  fitOf,
  hrefOf,
}: {
  t: Copy;
  lang: Lang;
  tier: TvTier;
  picks: Array<TierPick<CompactTV>>;
  useLabel: string;
  /** set when the visitor told us their stand width */
  fitOf: (tv: CompactTV) => FitStatus | null;
  /** step ③ link, carrying the visitor's answers */
  hrefOf: (tv: CompactTV) => string;
}) {
  const id = `tier-${tier}`;
  return (
    <section aria-labelledby={id} className="grid gap-x-8 gap-y-5 border-t border-line py-7 md:grid-cols-[13rem_minmax(0,1fr)]">
      <header>
        <h2 id={id} className="flex items-start gap-2 text-[19px] font-semibold leading-snug">
          {tier === 'top' && <span aria-hidden="true" className="mt-[7px] h-3 w-3 shrink-0 rounded-[2px] bg-tape" />}
          {t.tiers.title[tier]}
        </h2>
        <p className="mt-2 text-[14px] text-ink-3">{t.tiers.why[tier]}</p>
      </header>

      <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
        {picks.map(({ tv, kind }) => {
          const { pros, cons } = prosAndCons(tv.specs, tv.scores, lang, 2);
          const fit = fitOf(tv);
          const href = hrefOf(tv);
          return (
            <article key={tv.slug} className="flex min-w-0 flex-col">
              <p>
                <span className="rounded-full bg-ink px-2.5 py-0.5 text-[13px] font-bold text-white">{t.tiers.kind[kind]}</span>
              </p>
              {tv.image && (
                <figure className="m-0 mt-3">
                  <img src={tv.image.src} alt={tv.name} loading="lazy" className="h-[96px] w-auto max-w-full object-contain" />
                  <figcaption className="sr-only">{lang === 'zh' ? `图片：${tv.image.credit}` : `Image: ${tv.image.credit}`}</figcaption>
                </figure>
              )}
              <h3 className="cond mt-3 text-[26px] font-[780] leading-[1.05]">
                <Link href={href} className="no-underline decoration-2 underline-offset-4 hover:underline">
                  {tv.name}
                </Link>
              </h3>
              <p className="mt-1.5 text-[14px] text-ink-2">{t.pick.meta(tv.panel, tv.year)}</p>
              <p className="num mt-0.5 text-[14px] text-ink-2">
                {!brightnessMeasured(tv.specs) && <span className="mr-0.5 text-ink-3">≈</span>}
                {t.pick.scoreFor(useLabel, tv.score.toFixed(1))}
              </p>
              <div className="mt-3">
                <ProsCons t={t} pros={pros.map((r) => r.text)} cons={cons.slice(0, 1).map((r) => r.text)} />
              </div>
              {fit && fit !== 'unknown' && (
                <p className="mt-3 flex items-center gap-2 text-[14px] font-semibold">
                  <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-[2px] ${FIT_DOT[fit]}`} />
                  {t.stand.badge[fit]}
                </p>
              )}
              <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-4">
                <PriceBlock
                  t={t}
                  p={{
                    priceCents: tv.priceCents,
                    priceIsMsrp: tv.priceIsMsrp,
                    listPriceCents: tv.listPriceCents,
                    retailer: tv.retailer,
                    verdict: tv.verdict,
                    vsAvg90: tv.vsAvg90,
                    spark: tv.spark,
                    stores: tv.stores,
                  }}
                />
                <Link href={href} className="btn">
                  {t.flow.choose}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
