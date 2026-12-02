/** A dimension line as on a drawing: |← 9 ft →|. Fills the width it is given. */
export function Dimension({ label }: { label: string }) {
  const line = 'relative h-[2px] min-w-0 flex-1 bg-current';
  const head = 'absolute top-1/2 -translate-y-1/2 border-y-[4px] border-y-transparent';
  return (
    <span className="flex w-full items-center justify-center text-ink">
      <span className="h-3 w-[2px] shrink-0 bg-current" />
      <span className={line}>
        <span className={`${head} left-0 border-r-[6px] border-r-current`} />
      </span>
      <span className="num shrink-0 whitespace-nowrap px-1.5 text-[13px] font-bold leading-none">{label}</span>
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
 * as the distance grows, so dragging the ruler visibly moves you back. `inline`: sized by its
 * parent instead of pinned to the picture's bottom-left corner.
 */
export function DistanceMark({
  label,
  frac,
  from,
  inline = false,
}: {
  label: string;
  frac: number;
  from: 'seat' | 'eye';
  inline?: boolean;
}) {
  const f = Math.min(1, Math.max(0, frac));
  const share = (0.46 + 0.54 * f).toFixed(3);
  return (
    <div
      aria-hidden="true"
      className={`flex h-[26px] min-w-[156px] max-w-full items-center gap-1.5 rounded-full bg-white px-2.5 text-ink ${inline ? '' : 'absolute bottom-1.5 left-3'}`}
      style={{ width: inline ? `calc(100% * ${share})` : `calc((100% - 24px) * ${share})` }}
    >
      {from === 'seat' ? <Seat /> : <Eye />}
      <Dimension label={label} />
      <Screen />
    </div>
  );
}
