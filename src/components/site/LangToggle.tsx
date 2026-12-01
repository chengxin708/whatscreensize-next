'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { switchLangPath } from '@/lib/i18n/paths';
import type { Lang } from '@/lib/i18n/copy';

export function LangToggle({ lang, label, ariaLabel }: { lang: Lang; label: string; ariaLabel: string }) {
  const pathname = usePathname() || '/';
  const next: Lang = lang === 'en' ? 'zh' : 'en';
  return (
    <Link
      href={switchLangPath(pathname, next)}
      hrefLang={next === 'zh' ? 'zh-CN' : 'en'}
      lang={next === 'zh' ? 'zh-CN' : 'en'}
      aria-label={ariaLabel}
      className="inline-flex items-center min-h-[40px] px-3 rounded-full text-[15px] font-medium text-ink-2 hover:text-ink hover:bg-[#f1f3f5] no-underline"
    >
      {label}
    </Link>
  );
}
