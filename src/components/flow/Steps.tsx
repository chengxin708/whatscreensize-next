import Link from 'next/link';

export interface StepItem {
  label: string;
  /** the answer given at that step, shown under its label */
  value?: string | null;
  href?: string | null;
}

/**
 * ① → ② → ③: the section's sub-navigation and the visitor's progress in one.
 * Any step with a destination links (back or ahead); the current one is marked.
 */
export function Steps({ items, current, label }: { items: StepItem[]; current: number; label: string }) {
  return (
    <nav aria-label={label} className="pt-6">
      <ol className="flex items-stretch gap-2 text-[14px]">
        {items.map((it, i) => {
          const n = i + 1;
          const isCurrent = n === current;
          const done = n < current;
          const body = (
            <span className="flex items-center gap-2.5 min-w-0">
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-bold ${
                  isCurrent ? 'bg-tape text-ink' : done ? 'bg-ink text-white' : 'bg-[#eef0f2] text-ink-3'
                }`}
                aria-hidden="true"
              >
                {n}
              </span>
              <span className="min-w-0">
                <span className={`block font-semibold leading-tight ${isCurrent || done ? 'text-ink' : 'text-ink-3'}`}>{it.label}</span>
                {it.value && <span className="block truncate text-[13px] text-ink-2 leading-tight">{it.value}</span>}
              </span>
            </span>
          );
          return (
            <li
              key={n}
              className={`flex-1 min-w-0 border-t-[3px] pt-2.5 ${isCurrent ? 'border-tape' : done ? 'border-ink' : 'border-line'}`}
              aria-current={isCurrent ? 'step' : undefined}
            >
              {!isCurrent && it.href ? (
                <Link href={it.href} className="block no-underline hover:underline underline-offset-4">
                  {body}
                </Link>
              ) : (
                body
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
