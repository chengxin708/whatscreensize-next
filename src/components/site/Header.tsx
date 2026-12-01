import Link from 'next/link';
import { Wordmark } from './Logo';
import { LangToggle } from './LangToggle';
import { NavLinks } from './NavLinks';
import { hrefFor } from '@/lib/i18n/paths';
import type { Copy, Lang } from '@/lib/i18n/copy';

export function Header({ lang, t }: { lang: Lang; t: Copy }) {
  const links = [
    { href: hrefFor(lang, '/tv'), label: t.nav.tv },
    { href: hrefFor(lang, '/deals'), label: t.nav.deals },
    { href: hrefFor(lang, '/monitor'), label: t.nav.monitor },
    { href: hrefFor(lang, '/guides'), label: t.nav.guides },
  ];
  return (
    <header className="border-b border-line">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <div className="flex items-center justify-between gap-4 h-16">
          <Link href={hrefFor(lang, '/')} aria-label={t.siteName} className="no-underline shrink-0">
            <Wordmark />
          </Link>
          <nav aria-label={lang === 'zh' ? '主导航' : 'Main'} className="hidden md:block">
            <NavLinks links={links} />
          </nav>
          <LangToggle lang={lang} label={t.langSwitch} ariaLabel={t.langSwitchLabel} />
        </div>
        <nav aria-label={lang === 'zh' ? '主导航' : 'Main'} className="md:hidden -mx-5 px-5 pb-3 scroll-x">
          <NavLinks links={links} />
        </nav>
      </div>
    </header>
  );
}
