import Link from 'next/link';
import { Wordmark } from './Logo';
import { LangToggle } from './LangToggle';
import { NavLinks } from './NavLinks';
import { navItems } from './navItems';
import { hrefFor } from '@/lib/i18n/paths';
import type { Copy, Lang } from '@/lib/i18n/copy';

export function Header({ lang, t, sizes }: { lang: Lang; t: Copy; sizes: number[] }) {
  const links = navItems(lang, t, sizes);
  const label = lang === 'zh' ? '主导航' : 'Main';
  return (
    <header className="border-b border-line">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <div className="flex items-center justify-between gap-4 h-16">
          <Link href={hrefFor(lang, '/')} aria-label={t.siteName} className="no-underline shrink-0">
            <Wordmark />
          </Link>
          <nav aria-label={label} className="hidden lg:block">
            <NavLinks links={links} lang={lang} sizes={sizes} />
          </nav>
          <LangToggle lang={lang} label={t.langSwitch} ariaLabel={t.langSwitchLabel} />
        </div>
        <nav aria-label={label} className="lg:hidden -mx-5 px-5 pb-2 scroll-x">
          <NavLinks links={links} lang={lang} sizes={sizes} />
        </nav>
      </div>
    </header>
  );
}
