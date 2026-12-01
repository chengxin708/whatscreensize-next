import Link from 'next/link';
import { LogoMark } from './Logo';
import type { Copy, Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { navItems } from './navItems';

export function Footer({ t, lang, sizes, checkedAt }: { t: Copy; lang: Lang; sizes: number[]; checkedAt: string | null }) {
  return (
    <footer className="mt-24 border-t border-line bg-[#f7f8f9]">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8 py-12 grid gap-10 md:grid-cols-[1.4fr_1fr]">
        <div className="max-w-[60ch]">
          <h2 className="text-[17px] font-semibold">{t.footer.method}</h2>
          <p className="mt-2 text-[15px] text-ink-2">{t.footer.methodText}</p>
          <p className="mt-3 text-[15px] text-ink-2">{checkedAt ? t.footer.prices(checkedAt) : t.footer.pricesNever}</p>
          <p className="mt-3 text-[14px] text-ink-3">{t.footer.disclosure}</p>
        </div>
        <div className="flex flex-col gap-2 text-[15px] md:items-end">
          {navItems(lang, t, sizes).map((l) => (
            <Link key={l.label} href={l.href} className="text-ink-2 hover:text-ink no-underline">
              {l.label}
            </Link>
          ))}
          <Link href={hrefFor(lang, '/tv-size')} className="text-ink-2 hover:text-ink no-underline">
            {t.distance.hubTitle}
          </Link>
          <span className="mt-4 inline-flex items-center gap-2 text-ink-3 text-[14px]">
            <LogoMark size={18} /> © {new Date().getFullYear()} My Screen Size Calculator
          </span>
        </div>
      </div>
    </footer>
  );
}
