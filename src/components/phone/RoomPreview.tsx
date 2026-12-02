'use client';

import { useRef, useState } from 'react';
import { useBox } from './useBox';
import { DistanceMark } from './Marks';
import { STANDARD_STAND_IN } from '@/lib/calculators';
import { formatLength, type Copy, type Lang } from '@/lib/i18n/copy';
import type { UnitType } from '@/types/calculator';

const DIAG_TO_W = 0.8716 * 0.0254; // 16:9 width per diagonal inch, metres
const STAND_H = 0.5;
const STAND_MIN = 24;
const STAND_MAX = 120;
/** room beside the stand for its drag handles, px */
const GRIP_ROOM = 33;
/** the band above the drawing that holds the wall/stand switch, px */
const TOP_BAND = 60;
/** the scale always leaves room for an 85" TV on the wall and a 2.4 m stand, so ordinary changes don't rescale the room */
const BASE_WIDTH_M = 2.4;
const BASE_TOP_M = 1.68;

type Tone = 'good' | 'warn' | 'bad';
const TONE_TEXT: Record<Tone, string> = { good: 'text-deal', warn: 'text-[#6b4b00]', bad: 'text-high' };
const TONE_DOT: Record<Tone, string> = { good: 'bg-deal', warn: 'bg-tape-deep', bad: 'bg-high' };

export interface SizeChoice {
  key: string;
  size: number;
  /** "Right size", "Cinema feel" */
  label: string;
  on: boolean;
  select: () => void;
}

/**
 * The wall, front on, at a fixed scale: moving the seat does not zoom the room, so the only
 * thing that changes is the TV when the answer steps up a size. Everything is set where it
 * is drawn: the size on the TV's own screen, the stand's width by dragging its ends, wall or
 * stand in the corner. The distance runs along the floor.
 */
export function RoomPreview({
  t,
  lang,
  unit,
  size,
  choices,
  other,
  outline,
  placement,
  onPlacement,
  standIn,
  onStand,
  balance,
  distanceLabel,
  distanceFrac,
}: {
  t: Copy;
  lang: Lang;
  unit: UnitType;
  /** the size shown */
  size: number;
  /** the answers for this distance, picked on the TV itself */
  choices: SizeChoice[];
  /** any other size, from a list */
  other: { on: boolean; note: string; open: () => void };
  /** the answer not picked, as a dashed outline */
  outline: number | null;
  placement: 'wall' | 'stand';
  onPlacement: (p: 'wall' | 'stand') => void;
  /** null: not given yet, a typical stand is drawn */
  standIn: number | null;
  onStand: (inches: number) => void;
  /** does the TV look right with the stand, in a few words */
  balance: { tone: Tone; text: string };
  distanceLabel: string;
  /** 0 at the nearest seat, 1 at the farthest */
  distanceFrac: number;
}) {
  const { ref, box } = useBox<HTMLDivElement>();
  const onStandPlace = placement === 'stand';
  const stand = standIn ?? STANDARD_STAND_IN;
  // while an end of the stand is dragged the scale holds still, so the handle stays under the finger
  const drag = useRef<{ x: number; side: 1 | -1; startIn: number; k: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const drawing = (() => {
    if (!box || box.w < 40 || box.h < 40) return null;
    const { w: W, h: H } = box;
    const tvW = size * DIAG_TO_W;
    const tvH = (tvW * 9) / 16;
    const standW = stand * 0.0254;
    // on the stand the TV sits on its feet; on the wall its centre is at seated eye level, clear of the stand
    const tvBottom = onStandPlace ? STAND_H + 0.07 : Math.max(STAND_H + 0.12, 1.07 - tvH / 2);
    const o = outline && outline !== size ? outline : null;
    const oW = o ? o * DIAG_TO_W : 0;
    const oH = (oW * 9) / 16;
    const oBottom = onStandPlace ? tvBottom : Math.max(STAND_H + 0.03, tvBottom + tvH / 2 - oH / 2);
    const top = Math.max(BASE_TOP_M, tvBottom + tvH, o ? oBottom + oH : 0);
    const widest = Math.max(BASE_WIDTH_M, standW, tvW, oW);
    const floor = Math.max(38, Math.round(H * 0.12));
    const k = drag.current?.k ?? Math.min((W - 2 * GRIP_ROOM) / widest, (H - floor - TOP_BAND) / top);
    const px = (m: number) => Math.round(m * k);
    const cx = W / 2;
    const tw = px(tvW);
    const sw = px(standW);
    const foot = Math.max(3, px(0.035));
    return {
      W,
      H,
      k,
      floor,
      stand: { left: Math.round(cx - sw / 2), bottom: floor, width: sw, height: px(STAND_H) },
      tv: { left: Math.round(cx - tw / 2), bottom: floor + px(tvBottom), width: tw, height: px(tvH) },
      feet: onStandPlace
        ? [Math.round(cx - tw * 0.36), Math.round(cx + tw * 0.36) - foot].map((left) => ({
            left,
            bottom: floor + px(STAND_H),
            width: foot,
            height: Math.max(3, px(0.07)),
          }))
        : [],
      outline: o ? { left: Math.round(cx - px(oW) / 2), bottom: floor + px(oBottom), width: px(oW), height: px(oH) } : null,
    };
  })();

  // the stand moves in whole inches, or 5 cm steps
  const snap = (inches: number) => {
    const v = unit === 'metric' ? (Math.round((inches * 2.54) / 5) * 5) / 2.54 : Math.round(inches);
    return Math.min(STAND_MAX, Math.max(STAND_MIN, v));
  };
  const nudge = (dir: 1 | -1) => onStand(snap(stand + dir * (unit === 'metric' ? 5 / 2.54 : 1)));
  const grip = (side: 1 | -1) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (!drawing) return;
      drag.current = { x: e.clientX, side, startIn: stand, k: drawing.k };
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const d = drag.current;
      if (!d || !drawing) return;
      // both ends move together, so the stand stays centred under the TV
      const widthM = d.startIn * 0.0254 + (2 * (e.clientX - d.x) * d.side) / d.k;
      const reach = (drawing.W - 2 * GRIP_ROOM) / d.k; // as wide as the handles can go at this scale
      const next = snap(Math.min(widthM, reach) / 0.0254);
      if (next !== stand) onStand(next);
    },
    onPointerUp: () => {
      drag.current = null;
      setDragging(false);
    },
    onPointerCancel: () => {
      drag.current = null;
      setDragging(false);
    },
  });
  const standLabel = formatLength(stand, unit, lang);
  // the size buttons sit on the TV's screen
  const textWidth = (label: string) => [...label].reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 11 : 6.2), 0);
  const buttonsWidth =
    choices.reduce((n, c) => n + Math.max(52, textWidth(c.label) + 16), 0) +
    Math.max(44, textWidth(other.on ? other.note : t.cam.other) + 18) +
    8;
  // just above the TV (and the dashed outline) when it is too small to hold them and there is room
  // under the row with the wall/stand switch; otherwise centred on the screen, overhanging a little
  const aboveTv = drawing
    ? Math.max(drawing.tv.bottom + drawing.tv.height, drawing.outline ? drawing.outline.bottom + drawing.outline.height : 0) + 6
    : 0;
  const fits = drawing != null && drawing.tv.width + 24 >= buttonsWidth && drawing.tv.height >= 56;
  const onTv = fits || (drawing != null && aboveTv > drawing.H - TOP_BAND - 46);
  const ease = dragging ? '' : 'transition-[left,bottom,width,height] duration-200 motion-reduce:transition-none';
  const gripBar = (
    <span className="grid h-9 w-4 place-items-center rounded-full bg-ink">
      <span className="h-3.5 w-[2px] rounded-full bg-white/80" />
    </span>
  );
  const gripCls =
    'absolute grid h-11 w-11 cursor-ew-resize touch-none place-items-center focus:outline-none focus-visible:[&>span]:ring-[3px] focus-visible:[&>span]:ring-painter';

  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden bg-wall select-none">
      {drawing && (
        <>
          <div aria-hidden="true">
            <div className="absolute inset-x-0 bottom-0 border-t-[3px] border-[#f6f6f3] bg-floor" style={{ height: drawing.floor }} />
            {drawing.feet.map((f, i) => (
              <div key={i} className="absolute bg-[#2b3038]" style={f} />
            ))}
            <div
              className={`absolute rounded-[3px] ${ease}`}
              style={{ ...drawing.tv, background: 'linear-gradient(135deg, #222b38, #0b0e13 60%)' }}
            />
            {drawing.outline && (
              <div className={`absolute rounded-[3px] border-2 border-dashed border-painter ${ease}`} style={drawing.outline} />
            )}
          </div>

          {/* the size, picked on the TV itself */}
          <div
            role="radiogroup"
            aria-label={t.home.sizeChoice}
            className={`absolute flex -translate-x-1/2 gap-0.5 rounded-[14px] bg-[rgba(22,26,34,0.88)] p-0.5 ${onTv ? 'translate-y-1/2' : ''}`}
            style={{
              left: '50%',
              bottom: onTv ? drawing.tv.bottom + Math.round(drawing.tv.height / 2) : aboveTv,
            }}
          >
            {choices.map((c) => (
              <button
                key={c.key}
                type="button"
                role="radio"
                aria-checked={c.on}
                onClick={c.select}
                className={`flex h-11 min-w-[52px] flex-col items-center justify-center rounded-[12px] px-2 leading-none ${
                  c.on ? 'bg-white text-ink' : 'text-white'
                }`}
              >
                <span className="cond num text-[19px] font-[840]">{c.size}&quot;</span>
                <span className="mt-0.5 whitespace-nowrap text-[11px] font-semibold">{c.label}</span>
              </button>
            ))}
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={t.cam.otherSizes}
              onClick={other.open}
              className={`flex h-11 min-w-[44px] flex-col items-center justify-center rounded-[12px] px-2 leading-none ${
                other.on ? 'bg-white text-ink' : 'text-white'
              }`}
            >
              {other.on ? (
                <>
                  <span className="cond num text-[19px] font-[840]">{size}&quot;</span>
                  <span className="mt-0.5 whitespace-nowrap text-[11px] font-semibold">{other.note}</span>
                </>
              ) : (
                <span className="whitespace-nowrap text-[12px] font-semibold">{t.cam.other}</span>
              )}
            </button>
          </div>

          {/* the TV stand: its width is written on it, and its ends drag */}
          <div className="absolute grid place-items-center border-t-[3px] border-[#b9ae9d] bg-[#cfc6b8]" style={drawing.stand}>
            <span aria-hidden="true" className="num whitespace-nowrap text-[13px] font-bold leading-none text-ink">
              {standLabel}
            </span>
          </div>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            {...grip(-1)}
            className={gripCls}
            style={{ left: drawing.stand.left - GRIP_ROOM, bottom: drawing.floor + Math.round(drawing.stand.height / 2) - 22 }}
          >
            {gripBar}
          </button>
          <button
            type="button"
            role="slider"
            aria-label={t.stand.width}
            aria-valuemin={STAND_MIN}
            aria-valuemax={STAND_MAX}
            aria-valuenow={Math.round(stand)}
            aria-valuetext={standLabel}
            {...grip(1)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowUp') nudge(1);
              else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') nudge(-1);
              else return;
              e.preventDefault();
            }}
            className={gripCls}
            style={{
              left: drawing.stand.left + drawing.stand.width - 11,
              bottom: drawing.floor + Math.round(drawing.stand.height / 2) - 22,
            }}
          >
            {gripBar}
          </button>
        </>
      )}

      {/* wall or stand, and whether the two look right together */}
      <div className="absolute inset-x-3 top-2 flex items-center justify-between gap-2">
        <div
          role="group"
          aria-label={t.stand.label}
          className="flex shrink-0 rounded-full bg-white p-[2px] shadow-[0_1px_0_var(--color-line)]"
        >
          {(['wall', 'stand'] as const).map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={placement === p}
              onClick={() => onPlacement(p)}
              className={`h-11 min-w-[52px] rounded-full px-3 text-[14px] font-semibold whitespace-nowrap ${
                placement === p ? 'bg-ink text-white' : 'text-ink-2'
              }`}
            >
              {p === 'wall' ? t.cam.wallShort : t.cam.standShort}
            </button>
          ))}
        </div>
        <p
          aria-live="polite"
          className={`flex min-w-0 items-center gap-1.5 text-[13px] font-semibold leading-tight ${TONE_TEXT[balance.tone]}`}
        >
          <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-[2px] ${TONE_DOT[balance.tone]}`} />
          <span className="truncate">{balance.text}</span>
        </p>
      </div>

      <DistanceMark label={distanceLabel} frac={distanceFrac} from="seat" />
    </div>
  );
}
