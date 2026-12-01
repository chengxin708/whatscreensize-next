import type { Copy, Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import type { NavItem } from './NavLinks';

export const DEFAULT_TV_SIZE = 65;

/**
 * Two product sections, TV (the default: the size calculator is the home page) and Monitors.
 * Inside each, the ① size → ② best → ③ before-you-buy bar on the page is the sub-navigation.
 * Guides sit apart, as a quieter link.
 */
export function navCategories(lang: Lang, t: Copy): NavItem[] {
  return [
    { href: hrefFor(lang, '/'), label: t.nav.tvCat, match: ['/', '/tv/*', '/tv-size', '/tv-size/*'] },
    { href: hrefFor(lang, '/monitor'), label: t.nav.monitorCat, match: ['/monitor', '/monitor/*'] },
  ];
}

export function navGuides(lang: Lang, t: Copy): NavItem {
  return { href: hrefFor(lang, '/guides'), label: t.nav.guides, match: ['/guides', '/guides/*'], quiet: true };
}
