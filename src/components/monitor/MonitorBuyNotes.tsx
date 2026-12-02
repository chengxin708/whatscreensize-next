'use client';

import Link from 'next/link';
import { ProsCons } from '@/components/tv/PriceBits';
import { Verdict } from '@/components/phone/Fold';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { monitorFlowQuery } from '@/lib/monitorFlow';
import { useMonitorFlow } from '@/lib/useMonitorFlow';
import type { CompactMonitor } from '@/lib/catalog/monitors';
import { armFit, type CompactAccessory } from '@/lib/catalog/accessories';
import { idealPpi, monitorOverall, monitorScores } from '@/lib/reco/monitorScoring';
import { monitorProsCons, sharpGrade } from '@/lib/reco/monitorPicks';

type Tone = 'good' | 'warn' | 'bad' | 'neutral';
const DOT: Record<Tone, string> = { good: 'bg-deal', warn: 'bg-tape', bad: 'bg-high', neutral: 'bg-line-strong' };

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

/** Monitor step ③: sharpness from your seat, fit for your use, and which arms can hold it. */
export function MonitorBuyNotes({ lang, m, arms }: { lang: Lang; m: CompactMonitor; arms: CompactAccessory[] }) {
  const t = copyFor(lang);
  const { flow } = useMonitorFlow();
  const q = monitorFlowQuery(flow);

  const sharp = (() => {
    if (flow.cm == null) return { tone: 'neutral' as Tone, text: t.mflow.noSeat };
    const dist =
      flow.u === 'imperial'
        ? lang === 'zh'
          ? `${Math.round(flow.cm / 2.54)} 英寸`
          : `${Math.round(flow.cm / 2.54)} in`
        : lang === 'zh'
          ? `${flow.cm} 厘米`
          : `${flow.cm} cm`;
    const need = idealPpi(flow.cm);
    const g = sharpGrade(m.ppi, flow.cm);
    if (g === 'sharp') return { tone: 'good' as Tone, text: t.mflow.sharpOk(m.ppi, need, dist) };
    if (g === 'fine') return { tone: 'warn' as Tone, text: t.mflow.sharpFine(m.ppi, need, dist) };
    return { tone: 'bad' as Tone, text: t.mflow.sharpSoft(m.ppi, need, dist) };
  })();

  const cm = flow.cm ?? 70;
  const score = monitorOverall(monitorScores(m.base, m.ppi, cm), flow.use, m.panel);
  const pc = monitorProsCons(m, cm, flow.use, lang);
  const pros = pc.pros.filter((r) => r.key !== 'sharp');
  const cons = pc.cons.filter((r) => r.key !== 'soft');
  const useTone: Tone = score >= 8 ? 'good' : score >= 6.5 ? 'warn' : 'bad';

  const mount = { size: m.size, weightLb: m.weightLb, vesa: m.vesa };
  const holding = arms.filter((a) => {
    const f = armFit(a, mount);
    return f === 'fits' || f === 'adapter';
  }).length;
  const armNote = (() => {
    if (m.vesa === 'none') return { tone: 'bad' as Tone, text: t.acc.noVesaNote(m.name) };
    if (m.weightLb == null || arms.length === 0) return null;
    const lead = m.vesa === 'adapter' ? `${t.acc.adapterNote(m.name)} ` : '';
    return {
      tone: holding > 0 ? ('good' as Tone) : ('bad' as Tone),
      text: `${lead}${holding > 0 ? `${t.mflow.armsSome(holding)} ${t.mflow.armsBelow}` : t.acc.armsNone}`,
    };
  })();

  // phones, screen three: each check as one line you can unfold
  const gradeLabel = { sharp: t.monitor.sharp, fine: t.monitor.fine, soft: t.monitor.soft };
  const change = (
    <Link href={`${hrefFor(lang, '/monitor')}${q}`} className="link">
      {t.flow.change}
    </Link>
  );
  const phone = (
    <ul className="mt-4 border-t border-line lg:hidden">
      <Verdict
        tone={sharp.tone}
        title={t.mflow.sharpTitle}
        text={flow.cm == null ? t.mflow.startHere : t.cam.gradeLine(m.ppi, gradeLabel[sharpGrade(m.ppi, flow.cm)])}
        moreLabel={t.cam.more}
      >
        <p>
          {sharp.text} {change}
        </p>
      </Verdict>
      <Verdict tone={useTone} title={t.notes.useTitle(t.mon.use[flow.use])} text={t.cam.scoreOf(score.toFixed(1))} moreLabel={t.cam.more}>
        <div className="text-ink">
          <ProsCons t={t} pros={pros.map((r) => r.text)} cons={cons.map((r) => r.text)} />
        </div>
      </Verdict>
      {armNote && (
        <Verdict
          tone={armNote.tone}
          title={t.mflow.armsTitle}
          text={m.vesa === 'none' || holding === 0 ? t.cam.armsNoneShort : t.cam.armsShort(holding)}
          moreLabel={t.cam.more}
        >
          <p>
            {armNote.text}{' '}
            {holding > 0 && (
              <a href="#arms" className="link">
                {t.acc.armsForThis}
              </a>
            )}
          </p>
        </Verdict>
      )}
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
          <Note tone={sharp.tone} title={t.mflow.sharpTitle}>
            <p>
              {sharp.text}{' '}
              <Link href={`${hrefFor(lang, '/monitor')}${q}`} className="link text-[15px]">
                {t.flow.change}
              </Link>
            </p>
          </Note>
          <Note tone={useTone} title={t.notes.useTitle(t.mon.use[flow.use])}>
            <p className="num">{t.mon.scoreFor(t.mon.use[flow.use], score.toFixed(1))}</p>
            <div className="mt-3 text-ink">
              <ProsCons t={t} pros={pros.map((r) => r.text)} cons={cons.map((r) => r.text)} />
            </div>
          </Note>
          {armNote && (
            <Note tone={armNote.tone} title={t.mflow.armsTitle}>
              <p>{armNote.text}</p>
            </Note>
          )}
        </ul>
      </section>
    </>
  );
}
