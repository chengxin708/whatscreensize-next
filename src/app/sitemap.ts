import type { MetadataRoute } from 'next';
import { allListings, availableSizes, pricesUpdatedAt } from '@/lib/catalog/data';
import { listGuides } from '@/lib/guides';
import { DISTANCE_FEET, distanceSlug } from '@/lib/faq';
import { hrefFor } from '@/lib/i18n/paths';
import { absolute } from '@/lib/seo';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const priced = pricesUpdatedAt() ?? new Date();
  const built = new Date();
  const entry = (path: string, lastModified: Date, priority: number, bilingual = true): MetadataRoute.Sitemap[number] => ({
    url: absolute(hrefFor('en', path)),
    lastModified,
    priority,
    ...(bilingual ? { alternates: { languages: { en: absolute(hrefFor('en', path)), 'zh-CN': absolute(hrefFor('zh', path)) } } } : {}),
  });
  return [
    entry('/', priced, 1),
    entry('/tv', priced, 0.8),
    entry('/tv-size', built, 0.8),
    entry('/deals', priced, 0.7),
    entry('/monitor', built, 0.7),
    entry('/guides', built, 0.5),
    ...availableSizes().map((s) => entry(`/tv/${s.size}`, priced, 0.9)),
    ...DISTANCE_FEET.map((ft) => entry(`/tv-size/${distanceSlug(ft)}`, built, 0.8)),
    ...allListings().map((l) => entry(`/tv/${l.sizeInches}/${l.familySlug}`, priced, 0.6)),
    // guides are English only; the /zh copies point their canonical here
    ...listGuides().map((g) => entry(`/guides/${g.slug}`, built, 0.5, false)),
  ];
}
