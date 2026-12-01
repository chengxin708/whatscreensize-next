import { Header } from './Header';
import { Footer } from './Footer';
import { copyFor, formatCheckedAt, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { availableSizes, pricesUpdatedAt } from '@/lib/catalog/data';

export function SiteShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const t = copyFor(lang);
  const sizes = availableSizes(2).map((s) => s.size);
  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn">
        {lang === 'zh' ? '跳到正文' : 'Skip to content'}
      </a>
      <Header lang={lang} t={t} sizes={sizes} />
      <main id="main" className="flex-1 w-full mx-auto max-w-[1200px] px-5 md:px-8">
        {children}
      </main>
      <Footer t={t} lang={lang} sizes={sizes} checkedAt={formatCheckedAt(pricesUpdatedAt(), lang)} />
    </div>
  );
}

export { hrefFor };
