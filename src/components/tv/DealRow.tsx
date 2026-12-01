import Link from 'next/link';
import type { Copy, Lang } from '@/lib/i18n/copy';
import type { TVListing } from '@/lib/catalog/listings';
import { formatUsd } from '@/lib/pricing/stats';
import { tvModelPath } from '@/lib/i18n/paths';
import { Sparkline, VerdictTag } from './PriceBits';

export function DealList({ t, lang, items }: { t: Copy; lang: Lang; items: TVListing[] }) {
  return (
    <ul className="border-t border-line">
      {items.map((l) => (
        <li key={l.slug} className="border-b border-line">
          <Link
            href={tvModelPath(lang, l.sizeInches, l.familySlug)}
            className="grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_9rem_8rem_10rem] items-center gap-x-6 gap-y-1 py-4 no-underline group"
          >
            <span className="min-w-0">
              <span className="block font-semibold text-[17px] group-hover:underline underline-offset-4">
                {l.family.name} <span className="num">{l.sizeInches}&quot;</span>
              </span>
              <span className="block text-[14px] text-ink-3">
                {[l.bestOffer ? t.price.at(l.bestOffer.retailerName) : null, l.stats ? t.price.low90(formatUsd(l.stats.low90Cents)) : null]
                  .filter(Boolean)
                  .join(lang === 'zh' ? '，' : ', ')}
              </span>
            </span>
            <span className="hidden md:block">
              <Sparkline points={l.history.slice(-90).map((p) => p.cents)} width={132} height={34} />
            </span>
            <span className="hidden md:block">
              <VerdictTag t={t} verdict={l.stats?.verdict ?? null} vsAvg90={l.stats?.vsAvg90 ?? null} />
            </span>
            <span className="text-right">
              <span className="block cond num text-[28px] font-[820] leading-none">{formatUsd(l.priceCents)}</span>
              {l.stats && l.stats.avg90Cents > (l.priceCents ?? 0) && (
                <span className="block text-[13px] text-deal font-semibold num">
                  −{formatUsd(l.stats.avg90Cents - (l.priceCents ?? 0))}
                </span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
