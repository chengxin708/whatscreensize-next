'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { formatDistance, type Copy, type Lang } from '@/lib/i18n/copy';
import type { UnitType } from '@/types/calculator';

const IN_PER_M = 39.3701;

interface Range {
  min: number;
  max: number;
  step: number; // in display units (inches or centimetres)
}

const RANGES: Record<UnitType, Range> = {
  imperial: { min: 36, max: 240, step: 1 },
  metric: { min: 90, max: 600, step: 5 },
};

const toUnits = (m: number, unit: UnitType) => (unit === 'imperial' ? Math.round(m * IN_PER_M) : Math.round((m * 100) / 5) * 5);
const toMeters = (v: number, unit: UnitType) => (unit === 'imperial' ? v / IN_PER_M : v / 100);

interface Props {
  meters: number;
  onChange: (m: number) => void;
  unit: UnitType;
  onUnitChange: (u: UnitType) => void;
  t: Copy;
  lang: Lang;
  /** smaller layout for the monitor page */
  range?: Partial<Record<UnitType, Range>>;
  /** custom readout, e.g. "28 in" for desk distances */
  format?: (m: number, unit: UnitType) => string;
  /** the visitor let go of the hook or tapped − / + */
  onRelease?: () => void;
  /** what the two unit buttons say when the default "ft / in" and "meters" are wrong (desk distances) */
  unitLabels?: Record<UnitType, string>;
}

const CASE = 78; // tape case size, px
const HEIGHT = 104;
const BLADE_TOP = 38;
const BLADE_H = 34;

export function TapeMeasure({ meters, onChange, unit, onUnitChange, t, lang, range, format, onRelease, unitLabels }: Props) {
  const r = { ...RANGES, ...range }[unit];
  const value = Math.min(r.max, Math.max(r.min, toUnits(meters, unit)));
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const dragging = useRef(false);
  const inputId = useId();

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Like a real tape: the blade's length on screen is the distance (0 at the case mouth),
  // the markings are printed from the hook, and new blade comes out of the case.
  const x0 = CASE - 6; // where the blade leaves the case
  const xEnd = Math.max(x0 + 40, width - 18);
  const span = xEnd - x0 - 10;
  const pxPerUnit = span / r.max;
  const unitsPerM = unit === 'imperial' ? IN_PER_M : 100;

  // the hook glides to a new reading instead of jumping, and slides out of the case on first show
  const [shownM, setShownM] = useState(() => toMeters(r.min, unit));
  const shownRef = useRef(shownM);
  const introEnd = useRef<number | null>(null);
  useEffect(() => {
    const target = toMeters(value, unit);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || dragging.current) {
      shownRef.current = target;
      setShownM(target);
      introEnd.current = 0;
      return;
    }
    const now = performance.now();
    if (introEnd.current == null) introEnd.current = now + 900;
    const dur = Math.max(200, introEnd.current - now);
    const from = shownRef.current;
    if (Math.abs(from - target) < 1e-4) return;
    let raf = 0;
    const step = (ts: number) => {
      const p = Math.min(1, (ts - now) / dur);
      const v = from + (target - from) * (1 - Math.pow(1 - p, 3));
      shownRef.current = v;
      setShownM(v);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, unit]);

  const xv = x0 + shownM * unitsPerM * pxPerUnit; // the hook

  const setFromClientX = useCallback(
    (clientX: number) => {
      const rect = wrapRef.current?.getBoundingClientRect();
      if (!rect) return;
      const raw = (clientX - rect.left - x0) / pxPerUnit;
      const snapped = Math.round(raw / r.step) * r.step;
      onChange(toMeters(Math.min(r.max, Math.max(r.min, snapped)), unit));
    },
    [onChange, r.max, r.min, r.step, pxPerUnit, unit, x0]
  );

  const nudge = (dir: 1 | -1) => {
    const next = Math.min(r.max, Math.max(r.min, value + dir * r.step));
    onChange(toMeters(next, unit));
    onRelease?.();
  };

  // a dual-scale blade, no numbers: inches along the top edge, centimetres along the bottom,
  // both counted from the hook; minor marks drop out when they'd crowd
  const pxPerM = pxPerUnit * unitsPerM;
  const pxIn = pxPerM / IN_PER_M;
  const pxCm = pxPerM / 100;
  const top: Array<{ x: number; h: number }> = [];
  const bottom: Array<{ x: number; h: number }> = [];
  if (width > 0) {
    const inches = Math.floor(shownM * IN_PER_M);
    for (let k = 1; k <= inches; k++) {
      const foot = k % 12 === 0;
      const half = k % 6 === 0;
      if (!foot && !half && pxIn < 3) continue;
      if (!foot && pxIn * 6 < 4) continue;
      top.push({ x: xv - k * pxIn, h: foot ? 13 : half ? 9 : 5 });
    }
    const cmStep = pxCm >= 4 ? 1 : pxCm * 5 >= 4 ? 5 : 10;
    const cms = Math.floor(shownM * 100);
    for (let c = cmStep; c <= cms; c += cmStep) {
      const metre = c % 100 === 0;
      const half = c % 50 === 0;
      const ten = c % 10 === 0;
      bottom.push({ x: xv - c * pxCm, h: metre ? 13 : half ? 10 : ten ? 7 : 4 });
    }
  }

  const other: UnitType = unit === 'imperial' ? 'metric' : 'imperial';
  const readout = format ? format(meters, unit) : formatDistance(meters, unit, lang);
  const secondary = format ? format(meters, other) : formatDistance(meters, other, lang);

  return (
    <div className="tape">
      <div className="flex items-center justify-between gap-2 md:flex-wrap md:items-end md:gap-x-6 md:gap-y-3">
        <div className="min-w-0">
          <label htmlFor={inputId} className="max-md:sr-only block text-[15px] text-ink-2">
            {t.tape.label}
          </label>
          <div className="flex items-baseline gap-3">
            <output htmlFor={inputId} className="cond num whitespace-nowrap text-[34px] md:text-[64px] font-[820] leading-[1.05]">
              {readout}
            </output>
            <span className="hidden md:inline text-[17px] text-ink-3 num">{secondary}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 md:gap-3">
          <div className="seg max-md:[&_button]:!px-3" role="group" aria-label={t.cam.units}>
            <button type="button" aria-pressed={unit === 'imperial'} onClick={() => onUnitChange('imperial')}>
              <span className="md:hidden">{unitLabels?.imperial ?? t.tape.unitImperialShort}</span>
              <span className="hidden md:inline">{unitLabels?.imperial ?? t.tape.unitImperial}</span>
            </button>
            <button type="button" aria-pressed={unit === 'metric'} onClick={() => onUnitChange('metric')}>
              <span className="md:hidden">{unitLabels?.metric ?? t.tape.unitMetricShort}</span>
              <span className="hidden md:inline">{unitLabels?.metric ?? t.tape.unitMetric}</span>
            </button>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => nudge(-1)}
              aria-label={t.tape.less}
              className="w-10 h-10 md:w-11 md:h-11 rounded-full text-[22px] leading-none shadow-[inset_0_0_0_1px_var(--color-line-strong)] hover:bg-[#f1f3f5]"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => nudge(1)}
              aria-label={t.tape.more}
              className="w-10 h-10 md:w-11 md:h-11 rounded-full text-[22px] leading-none shadow-[inset_0_0_0_1px_var(--color-line-strong)] hover:bg-[#f1f3f5]"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div
        ref={wrapRef}
        className="relative mt-3 select-none touch-none cursor-grab active:cursor-grabbing"
        style={{ height: HEIGHT }}
        onPointerDown={(e) => {
          dragging.current = true;
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          setFromClientX(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && setFromClientX(e.clientX)}
        onPointerUp={() => {
          if (!dragging.current) return;
          dragging.current = false;
          onRelease?.();
        }}
        onPointerCancel={() => (dragging.current = false)}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden="true" className="block overflow-visible">
            {/* track the blade can still be pulled along */}
            <line
              x1={xv}
              x2={xEnd}
              y1={BLADE_TOP + BLADE_H / 2}
              y2={BLADE_TOP + BLADE_H / 2}
              stroke="var(--color-line-strong)"
              strokeWidth="1.5"
              strokeDasharray="2 6"
            />
            {/* blade */}
            <g>
              <rect x={x0} y={BLADE_TOP} width={Math.max(0, xv - x0)} height={BLADE_H} fill="var(--color-tape)" />
              <rect x={x0} y={BLADE_TOP} width={Math.max(0, xv - x0)} height={2} fill="var(--color-tape-deep)" />
              {top.map((tk, i) => (
                <line key={`t${i}`} x1={tk.x} x2={tk.x} y1={BLADE_TOP} y2={BLADE_TOP + tk.h} stroke="#161a22" strokeWidth={tk.h >= 13 ? 1.5 : 1} />
              ))}
              {bottom.map((tk, i) => (
                <line
                  key={`b${i}`}
                  x1={tk.x}
                  x2={tk.x}
                  y1={BLADE_TOP + BLADE_H}
                  y2={BLADE_TOP + BLADE_H - tk.h}
                  stroke="#161a22"
                  strokeWidth={tk.h >= 13 ? 1.5 : 1}
                />
              ))}
              {/* hook at the end of the blade — the handle */}
              <rect x={xv - 1} y={BLADE_TOP - 8} width={7} height={BLADE_H + 16} rx={1.5} fill="#2b3038" />
              <rect
                className="tape-hook-ring"
                x={xv - 7}
                y={BLADE_TOP - 14}
                width={19}
                height={BLADE_H + 28}
                rx={6}
                fill="none"
                stroke="var(--color-painter)"
                strokeWidth="3"
                opacity="0"
              />
            </g>
            {/* case */}
            <rect x={0} y={HEIGHT - CASE - 6} width={CASE} height={CASE} rx={16} fill="#161a22" />
            <circle cx={CASE / 2} cy={HEIGHT - CASE / 2 - 6} r={21} fill="none" stroke="var(--color-tape)" strokeWidth="6" />
            <circle cx={CASE / 2} cy={HEIGHT - CASE / 2 - 6} r={6} fill="var(--color-tape)" />
            <rect x={CASE - 10} y={BLADE_TOP - 2} width={10} height={BLADE_H + 4} rx={2} fill="#2b3038" />
          </svg>
        )}
        <input
          id={inputId}
          type="range"
          className="sr-only"
          min={r.min}
          max={r.max}
          step={r.step}
          value={value}
          aria-valuetext={readout}
          onChange={(e) => onChange(toMeters(Number(e.target.value), unit))}
        />
      </div>
    </div>
  );
}
