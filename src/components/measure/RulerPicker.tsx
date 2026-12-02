'use client';

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

/**
 * A phone-sized ruler: the blade scrolls under a fixed needle and snaps to each mark,
 * like a height picker. Swiping is precise where dragging a long tape isn't.
 * Keyboard: ← / → step, Home / End jump to the ends.
 */
export function RulerPicker({
  min,
  max,
  step,
  value,
  onChange,
  tickPx = 10,
  major,
  mid,
  label,
  ariaLabel,
  valueText,
  height = 76,
  ends,
}: {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  /** spacing between marks, px */
  tickPx?: number;
  major: (v: number) => boolean;
  mid?: (v: number) => boolean;
  /** number printed under a major mark */
  label?: (v: number) => string | null;
  ariaLabel: string;
  valueText: string;
  /** blade height, px */
  height?: number;
  /** − and + buttons over the two ends (their accessible names) */
  ends?: { less: string; more: string };
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const count = Math.round((max - min) / step) + 1;
  const indexOf = useCallback((v: number) => Math.min(count - 1, Math.max(0, Math.round((v - min) / step))), [count, min, step]);
  const shown = useRef(indexOf(value));
  const raf = useRef(0);
  const userScrolling = useRef(false);

  // follow the value when it changes from outside (unit switch, first load)
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const i = indexOf(value);
    if (i !== shown.current || Math.abs(el.scrollLeft - i * tickPx) > tickPx / 2) {
      shown.current = i;
      if (!userScrolling.current) el.scrollLeft = i * tickPx;
    }
  }, [value, indexOf, tickPx]);

  // a hidden ruler cannot scroll, so when it gets a size (or a new one) put the value back under the needle
  useEffect(() => {
    const el = scroller.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const want = shown.current * tickPx;
      if (!userScrolling.current && el.clientWidth > 0 && Math.abs(el.scrollLeft - want) > tickPx / 2) el.scrollLeft = want;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [tickPx]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const onScroll = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const el = scroller.current;
      if (!el) return;
      const i = Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / tickPx)));
      if (i !== shown.current) {
        shown.current = i;
        onChange(min + i * step);
      }
    });
  };

  const stepBy = (n: number) => {
    const i = Math.min(count - 1, Math.max(0, shown.current + n));
    shown.current = i;
    // jump, don't glide: a glide reports in-between positions that would undo quick key presses
    if (scroller.current) scroller.current.scrollLeft = i * tickPx;
    onChange(min + i * step);
  };

  return (
    <div className="relative select-none">
      <div
        ref={scroller}
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={min + indexOf(value) * step}
        aria-valuetext={valueText}
        onScroll={onScroll}
        onPointerDown={() => (userScrolling.current = true)}
        onPointerUp={() => (userScrolling.current = false)}
        onTouchStart={() => (userScrolling.current = true)}
        onTouchEnd={() => (userScrolling.current = false)}
        onKeyDown={(e) => {
          const k = e.key;
          if (k === 'ArrowRight' || k === 'ArrowUp') stepBy(1);
          else if (k === 'ArrowLeft' || k === 'ArrowDown') stepBy(-1);
          else if (k === 'PageUp') stepBy(10);
          else if (k === 'PageDown') stepBy(-10);
          else if (k === 'Home') stepBy(-count);
          else if (k === 'End') stepBy(count);
          else return;
          e.preventDefault();
        }}
        className="no-scrollbar overflow-x-auto overscroll-x-contain rounded-[12px] bg-tape focus:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-painter)]"
        style={{ height, scrollSnapType: 'x mandatory', paddingInline: `calc(50% - ${tickPx / 2}px)` }}
      >
        <div className="flex h-full" style={{ width: count * tickPx }}>
          {Array.from({ length: count }, (_, i) => {
            const v = min + i * step;
            const isMajor = major(v);
            const isMid = !isMajor && mid?.(v);
            const text = isMajor ? label?.(v) : null;
            return (
              <div key={i} className="relative h-full shrink-0" style={{ width: tickPx, scrollSnapAlign: 'center' }}>
                <span
                  className="absolute left-1/2 top-0 -translate-x-1/2 bg-ink"
                  style={{ width: isMajor ? 2 : 1, height: Math.round(height * (isMajor ? 0.4 : isMid ? 0.27 : 0.16)) }}
                />
                {text && (
                  <span
                    className="cond num absolute left-1/2 -translate-x-1/2 font-[800] leading-none text-ink"
                    style={{ top: Math.round(height * 0.4) + 6, fontSize: height >= 70 ? 15 : 14 }}
                  >
                    {text}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {/* the needle stays put; the blade moves under it */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 w-[3px] -translate-x-1/2 rounded-full bg-high"
        style={{ height }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -top-[7px] -translate-x-1/2 border-x-[7px] border-t-[8px] border-x-transparent border-t-high"
      />
      {ends ? (
        <>
          <button
            type="button"
            aria-label={ends.less}
            onClick={() => stepBy(-1)}
            className="absolute left-0 top-0 w-[46px] bg-[var(--color-panel)] text-[24px] font-medium leading-none"
            style={{ height }}
          >
            −
          </button>
          <button
            type="button"
            aria-label={ends.more}
            onClick={() => stepBy(1)}
            className="absolute right-0 top-0 w-[46px] bg-[var(--color-panel)] text-[24px] font-medium leading-none"
            style={{ height }}
          >
            +
          </button>
        </>
      ) : (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-12 rounded-l-[12px]"
            style={{ background: 'linear-gradient(to right, var(--color-panel), transparent)' }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-12 rounded-r-[12px]"
            style={{ background: 'linear-gradient(to left, var(--color-panel), transparent)' }}
          />
        </>
      )}
    </div>
  );
}
