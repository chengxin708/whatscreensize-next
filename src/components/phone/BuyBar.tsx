import { formatUsd } from '@/lib/pricing/stats';

/** Phones, screen three: a pinned bar with the best price today and where to buy it. */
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
      <div aria-hidden="true" className="h-24 lg:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white px-4 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0">
            <span className="cond num block text-[28px] font-[840] leading-none">{formatUsd(priceCents)}</span>
            <span className="block truncate text-[13px] text-ink-2">{sub}</span>
          </p>
          <a
            href={action.href}
            {...(action.external ? { target: '_blank', rel: 'sponsored nofollow noopener' } : {})}
            className="inline-flex h-[50px] shrink-0 items-center whitespace-nowrap rounded-full bg-ink px-5 text-[16px] font-semibold text-white no-underline"
          >
            {action.label}
          </a>
        </div>
      </div>
    </>
  );
}
