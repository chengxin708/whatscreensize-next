import Link from 'next/link';
import type { Copy, Lang } from '@/lib/i18n/copy';
import type { TVListing } from '@/lib/catalog/listings';
import { formatUsd } from '@/lib/pricing/stats';
import { tvModelPath } from '@/lib/i18n/paths';
import { overallScore } from '@/lib/reco/scoring';
import { Sparkline, VerdictTag } from './PriceBits';

/** Every TV at one size, ranked by the all-round score. */
export function SizeTable({ t, lang, items }: { t: Copy; lang: Lang; items: TVListing[] }) {
  const rows = items
    .map((l) => ({ l, score: overallScore(l.scores, 'everyday') }))
    .sort((a, b) => b.score - a.score || (a.l.priceCents ?? Infinity) - (b.l.priceCents ?? Infinity));
  return (
    <table className="w-full text-left border-collapse">
      <thead>
        <tr className="border-b-2 border-ink text-[14px] text-ink-2">
          <th scope="col" className="py-2 pr-4 font-medium">{t.sizePage.colTv}</th>
          <th scope="col" className="py-2 pr-4 font-medium text-right">{t.sizePage.colScore}</th>
          <th scope="col" className="py-2 pr-4 font-medium hidden md:table-cell">{t.sizePage.colTrend}</th>
          <th scope="col" className="py-2 font-medium text-right">{t.sizePage.colPrice}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ l, score }) => (
          <tr key={l.slug} className="border-b border-line align-middle">
            <th scope="row" className="py-3.5 pr-4 font-normal">
              <Link href={tvModelPath(lang, l.sizeInches, l.familySlug)} className="font-semibold text-[17px] no-underline hover:underline underline-offset-4">
                {l.family.name}
              </Link>
              <span className="block text-[14px] text-ink-3">{t.pick.meta(l.family.panel, l.family.year)}</span>
            </th>
            <td className="py-3.5 pr-4 text-right">
              <span className="cond num text-[24px] font-[800]">{score.toFixed(1)}</span>
            </td>
            <td className="py-3.5 pr-4 hidden md:table-cell">
              <div className="flex items-center gap-3">
                <Sparkline points={l.history.slice(-90).map((p) => p.cents)} width={110} height={30} />
                <VerdictTag t={t} verdict={l.stats?.verdict ?? null} vsAvg90={l.stats?.vsAvg90 ?? null} />
              </div>
            </td>
            <td className="py-3.5 text-right">
              <span className="cond num text-[24px] font-[800] leading-none block">{formatUsd(l.priceCents)}</span>
              <span className="text-[13px] text-ink-3">
                {l.priceIsMsrp ? t.model.msrp : l.bestOffer?.retailerName}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
