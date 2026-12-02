'use client';

import { useBox } from './useBox';
import { DistanceMark } from './Marks';
import type { ScreenClass } from '@/lib/reco/monitorPicks';

type Tone = 'good' | 'warn' | 'bad';
const TONE_TEXT: Record<Tone, string> = { good: 'text-deal', warn: 'text-[#6b4b00]', bad: 'text-high' };
const TONE_DOT: Record<Tone, string> = { good: 'bg-deal', warn: 'bg-tape-deep', bad: 'bg-high' };

/** Width and height in metres of the monitor drawn for each screen choice. */
function screenSize(sc: ScreenClass): { w: number; h: number } {
  if (sc === 'wide') return { w: 34 * 0.9224 * 0.0254, h: 34 * 0.3861 * 0.0254 }; // 34" 21:9
  const d = sc === '24' ? 24 : sc === '32' ? 32 : 27;
  return { w: d * 0.8716 * 0.0254, h: d * 0.4903 * 0.0254 };
}

/**
 * The desk, front on: the monitor at the size being considered, bigger the closer you sit.
 * The answer (what to buy for it to look sharp from here) sits on top as chips.
 */
export function DeskPreview({
  distanceCm,
  screen,
  screenLabel,
  answer,
  answerNote,
  from,
  note,
  mark,
}: {
  distanceCm: number;
  screen: ScreenClass;
  /** printed on the screen, e.g. 27" */
  screenLabel: string;
  answer: string;
  answerNote: string;
  from: string;
  note: { tone: Tone; text: string };
  /** while setting the distance: eye |← 28 in →| screen, longer the farther back (frac 0 to 1) */
  mark?: { label: string; frac: number } | null;
}) {
  const { ref, box } = useBox<HTMLDivElement>();
  const drawing = (() => {
    if (!box || box.w < 40 || box.h < 40) return null;
    const { w: W, h: H } = box;
    const m = screenSize(screen);
    const lift = 0.11; // screen's bottom edge above the desk
    const desk = Math.max(34, Math.round(H * 0.14));
    const k = Math.min((W * 0.92) / ((distanceCm / 100) * 1.4), (H - desk - 56) / (lift + m.h), (W - 24) / m.w);
    const px = (v: number) => Math.round(v * k);
    const cx = W / 2;
    const w = px(m.w);
    const base = px(0.24);
    const neck = Math.max(4, px(0.045));
    return {
      desk,
      base: { left: Math.round(cx - base / 2), bottom: desk, width: base, height: Math.max(3, px(0.014)) },
      neck: { left: Math.round(cx - neck / 2), bottom: desk, width: neck, height: px(lift) + 2 },
      screen: { left: Math.round(cx - w / 2), bottom: desk + px(lift), width: w, height: px(m.h) },
      font: Math.min(22, Math.max(12, Math.round(px(m.h) * 0.16))),
    };
  })();

  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden bg-wall">
      {drawing && (
        <div aria-hidden="true">
          <div className="absolute inset-x-0 bottom-0 border-t-[3px] border-[#b9ae9d] bg-[#cfc6b8]" style={{ height: drawing.desk }} />
          <div className="absolute bg-[#2b3038]" style={drawing.neck} />
          <div className="absolute rounded-t-[2px] bg-[#2b3038]" style={drawing.base} />
          <div
            className="absolute flex items-end rounded-[4px] border-[3px] border-[#05070a]"
            style={{ ...drawing.screen, background: 'linear-gradient(135deg, #222b38, #0b0e13 60%)' }}
          >
            <span className="cond num px-1.5 pb-1 font-[800] leading-none text-white/70" style={{ fontSize: drawing.font }}>
              {screenLabel}
            </span>
          </div>
        </div>
      )}
      <p
        aria-live="polite"
        className="absolute left-3 top-3 flex max-w-[62%] items-baseline gap-1.5 rounded-full bg-white px-3 py-[5px] leading-tight shadow-[0_1px_0_var(--color-line)]"
      >
        <span className="cond num whitespace-nowrap text-[22px] font-[800] leading-none">{answer}</span>
        <span className="truncate text-[13px] text-ink-2">{answerNote}</span>
      </p>
      {!mark && <p className="absolute right-3 top-4 text-[13px] leading-tight text-ink-2">{from}</p>}
      {mark ? (
        <DistanceMark label={mark.label} frac={mark.frac} from="eye" />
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
