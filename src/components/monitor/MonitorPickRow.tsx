import Link from 'next/link';
import type { Copy, Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { monitorProsCons, type RankedMonitor } from '@/lib/reco/monitorPicks';
import type { MonitorUse } from '@/lib/reco/monitorScoring';
import { PriceBlock, ProsCons } from '@/components/tv/PriceBits';
import type { PickKind } from '@/components/tv/PickRow';

export function MonitorPickRow({
  t,
  lang,
  kind,
  m,
  use,
  distanceCm,
}: {
  t: Copy;
  lang: Lang;
  kind: PickKind;
  m: RankedMonitor;
  use: MonitorUse;
  distanceCm: number;
}) {
  const { pros, cons } = monitorProsCons(m, distanceCm, use, lang);
  const why = kind === 'best' ? t.mon.bestWhy : kind === 'value' ? t.pick.valueWhy : t.pick.budgetWhy;
  const href = hrefFor(lang, `/monitor/${m.slug}`);
  return (
    <article className="grid gap-5 py-7 border-t border-line md:grid-cols-[11rem_minmax(0,1fr)_15rem] md:gap-8">
      <header>
        <h3 className="flex items-center gap-2 text-[17px] font-semibold">
          {kind === 'best' && <span aria-hidden="true" className="h-3 w-3 bg-tape rounded-[2px]" />}
          {kind === 'best' ? t.mon.best : t.pick[kind]}
        </h3>
        <p className="mt-1 text-[14px] text-ink-3">{why}</p>
      </header>
      <div className="min-w-0">
        <h4 className="cond text-[28px] md:text-[32px] font-[780] leading-[1.05]">
          <Link href={href} className="no-underline hover:underline decoration-2 underline-offset-4">
            {m.name}
          </Link>
        </h4>
        <p className="mt-1.5 text-[15px] text-ink-2 num">{t.mon.meta(m.size, m.resolution.replace('x', '×'), m.panel, m.refreshHz)}</p>
        <p className="mt-0.5 text-[15px] text-ink-2 num">{t.mon.scoreFor(t.mon.use[use], m.score.toFixed(1))}</p>
        <div className="mt-4">
          <ProsCons t={t} pros={pros.map((r) => r.text)} cons={cons.slice(0, 1).map((r) => r.text)} />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <PriceBlock
          t={t}
          p={{
            priceCents: m.priceCents,
            priceIsMsrp: m.priceIsMsrp,
            listPriceCents: m.listPriceCents,
            retailer: m.retailer,
            verdict: m.verdict,
            vsAvg90: m.vsAvg90,
            spark: m.spark,
          }}
        />
        <div className="flex flex-wrap gap-2">
          {m.url && m.retailer && (
            <a href={m.url} target="_blank" rel="sponsored nofollow noopener" className="btn">
              {t.price.viewAt(m.retailer)}
            </a>
          )}
          <Link href={href} className="btn btn-quiet">
            {t.pick.details}
          </Link>
        </div>
      </div>
    </article>
  );
}
