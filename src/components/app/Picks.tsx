import Link from 'next/link';
import { formatUsd } from '@/lib/pricing/stats';

export interface PickCardData {
  key: string;
  /** "Top pick", "Best value", "Spend less" */
  kind: string;
  /** one line on why this pick */
  why: string;
  highlight?: boolean;
  image?: { src: string; alt: string } | null;
  name: string;
  meta: string;
  scoreLine: string;
  pros: string[];
  cons: string[];
  priceCents: number | null;
  priceSub: string;
  /** "Fits your stand", "Holds it"… */
  badge?: { text: string; tone: 'good' | 'warn' | 'bad' } | null;
  href: string;
}

const TONE: Record<'good' | 'warn' | 'bad', string> = {
  good: 'bg-deal-soft text-deal',
  warn: 'bg-[#fff4d1] text-ink',
  bad: 'bg-high-soft text-high',
};

/** Phones: the picks as cards that swipe sideways, each ending in its choose button. */
export function PicksCarousel({ cards, cta, hint }: { cards: PickCardData[]; cta: string; hint: string }) {
  if (cards.length === 0) return null;
  return (
    <div>
      <ul className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1" aria-label={hint}>
        {cards.map((c) => (
          <li key={c.key} className="flex w-[84%] shrink-0 snap-center">
            <article className="flex w-full flex-col rounded-[18px] bg-white p-4 shadow-[0_1px_0_var(--color-line),0_8px_24px_-16px_rgba(22,26,34,0.35)]">
              <p className="flex items-center gap-2 text-[14px] font-semibold">
                <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-[2px] ${c.highlight ? 'bg-tape' : 'bg-ink'}`} />
                {c.kind}
                <span className="font-normal text-ink-3">{c.why}</span>
              </p>
              {c.image && <img src={c.image.src} alt={c.image.alt} loading="lazy" className="mt-3 h-[112px] w-full object-contain" />}
              <h3 className="mt-3 cond text-[26px] font-[800] leading-[1.05]">{c.name}</h3>
              <p className="mt-1 text-[14px] text-ink-2">{c.meta}</p>
              <p className="text-[14px] text-ink-2 num">{c.scoreLine}</p>
              <ul className="mt-3 grid gap-1.5 text-[14px]">
                {c.pros.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-deal" />
                    {p}
                  </li>
                ))}
                {c.cons.map((p) => (
                  <li key={p} className="flex gap-2 text-ink-2">
                    <span
                      aria-hidden="true"
                      className="mt-[6px] h-2 w-2 shrink-0 rounded-full shadow-[inset_0_0_0_1.5px_var(--color-high)]"
                    />
                    {p}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-4">
                {c.badge && (
                  <p className={`mb-3 inline-block rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${TONE[c.badge.tone]}`}>
                    {c.badge.text}
                  </p>
                )}
                <div className="flex items-end justify-between gap-3">
                  <p>
                    <span className="block cond num text-[32px] font-[840] leading-none">{formatUsd(c.priceCents)}</span>
                    <span className="text-[13px] text-ink-3">{c.priceSub}</span>
                  </p>
                  <Link href={c.href} className="btn !min-h-[46px]">
                    {cta}
                  </Link>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ul>
      {cards.length > 1 && <p className="mt-2 text-center text-[13px] text-ink-3">{hint}</p>}
    </div>
  );
}

export interface ListRow {
  key: string;
  name: string;
  meta: string;
  score: number;
  priceCents: number | null;
  priceSub: string;
  tag?: { text: string; cls: string } | null;
  href: string;
}

/** Phones: every model as a compact tappable row. */
export function CompactList({ rows }: { rows: ListRow[] }) {
  return (
    <ul className="border-t border-line">
      {rows.map((r) => (
        <li key={r.key} className="border-b border-line">
          <Link href={r.href} className="flex items-center gap-3 py-3 no-underline">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[16px] font-semibold">{r.name}</span>
              <span className="flex items-center gap-2 text-[13px] text-ink-3">
                <span className="truncate num">{r.meta}</span>
                {r.tag && <span className={`shrink-0 rounded-full px-2 text-[12px] font-semibold ${r.tag.cls}`}>{r.tag.text}</span>}
              </span>
            </span>
            <span className="cond num w-9 text-right text-[20px] font-[800]">{r.score.toFixed(1)}</span>
            <span className="w-[72px] text-right">
              <span className="block cond num text-[20px] font-[800] leading-tight">{formatUsd(r.priceCents)}</span>
              <span className="block truncate text-[12px] text-ink-3">{r.priceSub}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Phones: a pinned bar on a model page with the best price today and where to buy it. */
export function BuyBar({
  priceCents,
  sub,
  action,
}: {
  priceCents: number | null;
  sub: string;
  action: { label: string; href: string; external: boolean };
}) {
  return (
    <>
      <div aria-hidden="true" className="h-24 md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0">
            <span className="block cond num text-[28px] font-[840] leading-none">{formatUsd(priceCents)}</span>
            <span className="block truncate text-[13px] text-ink-3">{sub}</span>
          </p>
          {action.external ? (
            <a href={action.href} target="_blank" rel="sponsored nofollow noopener" className="btn !min-h-[50px] !px-5 !text-[16px]">
              {action.label}
            </a>
          ) : (
            <a href={action.href} className="btn !min-h-[50px] !px-5 !text-[16px]">
              {action.label}
            </a>
          )}
        </div>
      </div>
    </>
  );
}
