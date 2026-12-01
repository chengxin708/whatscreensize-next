import Link from 'next/link';
import { HomeCalculator } from '@/components/home/HomeCalculator';
import { DealList } from '@/components/tv/DealRow';
import { SizeStrip } from '@/components/tv/SizeStrip';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor, tvSizePath } from '@/lib/i18n/paths';
import { availableSizes, deals, listingsForSize } from '@/lib/catalog/data';
import { listGuides } from '@/lib/guides';
import { DEFAULT_DISTANCE_M, tvSizeGuide } from '@/lib/calculators';
import { toCompact } from '@/lib/reco/recommend';
import { Faq } from '@/components/seo/Faq';
import { JsonLd } from '@/components/seo/JsonLd';
import { homeFaq } from '@/lib/faq';
import { calculatorJsonLd, faqJsonLd, organizationJsonLd, websiteJsonLd } from '@/lib/structured';

export function HomeView({ lang }: { lang: Lang }) {
  const t = copyFor(lang);
  const sizes = availableSizes();
  const sizeNums = sizes.map((s) => s.size);
  const wanted = tvSizeGuide(DEFAULT_DISTANCE_M).recommended;
  const initialSize = sizeNums.length ? sizeNums.reduce((p, c) => (Math.abs(c - wanted) < Math.abs(p - wanted) ? c : p)) : wanted;
  const dealItems = deals(6);
  const guides = listGuides().slice(0, 4);
  const MAIN_SIZES = [43, 50, 55, 65, 75, 85, 98];
  const stripSizes = sizes.filter((s) => MAIN_SIZES.includes(s.size));
  const faq = homeFaq(lang);

  return (
    <>
      <JsonLd
        data={[
          websiteJsonLd(lang),
          organizationJsonLd(),
          calculatorJsonLd(lang === 'zh' ? '电视尺寸计算器' : 'TV size calculator', hrefFor(lang, '/'), t.home.lede),
          faqJsonLd(faq),
        ]}
      />
      <HomeCalculator lang={lang} sizes={sizeNums} initial={{ size: initialSize, tvs: listingsForSize(initialSize).map(toCompact) }} />

      <section aria-labelledby="deals-title" className="mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="deals-title" className="cond text-[36px] md:text-[48px] font-[800] leading-none">{t.home.dealsTitle}</h2>
            <p className="mt-2 text-[17px] text-ink-2 max-w-[56ch]">{t.home.dealsLede}</p>
          </div>
          {dealItems.length > 0 && (
            <Link href={hrefFor(lang, '/deals')} className="link text-[16px]">
              {t.nav.deals}
            </Link>
          )}
        </div>
        <div className="mt-6">
          {dealItems.length > 0 ? <DealList t={t} lang={lang} items={dealItems} /> : <p className="py-6 text-ink-2 border-t border-line">{t.home.dealsEmpty}</p>}
        </div>
      </section>

      {stripSizes.length > 0 && (
        <section aria-labelledby="sizes-title" className="mt-24">
          <h2 id="sizes-title" className="cond text-[36px] md:text-[48px] font-[800] leading-none">{t.home.sizesTitle}</h2>
          <p className="mt-2 text-[17px] text-ink-2 max-w-[56ch]">{t.home.sizesLede}</p>
          <div className="mt-8">
            <SizeStrip sizes={stripSizes} hrefFor={(s) => tvSizePath(lang, s)} countLabel={(n) => (lang === 'zh' ? `${n} 台` : `${n} TVs`)} />
          </div>
        </section>
      )}

      <Faq title={t.faqTitle} items={faq} />
      <p className="mt-6">
        <Link href={hrefFor(lang, '/tv-size')} className="link text-[17px]">
          {t.distance.hubTitle}
        </Link>
      </p>

      <section aria-labelledby="guides-title" className="mt-24">
        <h2 id="guides-title" className="cond text-[36px] md:text-[48px] font-[800] leading-none">{t.home.guidesTitle}</h2>
        <ul className="mt-6 grid md:grid-cols-2 gap-x-10 border-t border-line">
          {guides.map((g) => (
            <li key={g.slug} className="border-b border-line">
              <Link href={hrefFor(lang, `/guides/${g.slug}`)} className="block py-5 no-underline group">
                <span className="block font-semibold text-[18px] group-hover:underline underline-offset-4" lang="en">{g.title}</span>
                <span className="block mt-1 text-[15px] text-ink-2 line-clamp-2" lang="en">{g.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
