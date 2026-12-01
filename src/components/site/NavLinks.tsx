'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface NavItem {
  href: string;
  label: string;
  /** bare paths (no /zh) that count as this section: exact, or a prefix when written as "/tv/*" */
  match: string[];
  /** secondary link (guides): lighter type */
  quiet?: boolean;
}

export const LAST_SIZE_KEY = 'wss-size';
const SIZE_EVENT = 'wss-size';

/** Store the TV size the visitor is looking at, so "Best TVs" can return to it. */
export function rememberSize(size: number) {
  localStorage.setItem(LAST_SIZE_KEY, String(size));
  window.dispatchEvent(new CustomEvent<number>(SIZE_EVENT, { detail: size }));
}

export function lastRememberedSize(): number | null {
  const v = Number(localStorage.getItem(LAST_SIZE_KEY));
  return v > 0 ? v : null;
}

function bare(pathname: string): string {
  if (pathname === '/zh') return '/';
  return pathname.startsWith('/zh/') ? pathname.slice(3) : pathname;
}

export function isActive(item: NavItem, pathname: string): boolean {
  const path = bare(pathname);
  return item.match.some((m) => (m.endsWith('/*') ? path.startsWith(m.slice(0, -1)) : path === m));
}

/** Header tabs: the current section gets the tape-yellow rule along the header's bottom edge. */
export function NavTabs({ items, className = '' }: { items: NavItem[]; className?: string }) {
  const pathname = usePathname() || '/';
  return (
    <ul className={`flex items-stretch gap-1 whitespace-nowrap ${className}`}>
      {items.map((l) => {
        const active = isActive(l, pathname);
        return (
          <li key={l.label} className="flex">
            <Link
              href={l.href}
              aria-current={active ? 'page' : undefined}
              className={`relative inline-flex items-center px-3 no-underline ${
                l.quiet ? 'text-[15px] font-medium' : 'text-[17px] font-semibold'
              } ${active ? 'text-ink' : 'text-ink-2 hover:text-ink'}`}
            >
              {l.label}
              {active && <span aria-hidden="true" className="absolute left-3 right-3 bottom-0 h-[3px] rounded-t-[2px] bg-tape" />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
