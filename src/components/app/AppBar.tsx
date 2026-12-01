'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoMark } from '@/components/site/Logo';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor, switchLangPath } from '@/lib/i18n/paths';

function Icon({ name }: { name: 'back' | 'menu' | 'close' }) {
  const d = {
    back: 'M14 5 7 12l7 7',
    menu: 'M4 7h16M4 12h16M4 17h16',
    close: 'M6 6l12 12M18 6 6 18',
  }[name];
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The site's sections and language, behind the app bar's menu button. */
function MenuSheet({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const t = copyFor(lang);
  const pathname = usePathname() || '/';
  const other: Lang = lang === 'en' ? 'zh' : 'en';
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  const links: Array<[string, string]> = [
    [t.nav.tvCat, hrefFor(lang, '/')],
    [t.nav.monitorCat, hrefFor(lang, '/monitor')],
    [t.nav.guides, hrefFor(lang, '/guides')],
  ];
  return (
    <div role="dialog" aria-modal="true" aria-label={t.app.menu} className="fixed inset-0 z-50 flex flex-col bg-white px-5">
      <div className="flex h-14 items-center justify-between">
        <LogoMark size={26} />
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={t.app.close}
          className="grid h-11 w-11 place-items-center rounded-full -mr-2"
        >
          <Icon name="close" />
        </button>
      </div>
      <nav aria-label={lang === 'zh' ? '主导航' : 'Main'} className="mt-4">
        <ul className="border-t border-line">
          {links.map(([label, href]) => (
            <li key={href} className="border-b border-line">
              <Link href={href} onClick={onClose} className="block py-4 cond text-[30px] font-[800] no-underline">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Link
        href={switchLangPath(pathname, other)}
        hrefLang={other === 'zh' ? 'zh-CN' : 'en'}
        onClick={onClose}
        className="mt-6 self-start btn btn-quiet"
      >
        {t.langSwitch}
      </Link>
    </div>
  );
}

/**
 * Phones: the flow's own top bar (back · title · menu) with a progress line under it.
 * Pages that use it render inside .app-mode, which hides the site header.
 */
export function AppBar({
  lang,
  title,
  step,
  back,
  heading = false,
  className = '',
}: {
  lang: Lang;
  title: string;
  /** results and model pages: the bar's title is the page's main heading */
  heading?: boolean;
  className?: string;
  /** current / total, for the progress line and "2/5" */
  step?: { index: number; total: number };
  back?: { label: string; onClick?: () => void; href?: string };
}) {
  const t = copyFor(lang);
  const [menu, setMenu] = useState(false);
  const btn = 'grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink';
  return (
    <div className={`sticky top-0 z-30 -mx-5 bg-[var(--color-panel)] ${className}`}>
      <div className="flex h-14 items-center gap-1 px-3">
        {back ? (
          back.href ? (
            <Link href={back.href} aria-label={back.label} className={btn}>
              <Icon name="back" />
            </Link>
          ) : (
            <button type="button" onClick={back.onClick} aria-label={back.label} className={btn}>
              <Icon name="back" />
            </button>
          )
        ) : (
          <Link href={hrefFor(lang, '/')} aria-label={t.app.home} className={btn}>
            <LogoMark size={24} />
          </Link>
        )}
        <p
          className="min-w-0 flex-1 truncate text-center text-[16px] font-semibold"
          {...(heading ? { role: 'heading', 'aria-level': 1 } : {})}
        >
          {title}
          {step && <span className="ml-2 font-medium text-ink-3 num">{`${step.index}/${step.total}`}</span>}
        </p>
        <button type="button" onClick={() => setMenu(true)} aria-label={t.app.menu} aria-haspopup="dialog" className={btn}>
          <Icon name="menu" />
        </button>
      </div>
      {step && (
        <div className="flex gap-1 px-5 pb-2" aria-hidden="true">
          {Array.from({ length: step.total }, (_, i) => (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full ${i + 1 < step.index ? 'bg-ink' : i + 1 === step.index ? 'bg-tape' : 'bg-[#d5dbe2]'}`}
            />
          ))}
        </div>
      )}
      {menu && <MenuSheet lang={lang} onClose={() => setMenu(false)} />}
    </div>
  );
}
