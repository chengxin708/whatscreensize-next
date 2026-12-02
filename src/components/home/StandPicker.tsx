'use client';

import { useId, useState } from 'react';
import type { Copy } from '@/lib/i18n/copy';
import type { UnitType } from '@/types/calculator';

const MIN_IN = 24;
const MAX_IN = 120;
/**
 * "On the wall / On a TV stand", and the TV stand's width either way: a wall-mounted TV
 * still hangs above a stand, and the two have to look right together.
 */
export function StandPicker({
  t,
  unit,
  place,
  onPlace,
  standIn,
  onChange,
  defaultIn,
  hideLabel = false,
}: {
  t: Copy;
  unit: UnitType;
  place: 'wall' | 'stand';
  onPlace: (p: 'wall' | 'stand') => void;
  standIn: number | null;
  onChange: (v: number) => void;
  /** the stand the room view draws until the visitor gives theirs */
  defaultIn: number;
  /** the wizard asks "Where will it go?" in its own title */
  hideLabel?: boolean;
}) {
  const id = useId();
  const metric = unit === 'metric';
  const current = standIn ?? defaultIn;
  const shown = metric ? String(Math.round(current * 2.54)) : String(Math.round(current));
  const step = metric ? 5 / 2.54 : 1;
  const clamp = (v: number) => Math.min(MAX_IN, Math.max(MIN_IN, v));
  // what is being typed; a half-typed number ("4" on the way to "48") must not be pulled into range
  const [draft, setDraft] = useState<string | null>(null);
  const lo = metric ? Math.round(MIN_IN * 2.54) : MIN_IN;
  const hi = metric ? Math.round(MAX_IN * 2.54) : MAX_IN;
  const toInches = (v: number) => (metric ? v / 2.54 : v);
  const commit = () => {
    const v = Number(draft);
    if (draft != null && draft.trim() !== '' && Number.isFinite(v) && v > 0) onChange(clamp(toInches(v)));
    setDraft(null);
  };

  return (
    <div>
      {!hideLabel && <p className="text-[15px] text-ink-2 mb-2">{t.stand.label}</p>}
      <div className="seg" role="group" aria-label={t.stand.label}>
        <button type="button" aria-pressed={place === 'wall'} onClick={() => onPlace('wall')}>
          {t.stand.wall}
        </button>
        <button
          type="button"
          aria-pressed={place === 'stand'}
          onClick={() => {
            onPlace('stand');
            if (standIn == null) onChange(defaultIn); // checking the feet needs a real width
          }}
        >
          {t.stand.onStand}
        </button>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <label htmlFor={id} className="text-[15px] text-ink-2 mr-1">
          {t.stand.width}
        </label>
        <button
          type="button"
          aria-label={t.stand.less}
          onClick={() => onChange(clamp(current - step))}
          className="w-10 h-10 rounded-full text-[20px] leading-none shadow-[inset_0_0_0_1px_var(--color-line-strong)] hover:bg-[#f1f3f5]"
        >
          −
        </button>
        <span className="relative">
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={lo}
            max={hi}
            value={draft ?? shown}
            onChange={(e) => {
              setDraft(e.target.value);
              // a finished, in-range number applies as you type; anything else waits for Enter or leaving the box
              const v = Number(e.target.value);
              if (e.target.value.trim() !== '' && Number.isFinite(v) && v >= lo && v <= hi) onChange(toInches(v));
            }}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            className="w-[6.5rem] h-10 rounded-full pl-4 pr-10 num font-semibold text-[17px] shadow-[inset_0_0_0_1px_var(--color-line-strong)] focus:outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-painter)]"
          />
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[14px] text-ink-3 pointer-events-none">
            {metric ? 'cm' : 'in'}
          </span>
        </span>
        <button
          type="button"
          aria-label={t.stand.more}
          onClick={() => onChange(clamp(current + step))}
          className="w-10 h-10 rounded-full text-[20px] leading-none shadow-[inset_0_0_0_1px_var(--color-line-strong)] hover:bg-[#f1f3f5]"
        >
          +
        </button>
      </div>
      {standIn == null && <p className="mt-2 text-[14px] text-ink-3 max-w-[44ch]">{t.stand.typicalHint}</p>}
    </div>
  );
}
