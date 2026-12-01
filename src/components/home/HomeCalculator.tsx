'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { TapeMeasure } from '@/components/measure/TapeMeasure';
import { RoomScene } from '@/components/measure/RoomScene';
import { PicksPanel } from '@/components/tv/PicksPanel';
import { rememberSize } from '@/components/site/NavLinks';
import { copyFor, formatDistance, formatLength, type Lang } from '@/lib/i18n/copy';
import { StandPicker } from './StandPicker';
import { tvSizePath } from '@/lib/i18n/paths';
import { DEFAULT_DISTANCE_M, defaultStandWidthIn, fovForDiagonal, largestSizeWithin, tvSizeGuide, tvWidthIn } from '@/lib/calculators';
import type { CompactTV } from '@/lib/reco/recommend';
import { standFit } from '@/lib/reco/standFit';
import { isUseCase, type UseCase } from '@/lib/reco/scoring';
import type { UnitType } from '@/types/calculator';

interface Props {
  lang: Lang;
  sizes: number[];
  initial: { size: number; tvs: CompactTV[] };
}

function nearestAvailable(size: number, sizes: number[]): number | null {
  if (sizes.length === 0) return null;
  return sizes.reduce((p, c) => (Math.abs(c - size) < Math.abs(p - size) ? c : p));
}

export function HomeCalculator({ lang, sizes, initial }: Props) {
  const t = copyFor(lang);
  const [meters, setMeters] = useState(DEFAULT_DISTANCE_M);
  const [unit, setUnit] = useState<UnitType>(lang === 'zh' ? 'metric' : 'imperial');
  const [choice, setChoice] = useState<'recommended' | 'immersive'>('recommended');
  const [use, setUse] = useState<UseCase>('everyday');
  const [budget, setBudget] = useState<number | null>(null);
  const [standIn, setStandIn] = useState<number | null>(null);
  const [previewSlug, setPreviewSlug] = useState<string | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<Record<number, CompactTV[]>>({ [initial.size]: initial.tvs });
  const [loading, setLoading] = useState(false);

  // restore from / write to the URL so a result can be shared
  const hydrated = useRef(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const d = Number(q.get('d'));
    if (d >= 0.9 && d <= 6.1) setMeters(d);
    const u = q.get('u');
    if (u === 'metric' || u === 'imperial') setUnit(u);
    const use = q.get('use');
    if (isUseCase(use)) setUse(use);
    const b = Number(q.get('budget'));
    if (b > 0) setBudget(b);
    const st = Number(q.get('stand'));
    if (st >= 24 && st <= 120) setStandIn(st);
    hydrated.current = true;
  }, []);
  useEffect(() => {
    if (!hydrated.current) return;
    const id = setTimeout(() => {
      const q = new URLSearchParams();
      q.set('d', meters.toFixed(2));
      q.set('u', unit);
      if (use !== 'everyday') q.set('use', use);
      if (budget) q.set('budget', String(budget));
      if (standIn != null) q.set('stand', String(Math.round(standIn)));
      window.history.replaceState(null, '', `?${q.toString()}`);
    }, 300);
    return () => clearTimeout(id);
  }, [meters, unit, use, budget, standIn]);

  const guide = useMemo(() => tvSizeGuide(meters), [meters]);
  const wanted = choice === 'immersive' ? guide.immersive : guide.recommended;
  const size = nearestAvailable(wanted, sizes) ?? wanted;
  const fov = Math.round(fovForDiagonal(meters, wanted));
  const distLabel = formatDistance(meters, unit, lang);

  // does the TV sit within the stand?
  const tvW = tvWidthIn(wanted);
  const standNote = (() => {
    if (standIn == null) return null;
    const len = (v: number) => formatLength(v, unit, lang);
    const largest = largestSizeWithin(standIn);
    if (tvW <= standIn) return { ok: true, text: t.stand.fits(wanted, len(tvW), len(standIn)) };
    const extra = largest ? ` ${t.stand.largest(largest)}` : ` ${t.stand.noneFits}`;
    return { ok: false, text: t.stand.over(wanted, len(tvW), len(tvW - standIn)) + extra };
  })();

  useEffect(() => {
    if (data[size] || !sizes.includes(size)) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/data/tv/${size}.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((tvs: CompactTV[]) => !cancelled && setData((prev) => ({ ...prev, [size]: tvs })))
      .catch(() => !cancelled && setData((prev) => ({ ...prev, [size]: [] })))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [size, sizes, data]);

  const tvs = data[size];
  const previewTV = previewSlug ? tvs?.find((x) => x.slug === previewSlug) ?? null : null;

  const onPreview = (slug: string) => {
    if (slug === previewSlug) {
      setPreviewSlug(null);
      return;
    }
    if (standIn == null) setStandIn(defaultStandWidthIn(size));
    setPreviewSlug(slug);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    sceneRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  };

  // the previewed TV's own stand on the visitor's console
  const previewFit = previewTV && standIn != null ? standFit(previewTV.stand, standIn) : null;
  const previewNote = (() => {
    if (!previewTV || !previewFit || standIn == null) return null;
    const extra = previewTV.standIncluded ? '' : ` ${t.stand.soldSeparately}`;
    const len = (v: number) => formatLength(v, unit, lang);
    const name = `${previewTV.name} ${previewTV.size}"`;
    const need = previewFit.needIn != null ? len(previewFit.needIn) : '';
    switch (previewFit.status) {
      case 'unknown':
        return { tone: 'neutral', text: t.stand.fitUnknown(name) + extra };
      case 'no':
        return { tone: 'bad', text: t.stand.fitNo(name, need, len(standIn)) + extra };
      case 'tight':
        return { tone: 'warn', text: t.stand.fitTight(name, need, len(standIn)) + extra };
      default:
        if (previewFit.position === 'narrow') return { tone: 'good', text: t.stand.fitNarrow(name, need) + extra };
        if (previewFit.position === 'center') return { tone: 'good', text: t.stand.fitPedestal(name, need, len(standIn)) + extra };
        return { tone: 'good', text: t.stand.fitFeet(name, need, len(standIn)) + extra };
    }
  })();

  useEffect(() => {
    if (hydrated.current && sizes.includes(size)) rememberSize(size);
  }, [size, sizes]);

  return (
    <div>
      <section aria-labelledby="calc-title" className="pt-10 md:pt-14">
        <h1 id="calc-title" className="cond text-[44px] md:text-[72px] font-[820] leading-[0.98] tracking-[-0.01em] max-w-[16ch]">
          {t.home.title}
        </h1>
        <p className="mt-4 max-w-[58ch] text-[18px] text-ink-2">{t.home.lede}</p>

        <div className="mt-8">
          <TapeMeasure meters={meters} onChange={setMeters} unit={unit} onUnitChange={setUnit} t={t} lang={lang} />
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-start">
          <div aria-live="polite">
            <p className="text-[18px] text-ink-2">{t.home.answerPrefix}</p>
            <p className="cond num text-[76px] md:text-[104px] font-[840] leading-[0.92] tracking-[-0.015em]">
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
                <button type="button" aria-pressed={choice === 'immersive'} onClick={() => setChoice('immersive')}>
                  <span className="font-bold mr-2">{t.home.showSize(guide.immersive)}</span>
                  <span className="opacity-80">{t.fit.immersive}</span>
                </button>
              </div>
              {choice === 'recommended' && <p className="mt-3 text-[15px] text-ink-3">{t.home.goBigger(guide.immersive)}</p>}
            </div>
            <div className="mt-6">
              <StandPicker t={t} unit={unit} standIn={standIn} onChange={setStandIn} defaultIn={defaultStandWidthIn(wanted)} />
              {standNote && (
                <p className="mt-3 flex gap-2 text-[15px] max-w-[44ch]">
                  <span aria-hidden="true" className={`mt-[6px] h-2.5 w-2.5 shrink-0 rounded-[2px] ${standNote.ok ? 'bg-deal' : 'bg-high'}`} />
                  <span>{standNote.text}</span>
                </p>
              )}
            </div>
          </div>
<div ref={sceneRef}>
                      <RoomScene
            distanceM={meters}
            size={previewTV ? previewTV.size : wanted}
            tapedSize={choice === 'recommended' ? guide.immersive : guide.recommended}
            sizeLabel={previewTV ? `${previewTV.brand} ${previewTV.size}"` : `${wanted}"`}
            tapedLabel={t.scene.taped(choice === 'recommended' ? guide.immersive : guide.recommended)}
            compareLabel={t.scene.compare(choice === 'recommended' ? guide.immersive : guide.recommended)}
            placement={standIn != null ? 'stand' : 'wall'}
            consoleWidthM={standIn != null ? standIn * 0.0254 : undefined}
            model={
              previewTV
                ? {
                    widthIn: previewTV.widthIn,
                    stand: previewTV.stand,
                    position: previewFit?.position ?? null,
                    bad: previewFit?.status === 'no',
                  }
                : undefined
            }
            caption={t.scene.caption(distLabel)}
          />
            {previewNote && (
              <p className="mt-3 flex gap-2 text-[15px]" aria-live="polite">
                <span
                  aria-hidden="true"
                  className={`mt-[6px] h-2.5 w-2.5 shrink-0 rounded-[2px] ${
                    previewNote.tone === 'bad' ? 'bg-high' : previewNote.tone === 'warn' ? 'bg-tape' : previewNote.tone === 'good' ? 'bg-deal' : 'bg-line-strong'
                  }`}
                />
                <span>{previewNote.text}</span>
              </p>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="picks-title" className="mt-20">
        <h2 id="picks-title" className="cond text-[36px] md:text-[48px] font-[800] leading-none">
          {t.home.picksTitle(size)}
        </h2>

        <div className="mt-6">
          <PicksPanel
            lang={lang}
            tvs={tvs}
            loading={loading}
            control={{ use, setUse, budget, setBudget, standIn, previewSlug: previewTV?.slug ?? null, onPreview }}
          />
        </div>

        {sizes.includes(size) && (
          <p className="mt-6">
            <Link href={`${tvSizePath(lang, size)}?d=${meters.toFixed(2)}`} className="btn btn-quiet">
              {t.home.seeAll(size)}
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
