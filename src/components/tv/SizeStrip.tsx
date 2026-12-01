import Link from 'next/link';

/**
 * Every size drawn to true relative scale, bottoms on one shelf line.
 * The current size is a solid screen; the rest are painter's-tape outlines.
 */
export function SizeStrip({
  sizes,
  current,
  hrefFor,
  countLabel,
  unitLabel = '"',
  fitWidth = 1100,
}: {
  sizes: Array<{ size: number; count: number }>;
  current?: number;
  hrefFor: (size: number) => string;
  countLabel?: (n: number) => string;
  unitLabel?: string;
  /** scale so the whole row fits this many px (gaps included) */
  fitWidth?: number;
}) {
  if (sizes.length === 0) return null;
  const maxSize = Math.max(...sizes.map((s) => s.size));
  const GAP = 24;
  const widthAtUnit = sizes.reduce((sum, s) => sum + (s.size / maxSize) * (16 / 9), 0);
  const MAX_H = Math.max(56, Math.min(150, (fitWidth - GAP * (sizes.length - 1)) / widthAtUnit)); // px height of the biggest screen
  return (
    <div className="scroll-x -mx-5 px-5 md:mx-0 md:px-0">
      <ul className="flex items-end gap-6 min-w-max pb-2">
        {sizes.map(({ size, count }) => {
          const h = (size / maxSize) * MAX_H;
          const w = (h * 16) / 9;
          const active = size === current;
          return (
            <li key={size}>
              <Link
                href={hrefFor(size)}
                aria-current={active ? 'page' : undefined}
                className="group flex flex-col items-center no-underline"
              >
                <span
                  aria-hidden="true"
                  className={`block rounded-[3px] transition-colors ${
                    active
                      ? 'bg-screen'
                      : 'border-[3px] border-painter/70 group-hover:border-painter group-hover:bg-painter-soft'
                  }`}
                  style={{ width: w, height: h }}
                />
                <span aria-hidden="true" className="block h-[3px] w-[calc(100%+8px)] bg-line-strong mt-0" />
                <span className={`mt-2 cond num text-[24px] font-[800] leading-none ${active ? 'text-ink' : 'text-ink-2 group-hover:text-ink'}`}>
                  {size}
                  {unitLabel}
                </span>
                {countLabel && <span className="text-[13px] text-ink-3 mt-0.5">{countLabel(count)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
