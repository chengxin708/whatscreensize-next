import Link from 'next/link';
import { SizeStrip } from '@/components/tv/SizeStrip';
import { copyFor, formatDistanceRange, type Lang } from '@/lib/i18n/copy';
import { tvModelPath, tvSizePath } from '@/lib/i18n/paths';
import { availableSizes, listingsForSize } from '@/lib/catalog/data';
import { idealDistanceRange } from '@/lib/calculators';
import { picksFor, toCompact } from '@/lib/reco/recommend';
import { formatUsd } from '@/lib/pricing/stats';

export function TvIndexView({ lang }: { lang: Lang }) {
  const t = copyFor(lang);
  const sizes = availableSizes(2);
  return (
    <>
      <section className="pt-10 md:pt-14">
        <h1 className="cond text-[44px] md:text-[72px] font-[820] leading-[0.98]">{lang === 'zh' ? '按尺寸选电视' : 'TVs by size'}</h1>
        <p className="mt-4 max-w-[60ch] text-[18px] text-ink-2">{t.home.sizesLede}</p>
        <div className="mt-10">
          <SizeStrip sizes={sizes} hrefFor={(s) => tvSizePath(lang, s)} countLabel={(n) => (lang === 'zh' ? `${n} 台` : `${n} TVs`)} />
        </div>
      </section>

      <section className="mt-16">
        <ul className="border-t border-line">
          {sizes.map(({ size }) => {
            const p = picksFor(listingsForSize(size).map(toCompact), 'everyday');
            const r = idealDistanceRange(size);
            return (
              <li key={size} className="grid gap-4 py-6 border-b border-line md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1fr)]">
                <div>
                  <Link href={tvSizePath(lang, size)} className="cond num text-[44px] font-[820] leading-none no-underline hover:underline">
                    {size}&quot;
                  </Link>
                  <p className="text-[14px] text-ink-3 mt-1">{formatDistanceRange(r.min, r.max, lang)}</p>
                </div>
                {(['best', 'value'] as const).map((k) =>
                  p[k] ? (
                    <div key={k}>
                      <p className="text-[14px] text-ink-3">{t.pick[k]}</p>
                      <Link href={tvModelPath(lang, size, p[k]!.familySlug)} className="font-semibold text-[18px] no-underline hover:underline underline-offset-4">
                        {p[k]!.name}
                      </Link>
                      <p className="num text-[15px] text-ink-2">{formatUsd(p[k]!.priceCents)}</p>
                    </div>
                  ) : (
                    <div key={k} />
                  )
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
