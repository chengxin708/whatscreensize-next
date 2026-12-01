'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface NavItem {
  href: string;
  label: string;
  /** bare paths (no /zh) that count as this section: exact, or a prefix when written as "/tv/*" */
  match: string[];
  /** "Best TVs" jumps to the size the visitor last worked out */
  rememberSize?: boolean;
}

export const LAST_SIZE_KEY = 'wss-size';
const SIZE_EVENT = 'wss-size';

/** Store the size the visitor is looking at and tell the nav. */
export function rememberSize(size: number) {
  localStorage.setItem(LAST_SIZE_KEY, String(size));
  window.dispatchEvent(new CustomEvent<number>(SIZE_EVENT, { detail: size }));
}

function bare(pathname: string): string {
  if (pathname === '/zh') return '/';
  return pathname.startsWith('/zh/') ? pathname.slice(3) : pathname;
}

export function NavLinks({ links, lang, sizes }: { links: NavItem[]; lang: 'en' | 'zh'; sizes: number[] }) {
  const path = bare(usePathname() || '/');
  const [lastSize, setLastSize] = useState<number | null>(null);
  useEffect(() => {
    const v = Number(localStorage.getItem(LAST_SIZE_KEY));
    if (sizes.includes(v)) setLastSize(v);
    const onSize = (e: Event) => {
      const n = (e as CustomEvent<number>).detail;
      if (sizes.includes(n)) setLastSize(n);
    };
    window.addEventListener(SIZE_EVENT, onSize);
    return () => window.removeEventListener(SIZE_EVENT, onSize);
  }, [sizes]);

  return (
    <ul className="flex items-center gap-1 whitespace-nowrap">
      {links.map((l) => {
        const active = l.match.some((m) => (m.endsWith('/*') ? path.startsWith(m.slice(0, -1)) : path === m));
        const href = l.rememberSize && lastSize ? `${lang === 'zh' ? '/zh' : ''}/tv/${lastSize}` : l.href;
        return (
          <li key={l.label}>
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex items-center min-h-[40px] px-3 rounded-full text-[15px] font-medium no-underline ${
                active ? 'text-ink bg-[#f1f3f5]' : 'text-ink-2 hover:text-ink'
              }`}
            >
              {l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
