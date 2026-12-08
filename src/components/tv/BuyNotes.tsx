'use client';

import Link from 'next/link';
import { RoomScene } from '@/components/measure/RoomScene';
import { StandPicker } from '@/components/home/StandPicker';
import { ProsCons } from './PriceBits';
import { Verdict } from '@/components/phone/Fold';
import { copyFor, formatDistance, formatDistanceRange, formatLength, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { DEFAULT_DISTANCE_M, STANDARD_STAND_IN, fovForDiagonal, idealDistanceRange, sizeFit, tvWidthIn } from '@/lib/calculators';
import { balanceNote, balanceShort } from '@/lib/standNote';
import { flowQuery } from '@/lib/flow';
import { useTvFlow } from '@/lib/useFlow';
import type { CompactTV } from '@/lib/reco/recommend';
import { overallScore } from '@/lib/reco/scoring';
import { prosAndCons } from '@/lib/reco/reasons';
import { standFit } from '@/lib/reco/standFit';

type Tone = 'good' | 'warn' | 'bad' | 'neutral';
const DOT: Record<Tone, string> = { good: 'bg-deal', warn: 'bg-tape', bad: 'bg-high', neutral: 'bg-line-strong' };
const RANK: Record<Tone, number> = { neutral: 0, good: 1, warn: 2, bad: 3 };
const worst = (tones: Tone[]): Tone => tones.reduce<Tone>((a, b) => (RANK[b] > RANK[a] ? b : a), 'neutral');

function Note({ tone, title, children }: { tone: Tone; title: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[14px_1fr] gap-3 py-5 border-b border-line">
      <span aria-hidden="true" className={`mt-[7px] h-3 w-3 rounded-[2px] ${DOT[tone]}`} />
      <div>
        <h3 className="text-[17px] font-semibold">{title}</h3>
        <div className="mt-1 text-[16px] text-ink-2">{children}</div>
      </div>
    </li>
  );
}

/** Step ③: what to check before buying this TV, using the answers from steps ① and ②. */
export function BuyNotes({ lang, tv }: { lang: Lang; tv: CompactTV }) {
  const t = copyFor(lang);
  const { flow, update } = useTvFlow();
  const unit = flow.u;
  const len = (v: number) => formatLength(v, unit, lang);
  const name = `${tv.name} ${tv.size}"`;

  // 1) size from the seat
  const seat = (() => {
    if (flow.d == null) return { tone: 'neutral' as Tone, text: t.notes.noSeat };
    const dist = formatDistance(flow.d, unit, lang);
    const deg = Math.round(fovForDiagonal(flow.d, tv.size));
    switch (sizeFit(tv.size, flow.d)) {
      case 'ideal':
        return { tone: 'good' as Tone, text: t.notes.sizeOk(tv.size, dist, deg) };
      case 'immersive':
        return { tone: 'good' as Tone, text: t.notes.sizeBig(tv.size, dist, deg) };
      case 'too-big':
        return { tone: 'bad' as Tone, text: t.notes.sizeTooBig(tv.size, dist) };
      default:
        return { tone: 'warn' as Tone, text: t.notes.sizeSmall(tv.size, dist) };
    }
  })();

  // 2) where it goes: does it look right with the TV stand, and (on the stand) do its feet fit
  const onStand = flow.place === 'stand';
  const fit = onStand && flow.stand != null ? standFit(tv.stand, flow.stand) : null;
  // judged against their stand, or the typical one the room view shows until they give it
  const balance = balanceNote(t, {
    size: tv.size,
    tvWidthIn: tv.widthIn ?? tvWidthIn(tv.size),
    standIn: flow.stand,
    place: flow.place,
    unit,
    lang,
  });
  const feet = (() => {
    if (!fit || flow.stand == null) return null;
    const extra = tv.standIncluded ? '' : ` ${t.stand.soldSeparately}`;
    const need = fit.needIn != null ? len(fit.needIn) : '';
    const stand = len(flow.stand);
    switch (fit.status) {
      case 'unknown':
        return { tone: 'neutral' as Tone, text: t.stand.fitUnknown(name) + extra };
      case 'no':
        return { tone: 'bad' as Tone, text: t.stand.fitNo(name, need, stand) + extra };
      case 'tight':
        return { tone: 'warn' as Tone, text: t.stand.fitTight(name, need, stand) + extra };
      default:
        if (fit.position === 'narrow') return { tone: 'good' as Tone, text: t.stand.fitNarrow(name, need) + extra };
        if (fit.position === 'center') return { tone: 'good' as Tone, text: t.stand.fitPedestal(name, need, stand) + extra };
        return { tone: 'good' as Tone, text: t.stand.fitFeet(name, need, stand) + extra };
    }
  })();
  const mount = tv.standIncluded ? t.notes.wall : t.notes.wallIncluded;
  const lines = onStand ? [feet, balance] : [balance, { tone: 'neutral' as Tone, text: mount }];
  const shown = lines.filter((x): x is { tone: Tone; text: string } => x != null);
  const placement = {
    tone: worst(shown.map((x) => x.tone)),
    lines: shown.length ? shown.map((x) => x.text) : [t.notes.standAsk],
  };

  // 3) for what you watch
  const score = overallScore(tv.scores, flow.use);
  const { pros, cons } = prosAndCons(tv.specs, tv.scores, lang, 3);
  const useTone: Tone = score >= 8 ? 'good' : score >= 6.5 ? 'warn' : 'bad';

  const meters = flow.d ?? DEFAULT_DISTANCE_M;

  // phones, screen three: each check as one line you can unfold
  const home = `${hrefFor(lang, '/')}${flowQuery(flow)}`;
  const change = (
    <Link href={home} className="link">
      {t.flow.change}
    </Link>
  );
  const range = idealDistanceRange(tv.size);
  const short = balanceShort(t, { size: tv.size, tvWidthIn: tv.widthIn ?? tvWidthIn(tv.size), standIn: flow.stand, unit, lang });
  const placeText = fit?.status === 'no' ? t.stand.badge.no : fit?.status === 'tight' ? t.stand.badge.tight : short.text;
  const scene = (
    <RoomScene
      distanceM={meters}
      size={tv.size}
      sizeLabel={`${tv.brand} ${tv.size}"`}
      placement={flow.place}
      consoleWidthM={flow.stand != null ? flow.stand * 0.0254 : undefined}
      standEdit={{
        onChange: (v) => update({ stand: v }),
        unit,
        label: formatLength(flow.stand ?? STANDARD_STAND_IN, unit, lang),
        name: t.stand.drag,
      }}
      model={{
        widthIn: tv.widthIn,
        stand: tv.stand,
        position: fit?.position ?? null,
        bad: fit?.status === 'no',
      }}
      caption={t.scene.caption(formatDistance(meters, unit, lang))}
    />
  );
  const phone = (
    <ul className="mt-4 border-t border-line lg:hidden">
      <Verdict
        tone={seat.tone}
        title={t.cam.sizeTitle}
        text={flow.d == null ? t.flow.startHere : t.flow.seat(formatDistance(flow.d, unit, lang), t.fit[sizeFit(tv.size, flow.d)])}
        moreLabel={t.cam.more}
      >
        <p>
          {seat.text} {flow.d != null && t.cam.sizeRange(tv.size, formatDistanceRange(range.min, range.max, lang))} {change}
        </p>
      </Verdict>
      <Verdict tone={placement.tone} title={onStand ? t.cam.stand : t.cam.wall} text={placeText} moreLabel={t.cam.more}>
        {placement.lines.map((line) => (
          <p key={line} className="mt-2 first:mt-0">
            {line}
          </p>
        ))}
        <p className="mt-2">{change}</p>
        <div className="mt-3">{scene}</div>
      </Verdict>
      <Verdict tone={useTone} title={t.notes.useTitle(t.use[flow.use])} text={t.cam.scoreOf(score.toFixed(1))} moreLabel={t.cam.more}>
        <div className="text-ink">
          <ProsCons t={t} pros={pros.map((r) => r.text)} cons={cons.map((r) => r.text)} />
        </div>
      </Verdict>
    </ul>
  );

  return (
    <>
      {phone}
      <section aria-labelledby="notes-title" className="mt-8 max-lg:hidden">
        <h2 id="notes-title" className="cond text-[32px] md:text-[40px] font-[800] leading-none">
          {t.notes.title}
        </h2>
        <ul className="mt-4 border-t border-line">
          <Note tone={seat.tone} title={t.flow.steps[0]}>
            <p>
              {seat.text}{' '}
              <Link href={`${hrefFor(lang, '/')}${flowQuery(flow)}`} className="link text-[15px]">
                {t.flow.change}
              </Link>
            </p>
          </Note>

          <Note tone={placement.tone} title={onStand ? t.notes.standTitle : t.notes.wallTitle}>
            {placement.lines.map((line) => (
              <p key={line} className="mt-1 first:mt-0">
                {line}
              </p>
            ))}
            <div className="mt-4">
              <StandPicker
                t={t}
                unit={unit}
                place={flow.place}
                onPlace={(place) => update({ place })}
                standIn={flow.stand}
                onChange={(v) => update({ stand: v })}
                defaultIn={STANDARD_STAND_IN}
              />
            </div>
            <div className="mt-4">{scene}</div>
          </Note>

          <Note tone={useTone} title={t.notes.useTitle(t.use[flow.use])}>
            <p className="num">{t.pick.scoreFor(t.use[flow.use], score.toFixed(1))}</p>
            <div className="mt-3 text-ink">
              <ProsCons t={t} pros={pros.map((r) => r.text)} cons={cons.map((r) => r.text)} />
            </div>
          </Note>
        </ul>
      </section>
    </>
  );
}
