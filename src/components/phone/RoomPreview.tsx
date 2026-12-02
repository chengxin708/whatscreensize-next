'use client';

import { useBox } from './useBox';
import { Dimension, DistanceMark, labelWidth } from './Marks';
import { STANDARD_STAND_IN } from '@/lib/calculators';

const DIAG_TO_W = 0.8716 * 0.0254; // 16:9 width per diagonal inch, metres

type Tone = 'good' | 'warn' | 'bad';
const TONE_TEXT: Record<Tone, string> = { good: 'text-deal', warn: 'text-[#6b4b00]', bad: 'text-high' };
const TONE_DOT: Record<Tone, string> = { good: 'bg-deal', warn: 'bg-tape-deep', bad: 'bg-high' };

/**
 * The wall, front on, drawn to whatever box it is given: the TV, the TV stand below it and,
 * while choosing a size, the other size as a dashed outline. Sitting farther back makes it
 * all smaller. The answer sits on top of it as chips, so it is always in view.
 */
export function RoomPreview({
  distanceM,
  size,
  otherSize,
  otherLabel,
  placement,
  standIn,
  answer,
  answerNote,
  from,
  note,
  mark,
}: {
  distanceM: number;
  size: number;
  /** the size being compared with, as a dashed outline */
  otherSize?: number | null;
  otherLabel?: string;
  placement: 'wall' | 'stand';
  standIn: number | null;
  /** "65"" and "Right size" */
  answer: string;
  answerNote: string;
  /** "From 9 ft" */
  from: string;
  /** does it look right with the stand */
  note: { tone: Tone; text: string };
  /**
   * What is being set right now, marked on the drawing: the distance as a side-on line that
   * grows as you move back (frac: 0 at the nearest seat, 1 at the farthest), or the TV stand's width.
   */
  mark?: { kind: 'distance'; label: string; frac: number } | { kind: 'stand'; label: string } | null;
}) {
  const { ref, box } = useBox<HTMLDivElement>();
  const onStand = placement === 'stand';

  const drawing = (() => {
    if (!box || box.w < 40 || box.h < 40) return null;
    const { w: W, h: H } = box;
    const tvW = size * DIAG_TO_W;
    const tvH = (tvW * 9) / 16;
    const standW = (standIn ?? STANDARD_STAND_IN) * 0.0254;
    const standH = 0.5;
    // on the stand the TV sits on its feet; on the wall its centre is at seated eye level, clear of the stand
    const tvBottom = onStand ? standH + 0.07 : Math.max(standH + 0.12, 1.07 - tvH / 2);
    const other = otherSize && otherSize !== size ? otherSize : null;
    const oW = other ? other * DIAG_TO_W : 0;
    const oH = (oW * 9) / 16;
    const oBottom = onStand ? tvBottom : Math.max(standH + 0.03, tvBottom + tvH / 2 - oH / 2);
    const top = Math.max(tvBottom + tvH, other ? oBottom + oH : 0);
    const widest = Math.max(tvW, standW, oW);
    const floor = Math.max(36, Math.round(H * 0.13));
    // px per metre: set by how far you sit, capped so everything stays in the box under the chips
    const k = Math.min((W * 0.92) / (distanceM * 1.25), (H - floor - 52) / top, (W - 24) / widest);
    const px = (m: number) => Math.round(m * k);
    const cx = W / 2;
    const tw = px(tvW);
    const foot = Math.max(3, px(0.035));
    return {
      floor,
      stand: { left: Math.round(cx - px(standW) / 2), bottom: floor, width: px(standW), height: px(standH) },
      tv: { left: Math.round(cx - tw / 2), bottom: floor + px(tvBottom), width: tw, height: px(tvH) },
      feet: onStand
        ? [Math.round(cx - tw * 0.36), Math.round(cx + tw * 0.36) - foot].map((left) => ({
            left,
            bottom: floor + px(standH),
            width: foot,
            height: Math.max(3, px(0.07)),
          }))
        : [],
      other: other ? { left: Math.round(cx - px(oW) / 2), bottom: floor + px(oBottom), width: px(oW), height: px(oH) } : null,
    };
  })();

  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden bg-wall">
      {drawing && (
        <div aria-hidden="true">
          <div className="absolute inset-x-0 bottom-0 border-t-[3px] border-[#f6f6f3] bg-floor" style={{ height: drawing.floor }} />
          <div className="absolute border-t-[3px] border-[#b9ae9d] bg-[#cfc6b8]" style={drawing.stand} />
          {drawing.feet.map((f, i) => (
            <div key={i} className="absolute bg-[#2b3038]" style={f} />
          ))}
          <div className="absolute rounded-[3px]" style={{ ...drawing.tv, background: 'linear-gradient(135deg, #222b38, #0b0e13 60%)' }} />
          {drawing.other && <div className="absolute rounded-[3px] border-[3px] border-dashed border-painter" style={drawing.other} />}
          {mark?.kind === 'stand' && (
            <div
              className="absolute flex items-center"
              style={{
                left: drawing.stand.left,
                width: drawing.stand.width,
                bottom: drawing.stand.bottom + Math.max(0, Math.round(drawing.stand.height / 2) - 8),
                height: 16,
              }}
            >
              <Dimension label={mark.label} outside={drawing.stand.width < labelWidth(mark.label) + 52} />
            </div>
          )}
        </div>
      )}
      <p
        aria-live="polite"
        className="absolute left-3 top-3 flex max-w-[60%] items-baseline gap-1.5 rounded-full bg-white px-3 py-[5px] leading-tight shadow-[0_1px_0_var(--color-line)]"
      >
        <span className="cond num text-[22px] font-[800] leading-none">{answer}</span>
        <span className="truncate text-[13px] text-ink-2">{answerNote}</span>
      </p>
      <div className="absolute right-3 top-3 flex flex-col items-end gap-1 text-[13px] leading-tight">
        {mark?.kind !== 'distance' && <p className="text-ink-2">{from}</p>}
        {otherSize != null && otherSize !== size && otherLabel && (
          <p className="flex items-center gap-1.5 font-semibold text-[#1f56a8]">
            <span aria-hidden="true" className="h-2.5 w-4 rounded-[2px] border-2 border-dashed border-painter" />
            {otherLabel}
          </p>
        )}
      </div>
      {mark?.kind === 'distance' ? (
        <DistanceMark label={mark.label} frac={mark.frac} from="seat" />
      ) : (
        <p
          className={`absolute bottom-1.5 left-3 flex max-w-[calc(100%-24px)] items-center gap-1.5 rounded-full bg-white px-2.5 py-[3px] text-[13px] font-semibold leading-tight ${TONE_TEXT[note.tone]}`}
        >
          <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-[2px] ${TONE_DOT[note.tone]}`} />
          <span className="truncate">{note.text}</span>
        </p>
      )}
    </div>
  );
}
