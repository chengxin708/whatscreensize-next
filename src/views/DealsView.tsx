import { DealList } from '@/components/tv/DealRow';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { deals } from '@/lib/catalog/data';

export function DealsView({ lang }: { lang: Lang }) {
  const t = copyFor(lang);
  const items = deals(60);
  return (
    <section className="pt-10 md:pt-14">
      <h1 className="cond text-[44px] md:text-[72px] font-[820] leading-[0.98]">{t.deals.title}</h1>
      <p className="mt-4 max-w-[62ch] text-[18px] text-ink-2">{t.deals.lede}</p>
      <div className="mt-10">
        {items.length > 0 ? <DealList t={t} lang={lang} items={items} /> : <p className="py-6 border-t border-line text-[17px] text-ink-2">{t.home.dealsEmpty}</p>}
      </div>
    </section>
  );
}
