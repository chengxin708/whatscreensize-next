/**
 * Units are a per-language preference: the English pages start in feet and inches, the Chinese
 * pages in metres and centimetres, and a choice made on one language's pages sticks there without
 * changing the other's. Shared by the TV and monitor flows. Browser-only helpers.
 */
import type { Lang } from '@/lib/i18n/copy';
import type { UnitType } from '@/types/calculator';

export const DEFAULT_UNIT: Record<Lang, UnitType> = { en: 'imperial', zh: 'metric' };

const key = (lang: Lang) => `wss-unit-${lang}`;

/** The language of the page this browser is on: Chinese under /zh, English elsewhere. */
export function pageLang(): Lang {
  const p = window.location.pathname;
  return p === '/zh' || p.startsWith('/zh/') ? 'zh' : 'en';
}

function savedUnit(lang: Lang): UnitType | null {
  try {
    const v = localStorage.getItem(key(lang));
    return v === 'imperial' || v === 'metric' ? v : null;
  } catch {
    return null;
  }
}

export function rememberUnit(lang: Lang, u: UnitType): void {
  try {
    localStorage.setItem(key(lang), u);
  } catch {
    // no storage: the choice lasts for this page only
  }
}

/**
 * The unit to show on this page: a unit in a shared link (which then sticks, like the link's other
 * answers), else what the visitor chose on this language's pages, else the language's default.
 */
export function unitForPage(fromUrl: UnitType | undefined): UnitType {
  const lang = pageLang();
  if (fromUrl) {
    rememberUnit(lang, fromUrl);
    return fromUrl;
  }
  return savedUnit(lang) ?? DEFAULT_UNIT[lang];
}
