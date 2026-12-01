import type { Copy, Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import type { NavItem } from './NavLinks';

export const DEFAULT_TV_SIZE = 65;

/**
 * One place for the site's sections, used by header and footer.
 * TV size = the calculator (home + distance pages); Best TVs = the size pages.
 */
export function navItems(lang: Lang, t: Copy, sizes: number[]): NavItem[] {
  const tvSize = sizes.includes(DEFAULT_TV_SIZE) ? DEFAULT_TV_SIZE : sizes[0] ?? DEFAULT_TV_SIZE;
  return [
    { href: hrefFor(lang, '/'), label: t.nav.size, match: ['/', '/tv-size', '/tv-size/*'] },
    { href: hrefFor(lang, `/tv/${tvSize}`), label: t.nav.tv, match: ['/tv/*'], rememberSize: true },
    { href: hrefFor(lang, '/monitor'), label: t.nav.monitor, match: ['/monitor'] },
    { href: hrefFor(lang, '/deals'), label: t.nav.deals, match: ['/deals'] },
    { href: hrefFor(lang, '/guides'), label: t.nav.guides, match: ['/guides', '/guides/*'] },
  ];
}
