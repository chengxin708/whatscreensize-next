import type { QA } from '@/lib/faq';
import { absolute, BRAND, SITE_URL } from '@/lib/seo';
import { CONTACT_EMAIL, OPERATOR } from '@/lib/i18n/info';

/** Stable ids so every page's structured data points at the same site and publisher. */
export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
const publisherRef = { '@id': ORG_ID };
const inLang = (lang?: 'en' | 'zh') => (lang === 'zh' ? 'zh-CN' : 'en-US');

export const faqJsonLd = (items: QA[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((qa) => ({ '@type': 'Question', name: qa.q, acceptedAnswer: { '@type': 'Answer', text: qa.a } })),
});

export const breadcrumbJsonLd = (crumbs: Array<{ name: string; path: string }>) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: absolute(c.path) })),
});

export const organizationJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': ORG_ID,
  name: BRAND,
  legalName: OPERATOR,
  url: SITE_URL,
  logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon.svg` },
  ...(CONTACT_EMAIL ? { email: CONTACT_EMAIL, contactPoint: { '@type': 'ContactPoint', email: CONTACT_EMAIL, contactType: 'customer support' } } : {}),
});

export const websiteJsonLd = (lang: 'en' | 'zh') => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: BRAND,
  url: SITE_URL,
  inLanguage: inLang(lang),
  publisher: publisherRef,
});

export const calculatorJsonLd = (name: string, path: string, description: string, lang?: 'en' | 'zh') => ({
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name,
  url: absolute(path),
  description,
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Any',
  isAccessibleForFree: true,
  ...(lang ? { inLanguage: inLang(lang) } : {}),
  isPartOf: { '@id': WEBSITE_ID },
  publisher: publisherRef,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
});

/** About, methodology and privacy pages: what the page is and who stands behind it. */
export const infoPageJsonLd = (p: {
  kind: 'AboutPage' | 'WebPage';
  title: string;
  description: string;
  path: string;
  modified: string;
  lang: 'en' | 'zh';
}) => ({
  '@context': 'https://schema.org',
  '@type': p.kind,
  name: p.title,
  description: p.description,
  url: absolute(p.path),
  dateModified: p.modified,
  inLanguage: inLang(p.lang),
  isPartOf: { '@id': WEBSITE_ID },
  publisher: publisherRef,
  ...(p.kind === 'AboutPage' ? { about: publisherRef } : {}),
});

/** One spec line on a product, only when the value is known. */
export const specProps = (specs: Array<[string, string | number | null | undefined]>) =>
  specs
    .filter(([, v]) => v != null && v !== '')
    .map(([name, value]) => ({ '@type': 'PropertyValue', name, value }));

export const itemListJsonLd = (name: string, items: Array<{ name: string; path: string }>) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name,
  itemListOrder: 'https://schema.org/ItemListOrderDescending',
  numberOfItems: items.length,
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: absolute(it.path) })),
});

export const articleJsonLd = (a: {
  title: string;
  description: string;
  path: string;
  modified: string;
  published?: string | null;
  lang?: 'en' | 'zh';
}) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: a.title,
  description: a.description,
  url: absolute(a.path),
  mainEntityOfPage: absolute(a.path),
  ...(a.published ? { datePublished: a.published } : {}),
  dateModified: a.modified,
  inLanguage: inLang(a.lang),
  isPartOf: { '@id': WEBSITE_ID },
  author: { '@type': 'Organization', '@id': ORG_ID, name: BRAND, url: SITE_URL },
  publisher: { '@type': 'Organization', '@id': ORG_ID, name: BRAND, url: SITE_URL },
});
