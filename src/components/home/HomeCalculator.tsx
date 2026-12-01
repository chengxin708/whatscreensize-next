'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { TapeMeasure } from '@/components/measure/TapeMeasure';
import { RoomScene } from '@/components/measure/RoomScene';
import { StepBar } from '@/components/flow/StepBar';
import { StandPicker } from './StandPicker';
import { rememberSize } from '@/components/site/NavLinks';
import { copyFor, formatDistance, type Lang } from '@/lib/i18n/copy';
import { hrefFor, tvSizePath } from '@/lib/i18n/paths';
import {
  DEFAULT_DISTANCE_M,
  STANDARD_STAND_IN,
  fovForDiagonal,
  tvSizeGuide,
  tvWidthIn,
} from '@/lib/calculators';
import { flowQuery } from '@/lib/flow';
import { balanceNote } from '@/lib/standNote';
import { useTvFlow } from '@/lib/useFlow';

interface Props {
  lang: Lang;
  /** sizes we have TVs for (step ② exists for these) */
  sizes: number[];
}

function nearestAvailable(size: number, sizes: number[]): number {
  if (sizes.length === 0) return size;
  return sizes.reduce((p, c) => (Math.abs(c - size) < Math.abs(p - size) ? c : p));
}

const QUICK_SIZES = [43, 50, 55, 65, 75, 85, 98, 115];
const TONE_DOT = { good: 'bg-deal', warn: 'bg-tape', bad: 'bg-high' } as const;

/** Step ①: how far you sit → what size, and where it will go. */
export function HomeCalculator({ lang, sizes }: Props) {
  const t = copyFor(lang);
  const { flow, update, ready } = useTvFlow();
  const meters = flow.d ?? DEFAULT_DISTANCE_M;
  const unit = flow.u;
  const [choice, setChoice] = useState<'recommended' | 'immersive'>('recommended');

  // Chinese visitors start in metric unless they already chose
  useEffect(() => {
    if (ready && lang === 'zh' && flow.d == null && flow.u === 'imperial') update({ u: 'metric' });
  }, [ready, lang, flow.d, flow.u, update]);

  // keep the address bar shareable (debounced while dragging the tape)
  const urlTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingUrl = useRef<string | null>(null);
  const writeUrl = useCallback(() => {
    if (urlTimer.current) clearTimeout(urlTimer.current);
    urlTimer.current = null;
    if (pendingUrl.current != null) window.history.replaceState(null, '', pendingUrl.current);
    pendingUrl.current = null;
  }, []);
  useEffect(() => {
    if (!ready) return;
    pendingUrl.current = `${window.location.pathname}${flowQuery({ ...flow, d: meters }, ['d', 'u', 'place', 'stand'])}`;
    if (urlTimer.current) clearTimeout(urlTimer.current);
    urlTimer.current = setTimeout(writeUrl, 300);
  }, [ready, flow, meters, writeUrl]);
  // a late replaceState during a client navigation would send the router back here,
  // so write the address bar now when the visitor follows a link, and drop the timer on unmount
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('a[href]')) writeUrl();
    };
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      if (urlTimer.current) clearTimeout(urlTimer.current);
    };
  }, [writeUrl]);

  const guide = useMemo(() => tvSizeGuide(meters), [meters]);
  const wanted = choice === 'immersive' && guide.immersive !== guide.recommended ? guide.immersive : guide.recommended;
  const size = nearestAvailable(wanted, sizes);
  const fov = Math.round(fovForDiagonal(meters, wanted));
  const distLabel = formatDistance(meters, unit, lang);

  useEffect(() => {
    if (ready && sizes.includes(size)) rememberSize(size);
  }, [ready, size, sizes]);

  const standIn = flow.stand;
  // on the wall or on the stand, the TV has to look right with the stand below it
  const standNote = balanceNote(t, { size: wanted, tvWidthIn: tvWidthIn(wanted), standIn, place: flow.place, unit, lang });

  const carry = flowQuery({ ...flow, d: meters, u: unit });
  const other = choice === 'recommended' ? guide.immersive : guide.recommended;
  const scene = (withCaption: boolean) => (
    <RoomScene
      distanceM={meters}
      size={wanted}
      tapedSize={other}
      sizeLabel={`${wanted}"`}
      tapedLabel={t.scene.taped(other)}
      compareLabel={t.scene.compare(other)}
      placement={flow.place}
      consoleWidthM={standIn != null ? standIn * 0.0254 : undefined}
      caption={t.scene.caption(distLabel)}
      showCaption={withCaption}
    />
  );

  // phones: after the visitor lets go of the tape, glide the page so the pinned tape + preview
  // sit at the top and the choices start right under them
  const pinStart = useRef<HTMLDivElement>(null);
  const settle = useCallback(() => {
    if (!window.matchMedia('(max-width: 767px)').matches) return;
    const el = pinStart.current;
    if (!el) return;
    const target = el.getBoundingClientRect().top + window.scrollY;
    if (window.scrollY >= target - 2) return; // already pinned
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
  }, []);

  return (
    <div>
      <StepBar lang={lang} step={1} size={size} />

      <section aria-labelledby="calc-title" className="pt-8 md:pt-10">
        <h1 id="calc-title" className="cond text-[44px] md:text-[72px] font-[820] leading-[0.98] tracking-[-0.01em] max-w-[16ch]">
          {t.home.title}
        </h1>
        <p className="mt-4 max-w-[58ch] text-[18px] text-ink-2">{t.home.lede}</p>

        {/* where the pinned panel starts; after using the tape on a phone the page settles here */}
        <div ref={pinStart} className="mt-8" aria-hidden="true" />
        {/* phones: tape + room preview stay pinned at the top while the choices below scroll */}
        <div className="max-md:sticky max-md:top-0 max-md:z-20 max-md:-mx-5 max-md:px-5 max-md:pt-2 max-md:pb-3 max-md:bg-white max-md:border-b max-md:border-line max-md:shadow-[0_6px_16px_-12px_rgba(22,26,34,0.35)]">
          <TapeMeasure
            meters={meters}
            onChange={(m) => update({ d: m })}
            unit={unit}
            onUnitChange={(u) => update({ u })}
            t={t}
            lang={lang}
            onRelease={settle}
          />
          <div className="md:hidden mt-1 overflow-hidden rounded-[14px]">{scene(false)}</div>
        </div>

        <div className="mt-6 md:mt-10 grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-start">
          <div aria-live="polite">
            <p className="text-[18px] text-ink-2">{t.home.answerPrefix}</p>
            <p className="cond num text-[60px] md:text-[104px] font-[840] leading-[0.92] tracking-[-0.015em]">
              {t.home.answerInch(wanted)}
            </p>
            <p className="mt-4 max-w-[38ch] text-[17px]">{t.home.why(distLabel, fov)}</p>

            <div className="mt-6">
              <p className="text-[15px] text-ink-2 mb-2">{t.home.sizeChoice}</p>
              <div className="seg" role="group" aria-label={t.home.sizeChoice}>
                <button type="button" aria-pressed={choice === 'recommended'} onClick={() => setChoice('recommended')}>
                  <span className="font-bold mr-2">{t.home.showSize(guide.recommended)}</span>
                  <span className="opacity-80">{t.fit.ideal}</span>
                </button>
                {/* at the far end both answers are the largest size; offer it once */}
                {guide.immersive !== guide.recommended && (
                  <button type="button" aria-pressed={choice === 'immersive'} onClick={() => setChoice('immersive')}>
                    <span className="font-bold mr-2">{t.home.showSize(guide.immersive)}</span>
                    <span className="opacity-80">{t.fit.immersive}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6">
              <StandPicker
                t={t}
                unit={unit}
                place={flow.place}
                onPlace={(place) => update({ place })}
                standIn={standIn}
                onChange={(v) => update({ stand: v })}
                defaultIn={STANDARD_STAND_IN}
              />
              {standNote && (
                <p className="mt-3 flex gap-2 text-[15px] max-w-[44ch]">
                  <span aria-hidden="true" className={`mt-[6px] h-2.5 w-2.5 shrink-0 rounded-[2px] ${TONE_DOT[standNote.tone]}`} />
                  <span>{standNote.text}</span>
                </p>
              )}
            </div>

            <div className="mt-8">
              {Math.abs(size - wanted) > 2 && <p className="mb-3 text-[15px] text-ink-2 max-w-[44ch]">{t.flow.noneAtSize(wanted, size)}</p>}
              <Link href={`${tvSizePath(lang, size)}${carry}`} className="btn !min-h-[52px] !px-6 !text-[17px]">
                {t.flow.next(size)}
              </Link>
            </div>
          </div>

          <div className="hidden md:block">{scene(true)}</div>
        </div>

        <div className="mt-12 border-t border-line pt-6">
          <p className="text-[15px] text-ink-2 mb-2">{t.flow.knowSize}</p>
          <ul className="seg">
            {QUICK_SIZES.filter((s) => sizes.includes(s)).map((s) => (
              <li key={s}>
                <Link href={`${hrefFor(lang, `/tv/${s}`)}${carry}`} className="num font-semibold">
                  {s}&quot;
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
