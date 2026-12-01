import Link from 'next/link';
import type { Copy, Lang } from '@/lib/i18n/copy';
import type { CompactTV, Ranked } from '@/lib/reco/recommend';
import { prosAndCons } from '@/lib/reco/reasons';
import { tvModelPath } from '@/lib/i18n/paths';
import { PriceBlock, ProsCons } from './PriceBits';
import type { FitStatus } from '@/lib/reco/standFit';

export type PickKind = 'best' | 'value' | 'budget';

export function PickRow({
  t,
  lang,
  kind,
  tv,
  useLabel,
  standStatus,
  preview,
}: {
  t: Copy;
  lang: Lang;
  kind: PickKind;
  tv: Ranked<CompactTV>;
  useLabel: string;
  /** set when the visitor told us their stand width */
  standStatus?: FitStatus | null;
  /** "See it on my stand" toggle (home page only) */
  preview?: { active: boolean; onClick: () => void } | null;
}) {
  const { pros, cons } = prosAndCons(tv.specs, tv.scores, lang, 2);
  const why = kind === 'best' ? t.pick.bestWhy : kind === 'value' ? t.pick.valueWhy : t.pick.budgetWhy;
  const label = t.pick[kind];
  const detailHref = tvModelPath(lang, tv.size, tv.familySlug);

  return (
    <article className="grid gap-5 py-7 border-t border-line md:grid-cols-[11rem_minmax(0,1fr)_15rem] md:gap-8">
      <header>
        <h3 className="flex items-center gap-2 text-[17px] font-semibold">
          {kind === 'best' && <span aria-hidden="true" className="h-3 w-3 bg-tape rounded-[2px]" />}
          {label}
        </h3>
        <p className="mt-1 text-[14px] text-ink-3">{why}</p>
      </header>

      <div className="min-w-0">
        {tv.image && (
          <figure className="mb-3 m-0">
            <img src={tv.image.src} alt={tv.name} loading="lazy" className="h-[120px] w-auto max-w-full object-contain" />
            <figcaption className="sr-only">{lang === 'zh' ? `图片：${tv.image.credit}` : `Image: ${tv.image.credit}`}</figcaption>
          </figure>
        )}
        <h4 className="cond text-[30px] md:text-[34px] font-[780] leading-[1.05]">
          <Link href={detailHref} className="no-underline hover:underline decoration-2 underline-offset-4">
            {tv.name}
          </Link>
        </h4>
        <p className="mt-1.5 text-[15px] text-ink-2">{t.pick.meta(tv.panel, tv.year)}</p>
        <p className="mt-0.5 text-[15px] text-ink-2 num">{t.pick.scoreFor(useLabel, tv.score.toFixed(1))}</p>
        <div className="mt-4">
          <ProsCons t={t} pros={pros.map((r) => r.text)} cons={cons.slice(0, 1).map((r) => r.text)} />
        </div>
      </div>

      <div className="flex flex-col gap-4">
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
          }}
        />
        {standStatus && standStatus !== 'unknown' && (
          <p className="flex items-center gap-2 text-[14px] font-semibold">
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-[2px] ${standStatus === 'no' ? 'bg-high' : standStatus === 'tight' ? 'bg-tape' : 'bg-deal'}`}
            />
            {t.stand.badge[standStatus]}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {tv.url && tv.retailer && (
            <a href={tv.url} target="_blank" rel="sponsored nofollow noopener" className="btn">
              {t.price.viewAt(tv.retailer)}
            </a>
          )}
          <Link href={detailHref} className="btn btn-quiet">
            {t.pick.details}
          </Link>
          {preview && (
            <button type="button" className="btn btn-quiet" aria-pressed={preview.active} onClick={preview.onClick}>
              {preview.active ? t.stand.previewing : t.stand.preview}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
