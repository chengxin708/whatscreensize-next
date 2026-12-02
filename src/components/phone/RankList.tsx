'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Chip, Sheet } from './Sheet';
import { formatUsd } from '@/lib/pricing/stats';

export type PickTag = 'best' | 'value' | 'budget';

export interface RankRow {
  key: string;
  href: string;
  name: string;
  meta: string;
  /** a short warning or grade next to the meta line */
  note?: { text: string; tone: 'good' | 'warn' | 'bad' } | null;
  score: number;
  /** part of the score is an estimate: shown as ≈ */
  estimated?: boolean;
  priceCents: number | null;
  priceSub: string;
  pick?: PickTag;
  /** what the tag says, when it is not the pick's own name (TVs: OLED, RGB, Mini-LED, 4K) */
  pickLabel?: string;
}

const TAG: Record<PickTag, string> = {
  best: 'bg-tape text-ink',
  value: 'bg-ink text-white',
  budget: 'bg-white text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)]',
};
const NOTE: Record<'good' | 'warn' | 'bad', string> = { good: 'text-deal', warn: 'text-[#6b4b00]', bad: 'text-high' };

/** What it is for: one row of chips that scrolls sideways; picking one re-ranks the list at once. */
export function UseChips<U extends string>({
  label,
  uses,
  current,
  onSelect,
}: {
  label: string;
  uses: Array<{ id: U; label: string }>;
  current: U;
  onSelect: (u: U) => void;
}) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar flex h-[54px] items-center gap-1.5 overflow-x-auto px-3">
      {uses.map((u) => (
        <Chip key={u.id} on={current === u.id} onClick={() => onSelect(u.id)}>
          {u.label}
        </Chip>
      ))}
    </div>
  );
}

export interface FilterGroup {
  title: string;
  options: Array<{ key: string; label: string; on: boolean; select: () => void }>;
}

/** Budget and brand: two buttons that say what is set, opening one sheet with both. */
export function FilterBar({
  buttons,
  count,
  groups,
  sheetLabel,
  closeLabel,
  doneLabel,
}: {
  buttons: string[];
  count: string;
  groups: FilterGroup[];
  sheetLabel: string;
  closeLabel: string;
  doneLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <div className="flex h-[50px] items-center gap-2 px-3">
      {buttons.map((b) => (
        <button
          key={b}
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="h-11 min-w-0 truncate rounded-[12px] bg-white px-3.5 text-[14px] shadow-[inset_0_0_0_1px_var(--color-line)]"
        >
          {b}
        </button>
      ))}
      <p aria-live="polite" className="ml-auto shrink-0 whitespace-nowrap text-[13px] text-ink-2">
        {count}
      </p>
      {open && (
        <Sheet label={sheetLabel} closeLabel={closeLabel} onClose={close}>
          {groups.map((g, i) => (
            <div key={g.title} role="group" aria-label={g.title} className={i ? 'mt-3.5' : ''}>
              <p className="mb-2 text-[14px] font-bold">{g.title}</p>
              <div className="flex flex-wrap gap-1.5">
                {g.options.map((o) => (
                  <Chip key={o.key} on={o.on} onClick={o.select}>
                    {o.label}
                  </Chip>
                ))}
              </div>
            </div>
          ))}
          <button type="button" onClick={close} className="mt-4 h-[50px] w-full rounded-full bg-ink text-[16px] font-semibold text-white">
            {doneLabel}
          </button>
        </Sheet>
      )}
    </div>
  );
}

/** One ranked list: the three picks first, tagged, then everything else in order. */
export function RankList({
  rows,
  tags,
  empty,
  scoreLabel,
  estLabel,
  label,
}: {
  rows: RankRow[];
  tags: Record<PickTag, string>;
  empty: string;
  scoreLabel: (score: string) => string;
  /** spoken instead of scoreLabel for an estimated score */
  estLabel?: (score: string) => string;
  label: string;
}) {
  if (rows.length === 0) return <p className="bg-white px-4 py-6 text-[16px] text-ink-2">{empty}</p>;
  return (
    <ol aria-label={label} className="bg-white">
      {rows.map((r, i) => (
        <li key={r.key} className="border-b border-line">
          <Link
            href={r.href}
            className="grid min-h-[62px] grid-cols-[58px_minmax(0,1fr)_auto_72px] items-center gap-x-2 px-3.5 py-2 no-underline"
          >
            {r.pick ? (
              <span
                className={`justify-self-start whitespace-nowrap rounded-full py-0.5 font-bold leading-snug ${r.pickLabel && r.pickLabel.length > 5 ? 'px-1.5 text-[11px]' : 'px-2 text-[13px]'} ${TAG[r.pick]}`}
              >
                {r.pickLabel ?? tags[r.pick]}
              </span>
            ) : (
              <span className="num pl-2 text-[14px] font-semibold text-ink-3">{i + 1}</span>
            )}
            <span className="min-w-0">
              <span className="line-clamp-2 text-[16px] font-semibold leading-[1.2]">{r.name}</span>
              <span className="mt-0.5 block text-[13px] leading-tight text-ink-2">
                <span className="num">{r.meta}</span>
                {r.note && <span className={`ml-1.5 whitespace-nowrap font-semibold ${NOTE[r.note.tone]}`}>{r.note.text}</span>}
              </span>
            </span>
            <span className="cond num text-right text-[22px] font-[800] leading-none">
              <span className="sr-only">{r.estimated && estLabel ? estLabel(r.score.toFixed(1)) : scoreLabel(r.score.toFixed(1))}</span>
              <span aria-hidden="true">
                {r.estimated && <span className="mr-0.5 text-[15px] font-semibold text-ink-3">≈</span>}
                {r.score.toFixed(1)}
              </span>
            </span>
            <span className="text-right">
              <span className="cond num block text-[22px] font-[800] leading-[1.1]">{formatUsd(r.priceCents)}</span>
              <span className="block truncate text-[12px] leading-tight text-ink-3">{r.priceSub}</span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
