import Link from 'next/link';
import { HomeCalculator } from '@/components/home/HomeCalculator';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { availableSizes } from '@/lib/catalog/data';
import { listGuides } from '@/lib/guides';
import { Faq } from '@/components/seo/Faq';
import { JsonLd } from '@/components/seo/JsonLd';
import { homeFaq } from '@/lib/faq';
import { calculatorJsonLd, faqJsonLd, organizationJsonLd, websiteJsonLd } from '@/lib/structured';

export function HomeView({ lang }: { lang: Lang }) {
  const t = copyFor(lang);
  const sizes = availableSizes();
  const sizeNums = sizes.map((s) => s.size);
  const guides = listGuides(lang).slice(0, 4);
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
      <HomeCalculator lang={lang} sizes={sizeNums} />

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
                <span className="block font-semibold text-[18px] group-hover:underline underline-offset-4" lang={g.contentLang === 'zh' ? 'zh-CN' : 'en'}>{g.title}</span>
                <span className="block mt-1 text-[15px] text-ink-2 line-clamp-2" lang={g.contentLang === 'zh' ? 'zh-CN' : 'en'}>{g.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
