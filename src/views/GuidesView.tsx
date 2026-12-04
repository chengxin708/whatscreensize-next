import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdSlot } from '@/components/ads/AdSlot';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { getGuide, listGuides } from '@/lib/guides';
import { JsonLd } from '@/components/seo/JsonLd';
import { articleJsonLd, breadcrumbJsonLd } from '@/lib/structured';

export function GuidesView({ lang }: { lang: Lang }) {
  const t = copyFor(lang);
  const guides = listGuides(lang);
  const groups: Array<[string, typeof guides]> = [
    [t.guides.tvGroup, guides.filter((g) => g.topic === 'tv')],
    [t.guides.monitorGroup, guides.filter((g) => g.topic === 'monitor')],
  ];
  return (
    <section className="pt-10 md:pt-14">
      <h1 className="cond text-[44px] md:text-[72px] font-[820] leading-[0.98]">{t.guides.title}</h1>
      <p className="mt-4 max-w-[60ch] text-[18px] text-ink-2">{t.guides.lede}</p>
      {lang === 'zh' && guides.some((g) => g.contentLang === 'en') && (
        <p className="mt-2 text-[15px] text-ink-3">标注“英文”的几篇还在翻译中。</p>
      )}
      {groups.map(([label, items]) => (
        <div key={label} className="mt-12">
          <h2 className="cond text-[28px] font-[800]">{label}</h2>
          <ul className="mt-4 border-t border-line">
            {items.map((g) => (
              <li key={g.slug} className="border-b border-line">
                <Link href={hrefFor(lang, `/guides/${g.slug}`)} className="grid gap-1 md:grid-cols-[minmax(0,1fr)_7rem] py-5 no-underline group">
                  <span lang={g.contentLang === 'zh' ? 'zh-CN' : 'en'}>
                    <span className="block font-semibold text-[19px] group-hover:underline underline-offset-4">
                      {g.title}
                      {lang === 'zh' && g.contentLang === 'en' && <span className="ml-2 text-[13px] font-normal text-ink-3">英文</span>}
                    </span>
                    <span className="block mt-1 text-[15px] text-ink-2 max-w-[70ch]">{g.description}</span>
                  </span>
                  <span className="text-[14px] text-ink-3 md:text-right">{t.guides.minutes(g.minutes)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export function GuideView({ lang, slug }: { lang: Lang; slug: string }) {
  const t = copyFor(lang);
  const g = getGuide(slug, lang);
  if (!g) notFound();
  return (
    <article className="pt-8">
      <JsonLd
        data={[
          articleJsonLd({ title: g.title, description: g.description, path: hrefFor(lang, `/guides/${slug}`), modified: g.modified, published: g.published, lang: g.contentLang }),
          breadcrumbJsonLd([
            { name: t.guides.title, path: hrefFor(lang, '/guides') },
            { name: g.title, path: hrefFor(lang, `/guides/${slug}`) },
          ]),
        ]}
      />
      <p className="text-[15px] text-ink-3">
        <Link href={hrefFor(lang, '/guides')} className="hover:text-ink">{t.guides.back}</Link>
        <span aria-hidden="true" className="mx-2">/</span>
        {t.guides.minutes(g.minutes)}
        <span aria-hidden="true" className="mx-2">·</span>
        <time dateTime={g.modified}>{t.guides.updated(g.modified)}</time>
      </p>
      <div className="mt-6 prose-guide" lang={g.contentLang === 'zh' ? 'zh-CN' : 'en'} dangerouslySetInnerHTML={{ __html: g.html }} />
      <AdSlot lang={lang} placement="guide" className="mt-12 max-w-[68ch]" />
    </article>
  );
}

export function guideParams() {
  return listGuides().map((g) => ({ slug: g.slug }));
}


