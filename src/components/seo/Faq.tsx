import type { QA } from '@/lib/faq';

/** Visible Q&A list. Pair with faqJsonLd() for structured data. */
export function Faq({ title, items, id = 'faq' }: { title: string; items: QA[]; id?: string }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={`${id}-title`} className="mt-20">
      <h2 id={`${id}-title`} className="cond text-[32px] md:text-[40px] font-[800] leading-none">
        {title}
      </h2>
      <dl className="mt-6 border-t border-line max-w-[72ch]">
        {items.map((qa) => (
          <div key={qa.q} className="py-5 border-b border-line">
            <dt className="font-semibold text-[18px]">{qa.q}</dt>
            <dd className="mt-1.5 text-[17px] text-ink-2">{qa.a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
