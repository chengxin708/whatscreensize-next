import type { QA } from '@/lib/faq';
import { absolute, BRAND, SITE_URL } from '@/lib/seo';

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
  name: BRAND,
  url: SITE_URL,
  logo: `${SITE_URL}/icon.svg`,
});

export const websiteJsonLd = (lang: 'en' | 'zh') => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: BRAND,
  url: SITE_URL,
  inLanguage: lang === 'zh' ? 'zh-CN' : 'en-US',
});

export const calculatorJsonLd = (name: string, path: string, description: string) => ({
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name,
  url: absolute(path),
  description,
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Any',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
});

export const itemListJsonLd = (name: string, items: Array<{ name: string; path: string }>) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name,
  itemListOrder: 'https://schema.org/ItemListOrderDescending',
  numberOfItems: items.length,
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: absolute(it.path) })),
});

export const articleJsonLd = (a: { title: string; description: string; path: string; modified: string; lang?: 'en' | 'zh' }) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: a.title,
  description: a.description,
  url: absolute(a.path),
  dateModified: a.modified,
  inLanguage: a.lang === 'zh' ? 'zh-CN' : 'en-US',
  author: { '@type': 'Organization', name: BRAND, url: SITE_URL },
  publisher: { '@type': 'Organization', name: BRAND, url: SITE_URL },
});
