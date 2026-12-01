import Link from 'next/link';
import type { Copy, Lang } from '@/lib/i18n/copy';
import type { CompactTV, Ranked } from '@/lib/reco/recommend';
import { prosAndCons } from '@/lib/reco/reasons';
import { tvModelPath } from '@/lib/i18n/paths';
import { PriceBlock, ProsCons } from './PriceBits';

export type PickKind = 'best' | 'value' | 'budget';

export function PickRow({
  t,
  lang,
  kind,
  tv,
  useLabel,
}: {
  t: Copy;
  lang: Lang;
  kind: PickKind;
  tv: Ranked<CompactTV>;
  useLabel: string;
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
        <div className="flex flex-wrap gap-2">
          {tv.url && tv.retailer && (
            <a href={tv.url} target="_blank" rel="sponsored nofollow noopener" className="btn">
              {t.price.viewAt(tv.retailer)}
            </a>
          )}
          <Link href={detailHref} className="btn btn-quiet">
            {t.pick.details}
          </Link>
        </div>
      </div>
    </article>
  );
}
