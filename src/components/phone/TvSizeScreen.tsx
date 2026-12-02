'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { RulerPicker } from '@/components/measure/RulerPicker';
import { RoomPreview, type SizeChoice } from './RoomPreview';
import { TvBar } from './FlowBars';
import { Chip, Sheet } from './Sheet';
import type { Copy, Lang } from '@/lib/i18n/copy';
import { STANDARD_STAND_IN, sizeFit, tvWidthIn, type TVSizeGuide } from '@/lib/calculators';
import { balanceWord } from '@/lib/standNote';
import type { TvFlow } from '@/lib/flow';

export type SizePick = 'recommended' | 'immersive' | number;
type Mode = 'ft' | 'm' | 'step';

const STEP_KEY = 'wss-tv-steps';
const STEP_M = 0.762; // one walking step, 30 in
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const trim = (n: number) => String(Math.round(n * 10) / 10);

/**
 * Phones, screen one: how big. The room is the control: pick the size on the TV, drag the
 * stand's ends, switch wall or stand in its corner. Below it, the one thing that isn't in
 * the picture: how far you sit.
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
  /** the nearest size we list TVs for: where the button goes */
  size: number;
  sizes: number[];
  nextHref: string;
  carry: string;
}) {
  const [steps, setSteps] = useState(false);
  const [sheet, setSheet] = useState(false);
  const closeSheet = useCallback(() => setSheet(false), []);
  useEffect(() => setSteps(sessionStorage.getItem(STEP_KEY) === '1'), []);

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
    if (typeof pick === 'number') onPick('recommended');
  };

  // the distance on each ruler's own grid
  const inches = clamp(Math.round((meters * 39.3701) / 6) * 6, 36, 240);
  const cm = clamp(Math.round((meters * 100) / 10) * 10, 90, 600);
  const paces = clamp(Math.round((meters / STEP_M) * 2) / 2, 1.5, 8);
  const distNum = mode === 'ft' ? trim(inches / 12) : mode === 'm' ? (cm / 100).toFixed(1) : trim(paces);
  const distText = `${distNum} ${t.cam.unit[mode]}`;
  // the same distance another way, next to the big number: metres beside feet, feet (to the half) beside metres,
  // and beside steps whichever of the two the visitor uses
  const inMetres = `${meters.toFixed(1)} ${t.cam.unit.m}`;
  const inFeet = `${trim(Math.round((meters * 39.3701) / 6) / 2)} ${t.cam.unit.ft}`;
  const distOther = mode === 'ft' ? inMetres : mode === 'm' ? inFeet : unit === 'metric' ? inMetres : inFeet;

  const two = guide.immersive !== guide.recommended;
  const custom = typeof pick === 'number';
  const choices: SizeChoice[] = [
    {
      key: 'recommended',
      size: guide.recommended,
      label: t.cam.ideal,
      on: pick === 'recommended' || (pick === 'immersive' && !two),
      select: () => onPick('recommended'),
    },
  ];
  if (two)
    choices.push({
      key: 'immersive',
      size: guide.immersive,
      label: t.cam.immersive,
      on: pick === 'immersive',
      select: () => onPick('immersive'),
    });
  // with the right size picked, the cinema size shows around it as a dashed outline: how much bigger it would be
  const outline = two && pick === 'recommended' ? guide.immersive : null;

  const seg = 'h-11 min-w-[46px] rounded-full px-2.5 text-[14px] font-semibold';
  const ruler = { height: 58, ends: { less: t.tape.less, more: t.tape.more }, ariaLabel: t.tape.label, valueText: distText };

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
          t={t}
          lang={lang}
          unit={unit}
          size={wanted}
          choices={choices}
          other={{ on: custom, note: t.cam.fit[sizeFit(wanted, meters)], open: () => setSheet(true) }}
          outline={outline}
          placement={flow.place}
          onPlacement={(p) => update(p === 'stand' && flow.stand == null ? { place: p, stand: STANDARD_STAND_IN } : { place: p })}
          standIn={flow.stand}
          onStand={(v) => update({ stand: v })}
          balance={balanceWord(t, { size: wanted, tvWidthIn: tvWidthIn(wanted), standIn: flow.stand })}
          distanceLabel={distText}
          distanceFrac={(meters - 0.9) / 5.2}
        />
      </div>

      <div className="cam-dial overflow-hidden px-4 pt-3">
        <div className="flex h-11 items-center justify-between gap-2">
          <p aria-live="polite" className="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap">
            <span className="cond num text-[40px] font-[840] leading-none">{distNum}</span>
            <span className="text-[16px] font-semibold">{t.cam.unit[mode]}</span>
            <span className="num ml-1 truncate text-[13px] text-ink-2">{t.cam.about(distOther)}</span>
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
                className={`${seg} ${mode === m ? 'bg-ink text-white' : 'text-ink-2'}`}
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
              {...ruler}
              min={36}
              max={240}
              step={6}
              tickPx={16}
              value={inches}
              onChange={(v) => setMeters(v / 39.3701)}
              major={(v) => v % 12 === 0}
              label={(v) => String(v / 12)}
            />
          )}
          {mode === 'm' && (
            <RulerPicker
              key="m"
              {...ruler}
              min={90}
              max={600}
              step={10}
              tickPx={14}
              value={cm}
              onChange={(v) => setMeters(v / 100)}
              major={(v) => v % 50 === 0}
              label={(v) => String(v / 100)}
            />
          )}
          {mode === 'step' && (
            <RulerPicker
              key="step"
              {...ruler}
              min={1.5}
              max={8}
              step={0.5}
              tickPx={28}
              value={paces}
              onChange={(v) => setMeters(v * STEP_M)}
              major={(v) => Number.isInteger(v)}
              label={(v) => String(v)}
            />
          )}
        </div>
      </div>

      <div className="cam-go px-4 pt-2 pb-3">
        <Link
          href={nextHref}
          className="flex h-[52px] w-full items-center justify-center rounded-full bg-ink text-[17px] font-semibold text-white no-underline"
        >
          {t.cam.seeTvs(size)}
        </Link>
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
