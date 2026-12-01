'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function NavLinks({ links }: { links: Array<{ href: string; label: string }> }) {
  const pathname = usePathname();
  return (
    <ul className="flex items-center gap-1 whitespace-nowrap">
      {links.map((l) => {
        const active = pathname === l.href || pathname.startsWith(l.href + '/');
        return (
          <li key={l.href}>
            <Link
              href={l.href}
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
