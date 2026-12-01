import type { Lang } from './copy';

/** Build a site path for a language: English at the root, Chinese under /zh. */
export function hrefFor(lang: Lang, path: string): string {
  if (lang === 'en') return path;
  return path === '/' ? '/zh' : `/zh${path}`;
}

/** The same page in the other language. */
export function switchLangPath(pathname: string, to: Lang): string {
  const bare = pathname === '/zh' ? '/' : pathname.startsWith('/zh/') ? pathname.slice(3) : pathname;
  return hrefFor(to, bare);
}

export const tvSizePath = (lang: Lang, size: number) => hrefFor(lang, `/tv/${size}`);
export const tvModelPath = (lang: Lang, size: number, familySlug: string) => hrefFor(lang, `/tv/${size}/${familySlug}`);
