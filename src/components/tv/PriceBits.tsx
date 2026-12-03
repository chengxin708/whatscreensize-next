import { formatUsd, type PriceVerdict } from '@/lib/pricing/stats';
import type { Copy } from '@/lib/i18n/copy';

/** 90-day daily-lowest line. Low point marked; last point is today. */
export function Sparkline({
  points,
  width = 120,
  height = 34,
  label,
}: {
  points: number[];
  width?: number;
  height?: number;
  label?: string;
}) {
  if (points.length < 2) {
    return <svg width={width} height={height} aria-hidden="true" />;
  }
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const pad = 3;
  const x = (i: number) => pad + (i / (points.length - 1)) * (width - pad * 2);
  const y = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2);
  const d = points.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const last = points.length - 1;
  const lowIdx = points.lastIndexOf(min);
  return (
    <svg width={width} height={height} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d={d} fill="none" stroke="var(--color-ink-3)" strokeWidth="1.5" strokeLinejoin="round" />
      {lowIdx !== last && <circle cx={x(lowIdx)} cy={y(min)} r="2.5" fill="var(--color-deal)" />}
      <circle cx={x(last)} cy={y(points[last])} r="3.5" fill="var(--color-ink)" />
    </svg>
  );
}

export function verdictText(t: Copy, verdict: PriceVerdict | null, vsAvg90: number | null): string | null {
  if (!verdict) return null;
  const pct = Math.round(Math.abs(vsAvg90 ?? 0) * 100);
  switch (verdict) {
    case 'lowest':
      return t.price.lowest;
    case 'good':
      return t.price.good(pct);
    case 'high':
      return t.price.high(pct);
    case 'new':
      return t.price.newTracking;
    default:
      return t.price.normal;
  }
}

export function VerdictTag({ t, verdict, vsAvg90 }: { t: Copy; verdict: PriceVerdict | null; vsAvg90: number | null }) {
  const text = verdictText(t, verdict, vsAvg90);
  if (!text) return null;
  const tone =
    verdict === 'lowest' || verdict === 'good'
      ? 'bg-deal-soft text-deal'
      : verdict === 'high'
        ? 'bg-high-soft text-high'
        : 'bg-[#f1f3f5] text-ink-2';
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${tone}`}>{text}</span>;
}

export interface PriceBlockData {
  priceCents: number | null;
  priceIsMsrp: boolean;
  listPriceCents: number | null;
  retailer: string | null;
  verdict: PriceVerdict | null;
  vsAvg90: number | null;
  spark: number[];
  /** every store's price in listing order (Amazon first); the block lists the ones other than the big price's store */
  stores?: Array<{ name: string; priceCents: number }>;
}

export function PriceBlock({ t, p, big = false }: { t: Copy; p: PriceBlockData; big?: boolean }) {
  return (
    <div>
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className={`cond num font-[820] leading-none ${big ? 'text-[44px]' : 'text-[34px]'}`}>{formatUsd(p.priceCents)}</span>
        {p.listPriceCents && p.priceCents && p.listPriceCents > p.priceCents && (
          <span className="text-[14px] text-ink-3 line-through num">{formatUsd(p.listPriceCents)}</span>
        )}
      </div>
      <div className="mt-1 text-[14px] text-ink-2">
        {p.priceIsMsrp ? t.price.listOnly : p.retailer ? t.price.at(p.retailer) : null}
      </div>
      {!p.priceIsMsrp && p.stores && p.stores.length > 1 && (
        <ul className="mt-1.5 grid gap-0.5 text-[14px] text-ink-2">
          {p.stores
            .filter((s) => s.name !== p.retailer)
            .map((s) => (
            <li key={s.name} className="num">
              <span className="font-semibold text-ink">{formatUsd(s.priceCents)}</span> {t.price.at(s.name)}
            </li>
          ))}
        </ul>
      )}
      {!p.priceIsMsrp && (
        <div className="mt-2 flex items-center gap-3">
          <VerdictTag t={t} verdict={p.verdict} vsAvg90={p.vsAvg90} />
          {p.spark.length > 1 && <Sparkline points={p.spark} width={96} height={28} />}
        </div>
      )}
    </div>
  );
}

export function ScoreBars({
  t,
  scores,
  brightnessEstimated = false,
}: {
  t: Copy;
  scores: { contrast: number; brightness: number; motion: number; hdr: number; processing: number };
  /** no lab measurement yet: the brightness bar is an estimate */
  brightnessEstimated?: boolean;
}) {
  const est = brightnessEstimated ? t.scores.brightness : null;
  const rows: Array<[string, number]> = [
    [t.scores.contrast, scores.contrast],
    [t.scores.brightness, scores.brightness],
    [t.scores.motion, scores.motion],
    [t.scores.hdr, scores.hdr],
    [t.scores.processing, scores.processing],
  ];
  return (
    <dl className="grid gap-2.5">
      {rows.map(([label, v]) => (
        <div key={label} className="grid grid-cols-[minmax(7.5rem,9rem)_1fr_2.5rem] items-center gap-3">
          <dt className="text-[15px] text-ink-2">{label}</dt>
          <dd className="h-2 rounded-full bg-[#eef0f2] overflow-hidden" aria-hidden="true">
            <div className="h-full rounded-full bg-ink" style={{ width: `${v * 10}%` }} />
          </dd>
          <dd className="num text-[15px] font-semibold text-right">
            {label === est && <span className="mr-0.5 font-normal text-ink-3">≈</span>}
            {v.toFixed(1)}
          </dd>
        </div>
      ))}
      {est && <p className="text-[14px] text-ink-3">{t.scores.brightnessEst}</p>}
    </dl>
  );
}

export function ProsCons({ t, pros, cons }: { t: Copy; pros: string[]; cons: string[] }) {
  return (
    <div className="grid gap-1.5 text-[15px]">
      {pros.map((p) => (
        <p key={p} className="flex gap-2">
          <span aria-hidden="true" className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-deal" />
          <span>
            <span className="sr-only">{t.pros}: </span>
            {p}
          </span>
        </p>
      ))}
      {cons.map((c) => (
        <p key={c} className="flex gap-2 text-ink-2">
          <span aria-hidden="true" className="mt-[7px] h-2 w-2 shrink-0 rounded-full border-2 border-high" />
          <span>
            <span className="sr-only">{t.cons}: </span>
            {c}
          </span>
        </p>
      ))}
    </div>
  );
}
