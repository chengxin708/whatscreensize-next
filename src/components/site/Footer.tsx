import { LangToggle } from './LangToggle';
import Link from 'next/link';
import { LogoMark } from './Logo';
import type { Copy, Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { DEFAULT_TV_SIZE } from './navItems';
import { INFO_PAGES, infoDoc } from '@/lib/i18n/info';

export function Footer({ t, lang, sizes, checkedAt }: { t: Copy; lang: Lang; sizes: number[]; checkedAt: string | null }) {
  const tvSize = sizes.includes(DEFAULT_TV_SIZE) ? DEFAULT_TV_SIZE : (sizes[0] ?? DEFAULT_TV_SIZE);
  const groups: Array<{ title: string; links: Array<[string, string]> }> = [
    {
      title: t.nav.tvCat,
      links: [
        [t.nav.size, hrefFor(lang, '/')],
        [t.nav.tv, hrefFor(lang, `/tv/${tvSize}`)],
        [t.distance.hubTitle, hrefFor(lang, '/tv-size')],
      ],
    },
    {
      title: t.nav.monitorCat,
      links: [
        [t.nav.monitorSize, hrefFor(lang, '/monitor')],
        [t.nav.bestMonitors, hrefFor(lang, '/monitor/best')],
      ],
    },
    { title: t.nav.guides, links: [[t.guides.title, hrefFor(lang, '/guides')]] },
  ];
  return (
    <footer className="mt-24 border-t border-line bg-[#f7f8f9]">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8 py-12 grid gap-10 md:grid-cols-[1.4fr_1fr]">
        <div className="max-w-[60ch]">
          <h2 className="text-[17px] font-semibold">{t.footer.method}</h2>
          <p className="mt-2 text-[15px] text-ink-2">{t.footer.methodText}</p>
          <p className="mt-3 text-[15px] text-ink-2">{checkedAt ? t.footer.prices(checkedAt) : t.footer.pricesNever}</p>
          <p className="mt-3 text-[14px] text-ink-3">{t.footer.disclosure}</p>
        </div>
        <div className="text-[15px] md:justify-self-end">
          <div className="grid grid-cols-3 gap-x-10 gap-y-2">
            {groups.map((g) => (
              <div key={g.title} className="flex flex-col gap-2">
                <h2 className="text-[14px] font-semibold text-ink">{g.title}</h2>
                {g.links.map(([label, href]) => (
                  <Link key={href} href={href} className="text-ink-2 hover:text-ink no-underline">
                    {label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
          {/* phones: the flow screens hide the site header, so the language switch is here too */}
          <p className="mt-6 -ml-3 lg:hidden">
            <LangToggle lang={lang} label={t.langSwitch} ariaLabel={t.langSwitchLabel} />
          </p>
          <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[14px] max-lg:mt-4">
            {INFO_PAGES.map((p) => (
              <Link key={p} href={hrefFor(lang, `/${p}`)} className="text-ink-2 hover:text-ink no-underline">
                {infoDoc(p, lang).nav}
              </Link>
            ))}
          </p>
          <span className="mt-4 inline-flex items-center gap-2 text-ink-3 text-[14px]">
            <LogoMark size={18} /> © {new Date().getFullYear()} My Screen Size Calculator
          </span>
        </div>
      </div>
    </footer>
  );
}
