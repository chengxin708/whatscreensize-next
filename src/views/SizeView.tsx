import { notFound } from 'next/navigation';
import { SizeBrowser } from '@/components/tv/SizeBrowser';
import { SizeAsk } from '@/components/tv/SizeAsk';
import { StepBar } from '@/components/flow/StepBar';
import { SizeTabs } from '@/components/tv/SizeTabs';
import { RememberSize } from '@/components/site/RememberSize';
import { copyFor, formatCheckedAt, formatDistanceRange, monthLabel, type Lang } from '@/lib/i18n/copy';
import { availableSizes, listingsNearSize, pricesUpdatedAt } from '@/lib/catalog/data';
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
  // this size plus near sizes (98" on the 100" page); a near size's name carries its own size
  const items = listingsNearSize(size);
  if (!items.some((l) => l.sizeInches === size)) notFound();
  const otherSizes = [...new Set(items.map((l) => l.sizeInches))].filter((s) => s !== size).sort((a, b) => a - b);
  const range = idealDistanceRange(size);
  const checked = formatCheckedAt(pricesUpdatedAt(), lang);
  const compact = items.map(toCompact).map((c) => (c.size === size ? c : { ...c, name: `${c.name} (${c.size}")` }));
  const picks = picksFor(compact, 'everyday');
  const summary = sizeSummary(size, picks, lang);
  const faq = sizeFaq(size, picks, lang);
  // brands by how many TVs they have at this size, for the brand question
  const brandCount = new Map<string, number>();
  for (const c of compact) brandCount.set(c.brand, (brandCount.get(c.brand) ?? 0) + 1);
  const brands = [...brandCount.entries()].sort((a, b) => b[1] - a[1]).map(([b]) => b);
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
            ranked.map((l) => ({ name: `${l.family.name} ${l.sizeInches}"`, path: tvModelPath(lang, l.sizeInches, l.familySlug) })),
          ),
          faqJsonLd(faq),
        ]}
      />
      <RememberSize size={size} />
      <SizeAsk lang={lang} size={size} brands={brands}>
        <div className="band pt-px max-md:hidden">
          <StepBar lang={lang} step={2} size={size} />
          <section className="pt-8">
            <SizeTabs lang={lang} sizes={availableSizes(2).map((x) => x.size)} current={size} label={t.sizePage.sizesLabel} />
            <p className="mt-8 text-[15px] text-ink-3">
              {t.sizePage.month(monthLabel(lang))}
              {checked ? (lang === 'zh' ? `，${t.price.checked(checked)}` : `. ${t.price.checked(checked)}`) : ''}
            </p>
            <h1 className="mt-2 cond text-[44px] md:text-[72px] font-[820] leading-[0.98] max-w-[18ch]">{t.sizePage.title(size)}</h1>
            <p className="mt-4 max-w-[60ch] text-[18px] text-ink-2">
              {t.sizePage.lede(size, formatDistanceRange(range.min, range.max, lang))}
            </p>
            {summary && <p className="mt-4 max-w-[64ch] text-[18px]">{summary}</p>}
            {otherSizes.length > 0 && <p className="mt-3 max-w-[64ch] text-[15px] text-ink-3">{t.sizePage.alsoSizes(otherSizes)}</p>}
          </section>
        </div>

        <SizeBrowser lang={lang} size={size} tvs={compact} sizes={availableSizes(2).map((x) => x.size)} />

        <Faq title={t.faqTitle} items={faq} />
      </SizeAsk>
    </>
  );
}

export function sizeParams() {
  return availableSizes().map((s) => ({ size: String(s.size) }));
}
