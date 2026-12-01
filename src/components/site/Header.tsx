import Link from 'next/link';
import { Wordmark } from './Logo';
import { LangToggle } from './LangToggle';
import { NavTabs } from './NavLinks';
import { navCategories, navGuides } from './navItems';
import { hrefFor } from '@/lib/i18n/paths';
import type { Copy, Lang } from '@/lib/i18n/copy';

/**
 * Logo · TV | Monitors ............ Guides · language.
 * On phones the sections move to a second row so the logo keeps its room.
 */
export function Header({ lang, t }: { lang: Lang; t: Copy }) {
  const categories = navCategories(lang, t);
  const guides = navGuides(lang, t);
  const label = lang === 'zh' ? '主导航' : 'Main';
  return (
    <header className="site-header border-b border-line">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <div className="flex items-stretch justify-between gap-4 h-16">
          <div className="flex items-stretch gap-6 md:gap-10">
            <Link href={hrefFor(lang, '/')} aria-label={t.siteName} className="no-underline shrink-0 self-center">
              <Wordmark />
            </Link>
            <nav aria-label={label} className="hidden md:flex">
              <NavTabs items={categories} />
            </nav>
          </div>
          <div className="flex items-stretch gap-1">
            <nav aria-label={t.nav.guides} className="hidden md:flex">
              <NavTabs items={[guides]} />
            </nav>
            <div className="flex items-center">
              <LangToggle lang={lang} label={t.langSwitch} ariaLabel={t.langSwitchLabel} />
            </div>
          </div>
        </div>
        <nav aria-label={label} className="md:hidden -mx-2 flex h-12">
          <NavTabs items={[...categories, guides]} />
        </nav>
      </div>
    </header>
  );
}
