import type { Metadata } from 'next';
import type { Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';

export const BRAND = 'My Screen Size Calculator';
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.myscreensizecalculator.com').replace(/\/$/, '');

export const absolute = (path: string) => SITE_URL + (path === '/' ? '' : path);

interface MetaOptions {
  /** English-only content (guides): Chinese copy points its canonical at the English page */
  englishOnly?: boolean;
}

const OG_IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: `${BRAND}: what size TV to buy, and which one` };
const MAX_TITLE = 65;

/**
 * Title gets "| My Screen Size Calculator" from the root layout template, unless
 * that would push it past ~65 characters (where Google starts cutting it off).
 */
/** Search results show ~160 characters; cut at a word boundary instead of letting Google do it. */
function capDescription(d: string): string {
  if (d.length <= 160) return d;
  const cut = d.slice(0, 157);
  const space = cut.lastIndexOf(' ');
  return (space > 120 ? cut.slice(0, space) : cut).replace(/[,;:]$/, '') + '…';
}

export function pageMeta(lang: Lang, path: string, title: string, rawDescription: string, opts: MetaOptions = {}): Metadata {
  const description = capDescription(rawDescription);
  const url = hrefFor(lang, path);
  const canonical = opts.englishOnly ? hrefFor('en', path) : url;
  const branded = `${title} | ${BRAND}`;
  const fullTitle = branded.length <= MAX_TITLE ? branded : title;
  return {
    title: { absolute: fullTitle },
    description,
    alternates: opts.englishOnly
      ? { canonical }
      : {
          canonical,
          languages: { en: hrefFor('en', path), 'zh-CN': hrefFor('zh', path), 'x-default': hrefFor('en', path) },
        },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: BRAND,
      locale: lang === 'zh' ? 'zh_CN' : 'en_US',
      type: 'website',
      images: [OG_IMAGE],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [OG_IMAGE.url] },
  };
}
