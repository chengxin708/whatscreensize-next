'use client';

import { useId, useRef, useState } from 'react';
import { STANDARD_STAND_IN } from '@/lib/calculators';
import type { UnitType } from '@/types/calculator';
/**
 * The wall as seen from the couch, in perspective. Everything is placed in
 * metres and projected, so moving the seat back really does shrink the TV.
 */

const W = 960;
const H = 420;
const F = W / 2 / Math.tan((38 * Math.PI) / 180); // ~76° horizontal field of view
const HORIZON = 150;
const EYE = 1.05; // seated eye height, metres

const DIAG_TO_W = 0.8716 * 0.0254; // 16:9 width per diagonal inch, metres
const STAND_MIN_IN = 24;
const STAND_MAX_IN = 120;

interface Props {
  distanceM: number;
  size: number;
  tapedSize?: number | null;
  caption: string;
  /** off in the phone's pinned preview, where space is tight */
  showCaption?: boolean;
  tapedLabel?: string;
  /** label used when the outline is smaller than the TV and drawn over the screen */
  compareLabel?: string;
  sizeLabel: string;
  /** wall-mounted above the media console (no feet) or standing on it */
  placement?: 'wall' | 'stand';
  /** the visitor's real stand width; default is a stand a bit wider than the TV */
  consoleWidthM?: number;
  /** a specific TV being previewed: its real width and its own stand */
  model?: {
    widthIn: number | null;
    stand: { type: 'feet' | 'pedestal' | 'adjustable'; spanIn: number | null; altSpanIn: number | null } | null;
    position: 'wide' | 'narrow' | 'center' | null;
    /** its stand doesn't fit on the console */
    bad: boolean;
  };
  /**
   * Makes the console's ends draggable (and its right end a keyboard slider), like the phone's room view.
   * Called with the new width in inches, in whole inches or 5 cm steps.
   */
  standEdit?: {
    onChange: (inches: number) => void;
    unit: UnitType;
    /** the width as text, written on the console */
    label: string;
    /** accessible name of the slider, "TV stand width" */
    name: string;
  };
}

export function RoomScene({
  distanceM,
  size,
  tapedSize,
  caption,
  tapedLabel,
  compareLabel,
  sizeLabel,
  placement = 'wall',
  consoleWidthM,
  model,
  showCaption = true,
  standEdit,
}: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const d = Math.max(0.6, distanceM);
  const sx = (x: number) => W / 2 + (F * x) / d;
  const sy = (y: number) => HORIZON - (F * (y - EYE)) / d;
  const px = (m: number) => (F * m) / d;

  const tvW = model?.widthIn ? model.widthIn * 0.0254 : size * DIAG_TO_W;
  const tvH = (tvW * 9) / 16;
  const onStand = placement === 'stand';
  const consoleW = consoleWidthM ?? STANDARD_STAND_IN * 0.0254; // the same typical stand whatever the TV size
  const consoleH = 0.5;
  const feet = 0.07;
  // on a stand the TV sits on its feet; on the wall its center is at seated eye level (~1.07 m / 42 in),
  // but always clear of the console top
  const WALL_CENTER = 1.07;
  const WALL_GAP = 0.12;
  const tvBottom = onStand ? consoleH + feet : Math.max(consoleH + WALL_GAP, WALL_CENTER - tvH / 2);

  const floorY = sy(0);
  const tvRect = { x: sx(-tvW / 2), y: sy(tvBottom + tvH), w: px(tvW), h: px(tvH) };

  const taped = tapedSize && tapedSize !== size ? tapedSize * DIAG_TO_W : null;
  // a bigger outline is tape on the wall behind the TV; a smaller one is drawn over the screen
  const outlineOnTop = taped != null && taped < tvW;
  const tapeW = Math.min(10, Math.max(2, px(0.048))); // real tape is ~5 cm; capped so close seats don't get a slab
  const tapedH = taped ? (taped * 9) / 16 : 0;
  // on a stand outlines share the TV's bottom edge; on the wall they share its center
  const tapedBottom = onStand ? tvBottom : Math.max(consoleH + 0.03, tvBottom + tvH / 2 - tapedH / 2);
  const tapedRect = taped ? { x: sx(-taped / 2), y: sy(tapedBottom + tapedH), w: px(taped), h: px(tapedH) } : null;

  const lampX = -(Math.max(consoleW, tvW, taped ?? 0) / 2 + 0.55);

  // Keep the tallest outline and its label inside the frame: if they would poke out
  // of the top, tilt the view up (shift everything down). Sizes stay true to scale.
  const LABEL_ROOM = tapedLabel && !outlineOnTop ? 30 : 10;
  const top = Math.min(tvRect.y, tapedRect ? tapedRect.y - tapeW / 2 : Infinity) - LABEL_ROOM;
  const shift = Math.max(0, 8 - top);
  const labelX = tapedRect ? Math.max(8, tapedRect.x + tapeW) : 0;

  // dragging the console's ends: both move together, so it stays centred under the TV
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; side: 1 | -1; startIn: number; svgPerPx: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const consoleIn = consoleW / 0.0254;
  const snap = (inches: number) => {
    const v = standEdit?.unit === 'metric' ? (Math.round((inches * 2.54) / 5) * 5) / 2.54 : Math.round(inches);
    return Math.min(STAND_MAX_IN, Math.max(STAND_MIN_IN, v));
  };
  const nudge = (dir: 1 | -1) => standEdit?.onChange(snap(consoleIn + dir * (standEdit.unit === 'metric' ? 5 / 2.54 : 1)));
  const grip = (side: 1 | -1) => ({
    onPointerDown: (e: React.PointerEvent) => {
      const width = box.current?.getBoundingClientRect().width;
      if (!standEdit || !width) return;
      drag.current = { x: e.clientX, side, startIn: consoleIn, svgPerPx: W / width };
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const g = drag.current;
      if (!g || !standEdit) return;
      const metres = g.startIn * 0.0254 + (2 * (e.clientX - g.x) * g.side * g.svgPerPx) / (F / d);
      const next = snap(metres / 0.0254);
      if (next !== Math.round(consoleIn * 100) / 100) standEdit.onChange(next);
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
  // handle centres, in % of the picture, at the console's ends halfway up
  const gripTop = `${((sy(consoleH / 2) + shift) / H) * 100}%`;
  const gripAt = (side: 1 | -1) => `${(Math.min(W - 14, Math.max(14, sx((side * consoleW) / 2))) / W) * 100}%`;
  const gripCls =
    'absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none place-items-center focus:outline-none focus-visible:[&>span]:ring-[3px] focus-visible:[&>span]:ring-painter';
  const gripBar = (
    <span className={`grid h-9 w-4 place-items-center rounded-full bg-ink ${dragging ? '' : 'transition-colors hover:bg-[#2b3038]'}`}>
      <span className="h-3.5 w-[2px] rounded-full bg-white/80" />
    </span>
  );

  return (
    <figure className="m-0">
      <div ref={box} className={`relative ${standEdit ? 'select-none' : ''}`}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full h-auto rounded-[6px]" role="img" aria-label={caption}>
          <defs>
            <linearGradient id={`screen${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#222b38" />
              <stop offset="0.55" stopColor="#11151c" />
              <stop offset="1" stopColor="#0b0e13" />
            </linearGradient>
            <linearGradient id={`glare${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.07" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <clipPath id={`room${uid}`}>
              <rect width={W} height={H} rx="6" />
            </clipPath>
          </defs>
          <g clipPath={`url(#room${uid})`}>
            {/* wall + floor */}
            <rect width={W} height={H} fill="var(--color-wall)" />
            <g transform={`translate(0 ${shift.toFixed(1)})`}>
              {floorY + shift < H && <rect x={0} y={floorY} width={W} height={Math.max(0, H - floorY)} fill="var(--color-floor)" />}
              {floorY + shift < H && <rect x={0} y={floorY - px(0.09)} width={W} height={px(0.09)} fill="#f6f6f3" />}

              {/* floor lamp for scale */}
              <g fill="#9aa1a9">
                <rect x={sx(lampX) - px(0.012)} y={sy(1.45)} width={px(0.024)} height={px(1.45)} />
                <path
                  d={`M${sx(lampX - 0.18)} ${sy(1.45)} L${sx(lampX + 0.18)} ${sy(1.45)} L${sx(lampX + 0.12)} ${sy(1.75)} L${sx(lampX - 0.12)} ${sy(1.75)} Z`}
                  fill="#c5cad0"
                />
                <ellipse cx={sx(lampX)} cy={sy(0)} rx={px(0.16)} ry={px(0.025)} />
              </g>

              {/* media console (always there; the TV either stands on it or hangs above it) */}
              <g>
                <rect x={sx(-consoleW / 2)} y={sy(consoleH)} width={px(consoleW)} height={px(consoleH)} fill="#cfc6b8" />
                <rect x={sx(-consoleW / 2)} y={sy(consoleH)} width={px(consoleW)} height={px(0.03)} fill="#b9ae9d" />
                {standEdit ? (
                  <text
                    x={sx(0)}
                    y={sy(consoleH / 2)}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="var(--color-ink)"
                    fontSize={Math.min(22, Math.max(13, px(0.07)))}
                    fontWeight="700"
                  >
                    {standEdit.label}
                  </text>
                ) : (
                  <line
                    x1={sx(0)}
                    x2={sx(0)}
                    y1={sy(consoleH - 0.06)}
                    y2={sy(0.06)}
                    stroke="#b9ae9d"
                    strokeWidth={Math.max(1, px(0.008))}
                  />
                )}
              </g>

              {/* painter's tape outline of the bigger alternative, on the wall behind the TV */}
              {tapedRect && !outlineOnTop && (
                <g>
                  <rect
                    x={tapedRect.x}
                    y={tapedRect.y}
                    width={tapedRect.w}
                    height={tapedRect.h}
                    fill="none"
                    stroke="var(--color-painter)"
                    strokeOpacity="0.82"
                    strokeWidth={tapeW}
                  />
                  {tapedLabel && (
                    <text
                      x={labelX}
                      y={tapedRect.y - tapeW / 2 - 8}
                      fill="var(--color-painter)"
                      fontSize="17"
                      fontWeight="700"
                      style={{ fontVariationSettings: '"wdth" 80' }}
                    >
                      {tapedLabel}
                    </text>
                  )}
                </g>
              )}

              {/* the TV's own stand, only when it stands on the console */}
              {onStand &&
                (() => {
                  const color = model?.bad ? 'var(--color-high)' : '#2b3038';
                  const st = model?.stand;
                  const spanIn = st ? (model?.position === 'narrow' ? st.altSpanIn : st.spanIn) : null;
                  if (st && spanIn) {
                    const span = spanIn * 0.0254;
                    if (st.type === 'pedestal') {
                      return (
                        <g fill={color}>
                          <rect x={sx(-span / 2)} y={sy(consoleH + 0.015)} width={px(span)} height={px(0.015)} rx={px(0.005)} />
                          <rect x={sx(-0.04)} y={sy(tvBottom)} width={px(0.08)} height={px(feet - 0.015)} />
                        </g>
                      );
                    }
                    const foot = 0.06;
                    return (
                      <g fill={color}>
                        <rect x={sx(-span / 2)} y={sy(tvBottom)} width={px(foot)} height={px(feet)} />
                        <rect x={sx(span / 2 - foot)} y={sy(tvBottom)} width={px(foot)} height={px(feet)} />
                      </g>
                    );
                  }
                  // unknown stand: generic feet
                  return (
                    <g fill={color}>
                      <rect x={sx(-tvW * 0.32)} y={sy(tvBottom)} width={px(0.05)} height={px(feet)} />
                      <rect x={sx(tvW * 0.32) - px(0.05)} y={sy(tvBottom)} width={px(0.05)} height={px(feet)} />
                    </g>
                  );
                })()}
              <rect x={tvRect.x} y={tvRect.y} width={tvRect.w} height={tvRect.h} rx={Math.max(1.5, px(0.008))} fill="#05070a" />
              <rect
                x={tvRect.x + px(0.008)}
                y={tvRect.y + px(0.008)}
                width={Math.max(0, tvRect.w - px(0.016))}
                height={Math.max(0, tvRect.h - px(0.016))}
                fill={`url(#screen${uid})`}
              />
              <rect x={tvRect.x + tvRect.w * 0.15} y={tvRect.y} width={tvRect.w * 0.3} height={tvRect.h} fill={`url(#glare${uid})`} />
              {!outlineOnTop && (
                <text
                  x={tvRect.x + Math.max(8, px(0.04))}
                  y={tvRect.y + tvRect.h - Math.max(8, px(0.04))}
                  fill="#fff"
                  fillOpacity="0.7"
                  fontSize={Math.min(34, Math.max(14, px(0.09)))}
                  fontWeight="800"
                  style={{ fontVariationSettings: '"wdth" 66' }}
                >
                  {sizeLabel}
                </text>
              )}
              {/* smaller alternative: dashed outline over the screen */}
              {tapedRect && outlineOnTop && (
                <g>
                  <rect
                    x={tapedRect.x}
                    y={tapedRect.y}
                    width={tapedRect.w}
                    height={tapedRect.h}
                    fill="none"
                    stroke="#9cc0f5"
                    strokeWidth={Math.max(2, tapeW * 0.6)}
                    strokeDasharray="10 7"
                  />
                  {compareLabel && (
                    <text
                      x={tapedRect.x + tapeW + 6}
                      y={tapedRect.y + tapeW + 18}
                      fill="#9cc0f5"
                      fontSize="16"
                      fontWeight="700"
                      style={{ fontVariationSettings: '"wdth" 80' }}
                    >
                      {compareLabel}
                    </text>
                  )}
                </g>
              )}
            </g>
          </g>
        </svg>
        {standEdit && (
          <>
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              {...grip(-1)}
              className={gripCls}
              style={{ left: gripAt(-1), top: gripTop }}
            >
              {gripBar}
            </button>
            <button
              type="button"
              role="slider"
              aria-label={standEdit.name}
              aria-valuemin={STAND_MIN_IN}
              aria-valuemax={STAND_MAX_IN}
              aria-valuenow={Math.round(consoleIn)}
              aria-valuetext={standEdit.label}
              {...grip(1)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowUp') nudge(1);
                else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') nudge(-1);
                else return;
                e.preventDefault();
              }}
              className={gripCls}
              style={{ left: gripAt(1), top: gripTop }}
            >
              {gripBar}
            </button>
          </>
        )}
      </div>
      {showCaption && <figcaption className="mt-2 text-[14px] text-ink-3">{caption}</figcaption>}
    </figure>
  );
}
