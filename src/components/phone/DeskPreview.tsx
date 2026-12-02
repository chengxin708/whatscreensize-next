'use client';

import { useBox } from './useBox';
import { DistanceMark } from './Marks';
import type { Copy } from '@/lib/i18n/copy';
import { SCREEN_CLASSES, type ScreenClass } from '@/lib/reco/monitorPicks';

type Tone = 'good' | 'warn' | 'bad';
const TONE_DOT: Record<Tone, string> = { good: 'bg-[#4fd08d]', warn: 'bg-tape', bad: 'bg-[#ff8d80]' };
/** the row of screen choices above the drawing, px */
const TOP_BAND = 62;
const LIFT = 0.11; // the screen's bottom edge above the desk, metres

/** Width and height in metres of the monitor drawn for each screen choice. */
function screenSize(sc: ScreenClass): { w: number; h: number } {
  if (sc === 'wide') return { w: 34 * 0.9224 * 0.0254, h: 34 * 0.3861 * 0.0254 }; // 34" 21:9
  const d = sc === '24' ? 24 : sc === '32' ? 32 : 27;
  return { w: d * 0.8716 * 0.0254, h: d * 0.4903 * 0.0254 };
}

/**
 * The desk, front on, at a fixed scale: moving back does not zoom it, only choosing a
 * different screen changes the monitor. The screen size is picked in the row above it, and
 * what looks sharp from here is written on the screen. The distance runs along the desk.
 */
export function DeskPreview({
  t,
  screen,
  onScreen,
  headline,
  detail,
  tone,
  distanceLabel,
  distanceFrac,
}: {
  t: Copy;
  screen: ScreenClass;
  onScreen: (s: ScreenClass) => void;
  /** on the screen, large: 27" or "125 PPI" */
  headline: string;
  /** on the screen, under it: what looks sharp from here, one point per line */
  detail: string;
  tone: Tone;
  distanceLabel: string;
  /** 0 at the nearest seat, 1 at the farthest */
  distanceFrac: number;
}) {
  const { ref, box } = useBox<HTMLDivElement>();
  const drawing = (() => {
    if (!box || box.w < 40 || box.h < 40) return null;
    const { w: W, h: H } = box;
    const m = screenSize(screen);
    const desk = Math.max(38, Math.round(H * 0.13));
    // sized for the widest and the tallest choice, so switching never rescales the desk
    const k = Math.min((W - 32) / 0.8, (H - desk - TOP_BAND) / (LIFT + 0.4));
    const px = (v: number) => Math.round(v * k);
    const cx = W / 2;
    const w = px(m.w);
    const base = px(0.24);
    const neck = Math.max(4, px(0.045));
    return {
      desk,
      base: { left: Math.round(cx - base / 2), bottom: desk, width: base, height: Math.max(3, px(0.014)) },
      neck: { left: Math.round(cx - neck / 2), bottom: desk, width: neck, height: px(LIFT) + 2 },
      screen: { left: Math.round(cx - w / 2), bottom: desk + px(LIFT), width: w, height: px(m.h) },
    };
  })();

  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden bg-wall">
      {drawing && (
        <>
          <div aria-hidden="true">
            <div className="absolute inset-x-0 bottom-0 border-t-[3px] border-[#b9ae9d] bg-[#cfc6b8]" style={{ height: drawing.desk }} />
            <div className="absolute bg-[#2b3038]" style={drawing.neck} />
            <div className="absolute rounded-t-[2px] bg-[#2b3038]" style={drawing.base} />
          </div>
          <div
            aria-live="polite"
            className="absolute flex flex-col items-center justify-center overflow-hidden rounded-[4px] border-[3px] border-[#05070a] px-2 text-center text-white transition-[left,width,height] duration-200 motion-reduce:transition-none"
            style={{ ...drawing.screen, background: 'linear-gradient(135deg, #222b38, #0b0e13 60%)' }}
          >
            <p className="cond num text-[30px] font-[840] leading-none">{headline}</p>
            <p className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-snug text-white/85">
              <span aria-hidden="true" className={`mt-[5px] h-2 w-2 shrink-0 rounded-full ${TONE_DOT[tone]}`} />
              <span className="whitespace-pre-line text-left">{detail}</span>
            </p>
          </div>
        </>
      )}

      {/* which screen size */}
      <div
        role="radiogroup"
        aria-label={t.mon.screenLabel}
        className="absolute inset-x-3 top-2 grid grid-cols-5 gap-1 rounded-full bg-white p-[2px] shadow-[0_1px_0_var(--color-line)]"
      >
        {SCREEN_CLASSES.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={screen === s}
            aria-label={t.mon.screen[s]}
            onClick={() => onScreen(s)}
            className={`num h-11 min-w-0 truncate rounded-full px-0.5 text-[14px] font-semibold ${screen === s ? 'bg-ink text-white' : 'text-ink-2'}`}
          >
            {t.cam.screenShort[s]}
          </button>
        ))}
      </div>

      <DistanceMark label={distanceLabel} frac={distanceFrac} from="eye" />
    </div>
  );
}
