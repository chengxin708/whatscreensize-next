'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { RulerPicker } from '@/components/measure/RulerPicker';
import { RoomPreview } from './RoomPreview';
import { TvBar } from './FlowBars';
import { Chip, Sheet } from './Sheet';
import { formatDistance, formatLength, type Copy, type Lang } from '@/lib/i18n/copy';
import { STANDARD_STAND_IN, fovForDiagonal, sizeFit, tvWidthIn, type TVSizeGuide } from '@/lib/calculators';
import { balanceShort } from '@/lib/standNote';
import type { TvFlow } from '@/lib/flow';

export type SizePick = 'recommended' | 'immersive' | number;
type Dial = 'distance' | 'size' | 'place';
type Mode = 'ft' | 'm' | 'step';

const DIAL_KEY = 'wss-tv-dial';
const STEP_KEY = 'wss-tv-steps';
const STEP_M = 0.762; // one walking step, 30 in
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const trim = (n: number) => String(Math.round(n * 10) / 10);

/**
 * Phones, screen one: how big. The room stays in view with the answer on it; below it one
 * control at a time (distance, size, placement), each tab showing its current value.
 */
export function TvSizeScreen({
  lang,
  t,
  flow,
  update,
  meters,
  guide,
  pick,
  onPick,
  wanted,
  size,
  sizes,
  nextHref,
  carry,
}: {
  lang: Lang;
  t: Copy;
  flow: TvFlow;
  update: (patch: Partial<TvFlow>) => void;
  meters: number;
  guide: TVSizeGuide;
  pick: SizePick;
  onPick: (p: SizePick) => void;
  /** the size shown */
  wanted: number;
  /** the nearest size we list TVs for: where the last button goes */
  size: number;
  sizes: number[];
  nextHref: string;
  carry: string;
}) {
  const [dial, setDialState] = useState<Dial>('distance');
  const [steps, setSteps] = useState(false);
  const [sheet, setSheet] = useState(false);
  const closeSheet = useCallback(() => setSheet(false), []);

  // coming back from the list in the same visit, open on the control last used
  useEffect(() => {
    const d = sessionStorage.getItem(DIAL_KEY);
    if (d === 'size' || d === 'place') setDialState(d);
    setSteps(sessionStorage.getItem(STEP_KEY) === '1');
  }, []);
  const setDial = (d: Dial) => {
    setDialState(d);
    sessionStorage.setItem(DIAL_KEY, d);
  };

  const unit = flow.u;
  const mode: Mode = steps ? 'step' : unit === 'metric' ? 'm' : 'ft';
  const setMode = (m: Mode) => {
    setSteps(m === 'step');
    sessionStorage.setItem(STEP_KEY, m === 'step' ? '1' : '0');
    if (m === 'ft' && unit !== 'imperial') update({ u: 'imperial' });
    if (m === 'm' && unit !== 'metric') update({ u: 'metric' });
  };
  // a new distance is a new answer, so a size picked by hand no longer applies
  const setMeters = (m: number) => {
    update({ d: m });
    if (pick !== 'recommended') onPick('recommended');
  };

  // the distance on each ruler's own grid
  const inches = clamp(Math.round((meters * 39.3701) / 6) * 6, 36, 240);
  const cm = clamp(Math.round((meters * 100) / 10) * 10, 90, 600);
  const paces = clamp(Math.round((meters / STEP_M) * 2) / 2, 1.5, 8);
  const distNum = mode === 'ft' ? trim(inches / 12) : mode === 'm' ? (cm / 100).toFixed(1) : trim(paces);
  const distText = `${distNum} ${t.cam.unit[mode]}`;
  const distExact = formatDistance(meters, unit, lang);

  const standIn = flow.stand ?? STANDARD_STAND_IN;
  const standText = formatLength(standIn, unit, lang);
  const onStand = flow.place === 'stand';

  const two = guide.immersive !== guide.recommended;
  const custom = typeof pick === 'number';
  const fitWord = pick === 'recommended' ? t.cam.ideal : pick === 'immersive' ? t.cam.immersive : t.cam.fit[sizeFit(wanted, meters)];
  const other = dial === 'size' && two && !custom ? (pick === 'recommended' ? guide.immersive : guide.recommended) : null;

  // does it look right with the TV stand below it
  const note = balanceShort(t, { size: wanted, tvWidthIn: tvWidthIn(wanted), standIn: flow.stand, unit, lang });

  const tabs: Array<{ id: Dial; label: string; value: string }> = [
    { id: 'distance', label: t.cam.tabs.distance, value: distText },
    { id: 'size', label: t.cam.tabs.size, value: t.home.showSize(wanted) },
    { id: 'place', label: t.cam.tabs.place, value: onStand ? t.cam.standShort : t.cam.wallShort },
  ];

  const seg = 'h-11 rounded-full text-[14px] font-semibold';
  const segOn = (on: boolean) => (on ? 'bg-ink text-white' : 'text-ink-2');
  const card = (n: number, kind: 'recommended' | 'immersive') => {
    const on = pick === kind;
    return (
      <button
        key={kind}
        type="button"
        role="radio"
        aria-checked={on}
        onClick={() => onPick(kind)}
        className={`flex h-[132px] min-w-0 flex-col items-start overflow-hidden rounded-[16px] bg-white p-3 text-left ${
          on ? 'shadow-[inset_0_0_0_2px_var(--color-ink)]' : 'shadow-[inset_0_0_0_1px_var(--color-line)]'
        }`}
      >
        <span className="cond num text-[42px] font-[840] leading-none">{n}&quot;</span>
        <span className="mt-2 text-[15px] font-bold leading-tight">{kind === 'recommended' ? t.cam.ideal : t.cam.immersive}</span>
        <span className="mt-0.5 text-[13px] leading-tight text-ink-2">{t.cam.fov(Math.round(fovForDiagonal(meters, n)))}</span>
      </button>
    );
  };

  const cta = 'flex h-[52px] w-full items-center justify-center rounded-full bg-ink text-[17px] font-semibold text-white no-underline';

  return (
    <div className="app-mode bleed cam lg:hidden">
      <p role="heading" aria-level={1} className="sr-only">
        {t.home.title}
      </p>
      <div className="cam-bar">
        <TvBar lang={lang} step={1} size={size} query={carry} />
      </div>

      <div className="cam-view min-h-0 border-y border-line sm:border-y-0 sm:border-r">
        <RoomPreview
          distanceM={meters}
          size={wanted}
          otherSize={other}
          otherLabel={other ? t.scene.compare(other) : undefined}
          placement={flow.place}
          standIn={flow.stand}
          answer={t.home.showSize(wanted)}
          answerNote={fitWord}
          from={t.cam.from(distExact)}
          note={note}
          mark={
            dial === 'distance'
              ? { kind: 'distance', label: distText, frac: (meters - 0.9) / 5.2 }
              : dial === 'place'
                ? { kind: 'stand', label: standText }
                : null
          }
        />
      </div>

      <div role="tablist" aria-label={t.cam.dials} className="cam-tabs flex border-b border-line bg-white sm:border-t">
        {tabs.map((tab) => {
          const on = dial === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`dial-tab-${tab.id}`}
              aria-selected={on}
              aria-controls="dial-panel"
              onClick={() => setDial(tab.id)}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center border-b-[3px] leading-tight ${on ? 'border-tape' : 'border-transparent'}`}
            >
              <span className="text-[12px] text-ink-2">{tab.label}</span>
              <span className={`num max-w-full truncate px-1 text-[15px] ${on ? 'font-bold' : 'font-medium'}`}>{tab.value}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id="dial-panel" aria-labelledby={`dial-tab-${dial}`} className="cam-dial overflow-hidden px-4 pt-3">
        {dial === 'distance' && (
          <>
            <div className="flex h-11 items-center justify-between gap-2">
              <p aria-live="polite" className="flex items-baseline gap-1.5 whitespace-nowrap">
                <span className="cond num text-[40px] font-[840] leading-none">{distNum}</span>
                <span className="text-[16px] font-semibold">{t.cam.unit[mode]}</span>
              </p>
              <div
                role="group"
                aria-label={t.cam.units}
                className="flex shrink-0 rounded-full bg-white shadow-[inset_0_0_0_1px_var(--color-line)]"
              >
                {(['ft', 'm', 'step'] as Mode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => setMode(m)}
                    className={`${seg} min-w-[46px] px-2.5 ${segOn(mode === m)}`}
                  >
                    {t.cam.unit[m]}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-2">
              {mode === 'ft' && (
                <RulerPicker
                  key="ft"
                  height={58}
                  ends={{ less: t.tape.less, more: t.tape.more }}
                  min={36}
                  max={240}
                  step={6}
                  tickPx={16}
                  value={inches}
                  onChange={(v) => setMeters(v / 39.3701)}
                  major={(v) => v % 12 === 0}
                  label={(v) => String(v / 12)}
                  ariaLabel={t.tape.label}
                  valueText={distText}
                />
              )}
              {mode === 'm' && (
                <RulerPicker
                  key="m"
                  height={58}
                  ends={{ less: t.tape.less, more: t.tape.more }}
                  min={90}
                  max={600}
                  step={10}
                  tickPx={14}
                  value={cm}
                  onChange={(v) => setMeters(v / 100)}
                  major={(v) => v % 50 === 0}
                  label={(v) => String(v / 100)}
                  ariaLabel={t.tape.label}
                  valueText={distText}
                />
              )}
              {mode === 'step' && (
                <RulerPicker
                  key="step"
                  height={58}
                  ends={{ less: t.tape.less, more: t.tape.more }}
                  min={1.5}
                  max={8}
                  step={0.5}
                  tickPx={28}
                  value={paces}
                  onChange={(v) => setMeters(v * STEP_M)}
                  major={(v) => Number.isInteger(v)}
                  label={(v) => String(v)}
                  ariaLabel={t.tape.label}
                  valueText={distText}
                />
              )}
            </div>
            <p className="mt-2 truncate text-[13px] text-ink-2">
              {mode === 'step'
                ? t.cam.hintSteps(distExact)
                : t.cam.hintDrag(formatDistance(meters, mode === 'ft' ? 'metric' : 'imperial', lang))}
            </p>
          </>
        )}

        {dial === 'size' && (
          <div
            role="radiogroup"
            aria-label={t.home.sizeChoice}
            className="grid gap-2"
            style={{ gridTemplateColumns: two ? 'minmax(0,1fr) minmax(0,1fr) 76px' : 'minmax(0,1fr) 76px' }}
          >
            {card(guide.recommended, 'recommended')}
            {two && card(guide.immersive, 'immersive')}
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={t.cam.otherSizes}
              onClick={() => setSheet(true)}
              className={`flex h-[132px] min-w-0 flex-col items-start overflow-hidden rounded-[16px] bg-white p-3 text-left ${
                custom ? 'shadow-[inset_0_0_0_2px_var(--color-ink)]' : 'shadow-[inset_0_0_0_1px_var(--color-line)]'
              }`}
            >
              {custom ? (
                <>
                  <span className="cond num text-[30px] font-[840] leading-none">{wanted}&quot;</span>
                  <span className="mt-2 text-[13px] font-bold leading-tight">{fitWord}</span>
                </>
              ) : (
                <span className="text-[15px] font-bold leading-tight">{t.cam.other}</span>
              )}
              <svg className="mt-auto" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}

        {dial === 'place' && (
          <>
            <div
              role="group"
              aria-label={t.stand.label}
              className="grid grid-cols-2 gap-1 rounded-full bg-white p-[3px] shadow-[inset_0_0_0_1px_var(--color-line)]"
            >
              {(['wall', 'stand'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={flow.place === p}
                  onClick={() => update(p === 'stand' && flow.stand == null ? { place: p, stand: STANDARD_STAND_IN } : { place: p })}
                  className={`${seg} truncate px-2 text-[15px] ${segOn(flow.place === p)}`}
                >
                  {p === 'wall' ? t.cam.wall : t.cam.stand}
                </button>
              ))}
            </div>
            <p aria-live="polite" className="mt-2 mb-1 flex items-baseline gap-2 whitespace-nowrap leading-none">
              <span className="text-[13px] text-ink-2">{t.cam.standWidth}</span>
              <span className="cond num text-[24px] font-[840]">{standText}</span>
            </p>
            {unit === 'metric' ? (
              <RulerPicker
                key="stand-cm"
                height={50}
                ends={{ less: t.stand.less, more: t.stand.more }}
                min={60}
                max={305}
                step={5}
                tickPx={12}
                value={clamp(Math.round((standIn * 2.54) / 5) * 5, 60, 305)}
                onChange={(v) => update({ stand: v / 2.54 })}
                major={(v) => v % 50 === 0}
                mid={(v) => v % 10 === 0}
                label={(v) => String(v)}
                ariaLabel={t.stand.width}
                valueText={standText}
              />
            ) : (
              <RulerPicker
                key="stand-in"
                height={50}
                ends={{ less: t.stand.less, more: t.stand.more }}
                min={24}
                max={120}
                step={1}
                tickPx={10}
                value={clamp(Math.round(standIn), 24, 120)}
                onChange={(v) => update({ stand: v })}
                major={(v) => v % 12 === 0}
                mid={(v) => v % 6 === 0}
                label={(v) => String(v)}
                ariaLabel={t.stand.width}
                valueText={standText}
              />
            )}
          </>
        )}
      </div>

      <div className="cam-go px-4 pt-2 pb-3">
        {dial === 'place' ? (
          <Link href={nextHref} className={cta}>
            {t.cam.seeTvs(size)}
          </Link>
        ) : (
          <button type="button" onClick={() => setDial(dial === 'distance' ? 'size' : 'place')} className={cta}>
            {dial === 'distance' ? t.cam.nextSize : t.cam.nextPlace}
          </button>
        )}
      </div>

      {sheet && (
        <Sheet label={t.cam.otherSizes} closeLabel={t.app.close} onClose={closeSheet}>
          <p className="mb-2 text-[14px] font-bold">{t.cam.otherSizes}</p>
          <div className="flex flex-wrap gap-1.5 pb-2">
            {sizes.map((n) => (
              <Chip
                key={n}
                on={wanted === n}
                onClick={() => {
                  onPick(n === guide.recommended ? 'recommended' : two && n === guide.immersive ? 'immersive' : n);
                  setSheet(false);
                }}
              >
                <span className="num">{n}&quot;</span>
              </Chip>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}
