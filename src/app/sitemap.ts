import type { MetadataRoute } from 'next';
import { allListings, allMonitors, availableSizes, pricesUpdatedAt } from '@/lib/catalog/data';
import { guideUpdated, hasTranslation, listGuides } from '@/lib/guides';
import { DISTANCE_FEET, distanceSlug } from '@/lib/faq';
import { hrefFor } from '@/lib/i18n/paths';
import { absolute } from '@/lib/seo';
import { INFO_PAGES, INFO_UPDATED, PAGES_UPDATED } from '@/lib/i18n/info';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const priced = pricesUpdatedAt() ?? new Date();
  // pages whose words change only with the code: report when they last changed, not when the site was built
  const pagesUpdated = new Date(PAGES_UPDATED);
  const entry = (path: string, lastModified: Date, priority: number, bilingual = true): MetadataRoute.Sitemap[number] => ({
    url: absolute(hrefFor('en', path)),
    lastModified,
    priority,
    ...(bilingual ? { alternates: { languages: { en: absolute(hrefFor('en', path)), 'zh-CN': absolute(hrefFor('zh', path)) } } } : {}),
  });
  return [
    entry('/', priced, 1),
    entry('/tv-size', pagesUpdated, 0.8),
    entry('/monitor', pagesUpdated, 0.8),
    entry('/monitor/best', priced, 0.9),
    ...allMonitors().map((l) => entry(`/monitor/${l.m.slug}`, priced, 0.6)),
    entry('/guides', pagesUpdated, 0.5),
    ...INFO_PAGES.map((p) => entry(`/${p}`, new Date(INFO_UPDATED), 0.3)),
    ...availableSizes().map((s) => entry(`/tv/${s.size}`, priced, 0.9)),
    ...DISTANCE_FEET.map((ft) => entry(`/tv-size/${distanceSlug(ft)}`, pagesUpdated, 0.8)),
    ...allListings().map((l) => entry(`/tv/${l.sizeInches}/${l.familySlug}`, priced, 0.6)),
    // untranslated guides: the /zh copy points its canonical at the English page
    ...listGuides().map((g) => {
      const updated = guideUpdated(g.slug);
      return entry(`/guides/${g.slug}`, updated ? new Date(updated) : pagesUpdated, 0.5, hasTranslation(g.slug));
    }),
  ];
}
