/** Roughly how wide a 13px bold label is, to decide whether it fits inside a dimension line. */
export function labelWidth(label: string): number {
  let w = 0;
  for (const ch of label) w += ch.charCodeAt(0) > 255 ? 13 : ch === ' ' ? 4 : 7.5;
  return Math.ceil(w);
}

/**
 * A dimension line as on a drawing: |← 71 in →|. Fills the width it is given; the two end
 * marks always sit on that width's edges. `outside` moves the label past the right end,
 * for a span too short to hold it.
 */
export function Dimension({ label, outside = false }: { label: string; outside?: boolean }) {
  const line = 'relative h-[2px] min-w-0 flex-1 bg-current';
  const head = 'absolute top-1/2 -translate-y-1/2 border-y-[4px] border-y-transparent';
  const text = 'num whitespace-nowrap text-[13px] font-bold leading-none';
  if (outside)
    return (
      <span className="relative flex w-full items-center text-ink">
        <span className="h-3 w-[2px] shrink-0 bg-current" />
        <span className={line} />
        <span className="h-3 w-[2px] shrink-0 bg-current" />
        <span className={`${text} absolute left-full ml-1.5`}>{label}</span>
      </span>
    );
  return (
    <span className="flex w-full items-center justify-center text-ink">
      <span className="h-3 w-[2px] shrink-0 bg-current" />
      <span className={line}>
        <span className={`${head} left-0 border-r-[6px] border-r-current`} />
      </span>
      <span className={`${text} shrink-0 px-1.5`}>{label}</span>
      <span className={line}>
        <span className={`${head} right-0 border-l-[6px] border-l-current`} />
      </span>
      <span className="h-3 w-[2px] shrink-0 bg-current" />
    </span>
  );
}

function Seat() {
  // a couch from the side, facing the screen
  return (
    <svg width="20" height="16" viewBox="0 0 20 16" className="shrink-0">
      <rect x="1" y="1" width="5" height="11" rx="2.2" fill="currentColor" />
      <rect x="1" y="7.5" width="17" height="5" rx="2" fill="currentColor" />
      <path d="M3.5 12.5v2.5M15.5 12.5v2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Eye() {
  return (
    <svg width="20" height="16" viewBox="0 0 20 16" className="shrink-0">
      <path
        d="M1.5 8s3.2-5 8.5-5 8.5 5 8.5 5-3.2 5-8.5 5S1.5 8 1.5 8z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="8" r="2.6" fill="currentColor" />
    </svg>
  );
}

function Screen() {
  return (
    <svg width="20" height="16" viewBox="0 0 20 16" className="shrink-0">
      <rect x="1" y="1" width="18" height="11" rx="1.8" fill="currentColor" />
      <path d="M6.5 15h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * How far you sit, drawn from the side: seat (or eye) |← 9 ft →| screen. It gets longer
 * as the distance grows, so dragging the ruler visibly moves you back.
 */
export function DistanceMark({ label, frac, from }: { label: string; frac: number; from: 'seat' | 'eye' }) {
  const f = Math.min(1, Math.max(0, frac));
  return (
    <div
      aria-hidden="true"
      className="absolute bottom-1.5 left-3 flex h-[26px] min-w-[156px] items-center gap-1.5 rounded-full bg-white px-2.5 text-ink"
      style={{ width: `calc((100% - 24px) * ${(0.46 + 0.54 * f).toFixed(3)})` }}
    >
      {from === 'seat' ? <Seat /> : <Eye />}
      <Dimension label={label} />
      <Screen />
    </div>
  );
}
