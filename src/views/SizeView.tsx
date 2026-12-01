import { notFound } from 'next/navigation';
import { PicksPanel } from '@/components/tv/PicksPanel';
import { SizeTable } from '@/components/tv/SizeTable';
import { SizeTabs } from '@/components/tv/SizeTabs';
import { RememberSize } from '@/components/site/RememberSize';
import { SeatFit } from '@/components/tv/SeatFit';
import { copyFor, formatCheckedAt, formatDistanceRange, monthLabel, type Lang } from '@/lib/i18n/copy';
import { availableSizes, listingsForSize, pricesUpdatedAt } from '@/lib/catalog/data';
import { idealDistanceRange } from '@/lib/calculators';
import { picksFor, toCompact } from '@/lib/reco/recommend';
import { overallScore } from '@/lib/reco/scoring';
import { Faq } from '@/components/seo/Faq';
import { JsonLd } from '@/components/seo/JsonLd';
import { sizeFaq, sizeSummary } from '@/lib/faq';
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd } from '@/lib/structured';
import { hrefFor, tvModelPath, tvSizePath } from '@/lib/i18n/paths';
import Link from 'next/link';

export function SizeView({ lang, size }: { lang: Lang; size: number }) {
  const t = copyFor(lang);
  const items = listingsForSize(size);
  if (items.length === 0) notFound();
  const range = idealDistanceRange(size);
  const checked = formatCheckedAt(pricesUpdatedAt(), lang);
  const compact = items.map(toCompact);
  const picks = picksFor(compact, 'everyday');
  const summary = sizeSummary(size, picks, lang);
  const faq = sizeFaq(size, picks, lang);
  const ranked = [...items].sort((a, b) => overallScore(b.scores, 'everyday') - overallScore(a.scores, 'everyday'));

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: t.nav.home, path: hrefFor(lang, '/') },
            { name: t.sizePage.crumb(size), path: tvSizePath(lang, size) },
          ]),
          itemListJsonLd(
            t.sizePage.title(size),
            ranked.map((l) => ({ name: `${l.family.name} ${size}"`, path: tvModelPath(lang, size, l.familySlug) }))
          ),
          faqJsonLd(faq),
        ]}
      />
      <RememberSize size={size} />
      <section className="pt-8">
        <SizeTabs lang={lang} sizes={availableSizes(2).map((x) => x.size)} current={size} label={t.sizePage.sizesLabel} />
        <p className="mt-8 text-[15px] text-ink-3">
          {t.sizePage.month(monthLabel(lang))}
          {checked ? (lang === 'zh' ? `，${t.price.checked(checked)}` : `. ${t.price.checked(checked)}`) : ''}
        </p>
        <h1 className="mt-2 cond text-[44px] md:text-[72px] font-[820] leading-[0.98] max-w-[18ch]">{t.sizePage.title(size)}</h1>
        <p className="mt-4 max-w-[60ch] text-[18px] text-ink-2">{t.sizePage.lede(size, formatDistanceRange(range.min, range.max, lang))}</p>
        {summary && <p className="mt-4 max-w-[64ch] text-[18px]">{summary}</p>}
        <SeatFit lang={lang} size={size} />
        <p className="mt-4">
          <Link href={hrefFor(lang, '/')} className="link text-[16px]">
            {t.sizePage.notSure}
          </Link>
        </p>
      </section>

      <section className="mt-12" aria-label={t.home.picksTitle(size)}>
        <PicksPanel lang={lang} tvs={compact} />
      </section>

      <section className="mt-20" aria-labelledby="all-title">
        <h2 id="all-title" className="cond text-[32px] md:text-[40px] font-[800] leading-none">{t.sizePage.allTitle(size, items.length)}</h2>
        <p className="mt-2 text-[15px] text-ink-3 max-w-[70ch]">{t.scores.method}</p>
        <div className="mt-6">
          <SizeTable t={t} lang={lang} items={items} />
        </div>
      </section>

      <Faq title={t.faqTitle} items={faq} />


    </>
  );
}

export function sizeParams() {
  return availableSizes().map((s) => ({ size: String(s.size) }));
}
