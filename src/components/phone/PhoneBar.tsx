'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoMark } from '@/components/site/Logo';
import { Sheet } from './Sheet';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor, switchLangPath } from '@/lib/i18n/paths';

export interface BarStep {
  label: string;
  /** null: nowhere to go yet (no model looked at) */
  href: string | null;
}

function Chevron({ dir }: { dir: 'left' | 'down' }) {
  return (
    <svg width={dir === 'left' ? 22 : 14} height={dir === 'left' ? 22 : 14} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={dir === 'left' ? 'M14 5 7 12l7 7' : 'M6 9l6 6 6-6'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** TV, Monitors, Guides and the other language, behind the section name on screen one. */
function SectionsSheet({ lang, section, onClose }: { lang: Lang; section: 'tv' | 'monitor'; onClose: () => void }) {
  const t = copyFor(lang);
  const pathname = usePathname() || '/';
  const other: Lang = lang === 'en' ? 'zh' : 'en';
  const links: Array<[string, string, boolean]> = [
    [t.nav.tvCat, hrefFor(lang, '/'), section === 'tv'],
    [t.nav.monitorCat, hrefFor(lang, '/monitor'), section === 'monitor'],
    [t.nav.guides, hrefFor(lang, '/guides'), false],
  ];
  return (
    <Sheet label={t.cam.menu} closeLabel={t.app.close} onClose={onClose}>
      <nav aria-label={lang === 'zh' ? '主导航' : 'Main'}>
        <ul>
          {links.map(([label, href, current]) => (
            <li key={href} className="border-b border-line">
              <Link
                href={href}
                onClick={onClose}
                aria-current={current ? 'page' : undefined}
                className="flex min-h-[56px] items-center justify-between cond text-[26px] font-[800] no-underline"
              >
                {label}
                {current && <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[2px] bg-tape" />}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Link
        href={switchLangPath(pathname, other)}
        hrefLang={other === 'zh' ? 'zh-CN' : 'en'}
        onClick={onClose}
        className="btn btn-quiet mt-4"
      >
        {t.langSwitch}
      </Link>
    </Sheet>
  );
}

/**
 * The top bar of the three phone screens. Left: the section (screen one) or a way back.
 * Right: the three steps, always there, so you know where you are and can jump.
 */
export function PhoneBar({
  lang,
  section,
  back,
  title,
  current,
  steps,
  children,
}: {
  lang: Lang;
  section: 'tv' | 'monitor';
  /** screens two and three; screen one shows the section name instead */
  back?: { href: string; label: string };
  /** screen three: the model's name */
  title?: string;
  current: 1 | 2 | 3;
  steps: [BarStep, BarStep, BarStep];
  /** screen two: what you answered on screen one, with a way to change it */
  children?: React.ReactNode;
}) {
  const t = copyFor(lang);
  const [menu, setMenu] = useState(false);
  const close = useCallback(() => setMenu(false), []);
  return (
    <div className="flex h-12 items-center gap-1 bg-[var(--color-panel)] pl-1 pr-2">
      {back ? (
        <Link href={back.href} aria-label={back.label} className="grid h-11 w-11 shrink-0 place-items-center text-ink">
          <Chevron dir="left" />
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => setMenu(true)}
          aria-haspopup="dialog"
          aria-label={`${section === 'tv' ? t.nav.tvCat : t.nav.monitorCat}: ${t.cam.menu}`}
          className="flex h-11 min-w-0 shrink items-center gap-1.5 pl-2 pr-1 text-[16px] font-bold"
        >
          <LogoMark size={20} />
          <span className="truncate">{section === 'tv' ? t.nav.tvCat : t.nav.monitorCat}</span>
          <Chevron dir="down" />
        </button>
      )}
      <div className="min-w-0 flex-1">{title ? <p className="truncate text-[15px] font-bold">{title}</p> : children}</div>
      <nav aria-label={t.flow.stepLabel} className="shrink-0">
        <ol className="flex items-center">
          {steps.map((s, i) => {
            const cur = i + 1 === current;
            const cls = `inline-flex h-11 min-w-[40px] items-center justify-center px-[7px] text-[13px] no-underline ${cur ? 'font-bold text-ink' : s.href ? 'font-medium text-ink-2' : 'font-medium text-[#9aa1ab]'}`;
            const body = <span className={`border-b-[3px] py-0.5 ${cur ? 'border-tape' : 'border-transparent'}`}>{s.label}</span>;
            return (
              <li key={s.label} aria-current={cur ? 'step' : undefined}>
                {!cur && s.href ? (
                  <Link href={s.href} className={cls}>
                    {body}
                  </Link>
                ) : (
                  <span className={cls}>{body}</span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      {menu && <SectionsSheet lang={lang} section={section} onClose={close} />}
    </div>
  );
}
