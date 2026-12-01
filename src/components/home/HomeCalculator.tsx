'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { TapeMeasure } from '@/components/measure/TapeMeasure';
import { RoomScene } from '@/components/measure/RoomScene';
import { StepBar } from '@/components/flow/StepBar';
import { WizardFrame, goWizard, useWizardStep } from '@/components/flow/Wizard';
import { RulerPicker } from '@/components/measure/RulerPicker';
import { StandPicker } from './StandPicker';
import { rememberSize } from '@/components/site/NavLinks';
import { copyFor, formatDistance, formatLength, type Lang } from '@/lib/i18n/copy';
import { hrefFor, tvSizePath } from '@/lib/i18n/paths';
import { DEFAULT_DISTANCE_M, STANDARD_STAND_IN, fovForDiagonal, tvSizeGuide, tvWidthIn } from '@/lib/calculators';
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
    if (pendingUrl.current != null) window.history.replaceState(window.history.state, '', pendingUrl.current + window.location.hash);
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

  const noneNote = Math.abs(size - wanted) > 2 ? t.flow.noneAtSize(wanted, size) : null;
  const standNoteEl = (
    <p className="mt-3 flex gap-2 text-[15px] max-w-[44ch]">
      <span aria-hidden="true" className={`mt-[6px] h-2.5 w-2.5 shrink-0 rounded-[2px] ${TONE_DOT[standNote.tone]}`} />
      <span>{standNote.text}</span>
    </p>
  );
  const standPickerFor = (hideLabel: boolean) => (
    <StandPicker
      hideLabel={hideLabel}
      t={t}
      unit={unit}
      place={flow.place}
      onPlace={(place) => update({ place })}
      standIn={standIn}
      onChange={(v) => update({ stand: v })}
      defaultIn={STANDARD_STAND_IN}
    />
  );
  const standPicker = standPickerFor(false);
  const tape = (
    <TapeMeasure meters={meters} onChange={(m) => update({ d: m })} unit={unit} onUnitChange={(u) => update({ u })} t={t} lang={lang} />
  );
  const quickSizes = (
    <ul className="seg">
      {QUICK_SIZES.filter((s) => sizes.includes(s)).map((s) => (
        <li key={s}>
          <Link href={`${hrefFor(lang, `/tv/${s}`)}${carry}`} className="num font-semibold">
            {s}&quot;
          </Link>
        </li>
      ))}
    </ul>
  );

  // phones: three screens here (distance, size, placement); use and budget follow on the size page
  const screen = useWizardStep(['size', 'place'] as const, null);
  const wizIndex = screen === 'size' ? 2 : screen === 'place' ? 3 : 1;
  const metric = unit === 'metric';
  const otherUnit = metric ? 'imperial' : 'metric';
  const unitSwitch = (
    <div className="seg" role="group" aria-label="Units">
      <button type="button" aria-pressed={!metric} onClick={() => update({ u: 'imperial' })}>
        {t.tape.unitImperialShort}
      </button>
      <button type="button" aria-pressed={metric} onClick={() => update({ u: 'metric' })}>
        {t.tape.unitMetricShort}
      </button>
    </div>
  );
  const readout = (main: string, second: string) => (
    <div className="flex items-end justify-between gap-3">
      <p aria-live="polite" className="flex items-baseline gap-2.5">
        <span className="cond num text-[52px] font-[840] leading-none">{main}</span>
        <span className="num text-[15px] text-ink-3">{second}</span>
      </p>
      {unitSwitch}
    </div>
  );
  const distanceRuler = metric ? (
    <RulerPicker
      min={90}
      max={600}
      step={5}
      tickPx={12}
      value={Math.round((meters * 100) / 5) * 5}
      onChange={(v) => update({ d: v / 100 })}
      major={(v) => v % 50 === 0}
      mid={(v) => v % 10 === 0}
      label={(v) => String(v / 100)}
      ariaLabel={t.tape.label}
      valueText={distLabel}
    />
  ) : (
    <RulerPicker
      min={36}
      max={240}
      step={1}
      tickPx={10}
      value={Math.round(meters * 39.3701)}
      onChange={(v) => update({ d: v / 39.3701 })}
      major={(v) => v % 12 === 0}
      mid={(v) => v % 6 === 0}
      label={(v) => String(v / 12)}
      ariaLabel={t.tape.label}
      valueText={distLabel}
    />
  );
  const standShown = standIn ?? STANDARD_STAND_IN;
  const standRuler = metric ? (
    <RulerPicker
      min={60}
      max={305}
      step={5}
      tickPx={12}
      value={Math.round((standShown * 2.54) / 5) * 5}
      onChange={(v) => update({ stand: v / 2.54 })}
      major={(v) => v % 50 === 0}
      mid={(v) => v % 10 === 0}
      label={(v) => String(v)}
      ariaLabel={t.stand.width}
      valueText={formatLength(standShown, unit, lang)}
    />
  ) : (
    <RulerPicker
      min={24}
      max={120}
      step={1}
      tickPx={10}
      value={Math.round(standShown)}
      onChange={(v) => update({ stand: v })}
      major={(v) => v % 12 === 0}
      mid={(v) => v % 6 === 0}
      label={(v) => String(v)}
      ariaLabel={t.stand.width}
      valueText={formatLength(standShown, unit, lang)}
    />
  );
  const common = {
    lang,
    flowTitle: t.app.tvFlow,
    index: wizIndex,
    total: t.wiz.labels.length,
    backLabel: t.wiz.back,
    onBack: wizIndex > 1 ? () => window.history.back() : undefined,
    preview: scene(false),
  };
  const sizeCard = (n: number, kind: 'recommended' | 'immersive') => {
    const on = wanted === n;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={on}
        onClick={() => setChoice(kind)}
        className={`flex flex-col items-start rounded-[16px] bg-white p-4 text-left ${
          on ? 'shadow-[inset_0_0_0_2px_var(--color-ink)]' : 'shadow-[inset_0_0_0_1px_var(--color-line)]'
        }`}
      >
        <span className="cond num text-[48px] font-[840] leading-none">{n}&quot;</span>
        <span className="mt-2 text-[16px] font-semibold">{kind === 'recommended' ? t.fit.ideal : t.fit.immersive}</span>
        <span className="mt-1 text-[13px] leading-snug text-ink-2">
          {(kind === 'recommended' ? t.wiz.idealHint : t.wiz.immersiveHint)(Math.round(fovForDiagonal(meters, n)))}
        </span>
      </button>
    );
  };
  const placeCard = (p: 'wall' | 'stand') => {
    const on = flow.place === p;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={on}
        onClick={() => {
          update({ place: p });
          if (p === 'stand' && standIn == null) update({ stand: STANDARD_STAND_IN });
        }}
        className={`flex flex-col items-start rounded-[16px] bg-white p-3.5 text-left ${
          on ? 'shadow-[inset_0_0_0_2px_var(--color-ink)]' : 'shadow-[inset_0_0_0_1px_var(--color-line)]'
        }`}
      >
        <span className="text-[16px] font-semibold">{p === 'wall' ? t.app.wall : t.app.stand}</span>
        <span className="mt-1 text-[13px] leading-snug text-ink-2">{p === 'wall' ? t.app.wallHint : t.app.standHint}</span>
      </button>
    );
  };

  const wizard =
    screen === 'size' ? (
      <WizardFrame {...common} title={t.wiz.sizeTitle(distLabel)} primary={{ label: t.wiz.next, onClick: () => goWizard('place') }}>
        <div
          role="radiogroup"
          aria-label={t.home.sizeChoice}
          className={`grid gap-3 ${guide.immersive !== guide.recommended ? 'grid-cols-2' : ''}`}
        >
          {sizeCard(guide.recommended, 'recommended')}
          {guide.immersive !== guide.recommended && sizeCard(guide.immersive, 'immersive')}
        </div>
        {noneNote && <p className="mt-4 text-[15px] text-ink-2">{noneNote}</p>}
      </WizardFrame>
    ) : screen === 'place' ? (
      <WizardFrame
        {...common}
        title={t.wiz.placeTitle}
        primary={{ label: t.wiz.seePicks(size), href: `${tvSizePath(lang, size)}${carry}#use` }}
      >
        <div role="radiogroup" aria-label={t.stand.label} className="grid grid-cols-2 gap-3">
          {placeCard('wall')}
          {placeCard('stand')}
        </div>
        <p className="mt-6 mb-2 text-[15px] font-semibold">{t.stand.width}</p>
        {readout(formatLength(standShown, unit, lang), formatLength(standShown, otherUnit, lang))}
        <div className="mt-3">{standRuler}</div>
        {standNoteEl}
      </WizardFrame>
    ) : (
      <WizardFrame {...common} title={t.home.title} primary={{ label: t.wiz.next, onClick: () => goWizard('size') }}>
        {readout(distLabel, formatDistance(meters, otherUnit, lang))}
        <div className="mt-3">{distanceRuler}</div>
        <p className="mt-4 text-[16px]">
          <span className="font-semibold">{t.home.answerInch(guide.recommended)}</span>
          <span className="text-ink-2">
            {lang === 'zh' ? '，' : ': '}
            {t.home.why(distLabel, Math.round(fovForDiagonal(meters, guide.recommended)))}
          </span>
        </p>
        <div className="mt-6 border-t border-line pt-4">
          <p className="mb-2 text-[14px] text-ink-2">{t.flow.knowSize}</p>
          {quickSizes}
        </div>
      </WizardFrame>
    );

  return (
    <div>
      {/* phones: one question per screen */}
      <div className="md:hidden">{wizard}</div>

      {/* desktop: everything on one screen, on the tinted tool band */}
      <div className="band max-md:hidden pb-14">
        <StepBar lang={lang} step={1} size={size} />

        <section aria-labelledby="calc-title" className="pt-10">
          <h1 id="calc-title" className="cond text-[72px] font-[820] leading-[0.98] tracking-[-0.01em] max-w-[16ch]">
            {t.home.title}
          </h1>
          <p className="mt-4 max-w-[58ch] text-[18px] text-ink-2">{t.home.lede}</p>

          <div className="mt-8">{tape}</div>

          <div className="mt-10 grid gap-8 grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start">
            <div aria-live="polite">
              <p className="text-[18px] text-ink-2">{t.home.answerPrefix}</p>
              <p className="cond num text-[104px] font-[840] leading-[0.92] tracking-[-0.015em]">{t.home.answerInch(wanted)}</p>
              <p className="mt-4 max-w-[38ch] text-[17px]">{t.home.why(distLabel, fov)}</p>

              <div className="mt-6">
                <p className="text-[15px] text-ink-2 mb-2">{t.home.sizeChoice}</p>
                <div className="seg" role="group" aria-label={t.home.sizeChoice}>
                  <button type="button" aria-pressed={wanted === guide.recommended} onClick={() => setChoice('recommended')}>
                    <span className="font-bold mr-2">{t.home.showSize(guide.recommended)}</span>
                    <span className="opacity-80">{t.fit.ideal}</span>
                  </button>
                  {/* at the far end both answers are the largest size; offer it once */}
                  {guide.immersive !== guide.recommended && (
                    <button type="button" aria-pressed={wanted === guide.immersive} onClick={() => setChoice('immersive')}>
                      <span className="font-bold mr-2">{t.home.showSize(guide.immersive)}</span>
                      <span className="opacity-80">{t.fit.immersive}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-6">
                {standPicker}
                {standNoteEl}
              </div>

              <div className="mt-8">
                {noneNote && <p className="mb-3 text-[15px] text-ink-2 max-w-[44ch]">{noneNote}</p>}
                <Link href={`${tvSizePath(lang, size)}${carry}`} className="btn !min-h-[52px] !px-6 !text-[17px]">
                  {t.flow.next(size)}
                </Link>
              </div>
            </div>

            {scene(true)}
          </div>

          <div className="mt-12 border-t border-line pt-6">
            <p className="text-[15px] text-ink-2 mb-2">{t.flow.knowSize}</p>
            {quickSizes}
          </div>
        </section>
      </div>
    </div>
  );
}
