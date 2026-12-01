import { formatUsd, type DailyPrice } from '@/lib/pricing/stats';
import type { Lang } from '@/lib/i18n/copy';

/** Daily lowest price, last 180 days, with three price gridlines and month labels. */
export function PriceChart({ points, lang, label }: { points: DailyPrice[]; lang: Lang; label: string }) {
  const W = 720;
  const H = 220;
  const L = 64;
  const R = 12;
  const T = 12;
  const B = 28;
  const pts = points.slice(-180);
  const min = Math.min(...pts.map((p) => p.cents));
  const max = Math.max(...pts.map((p) => p.cents));
  const padV = Math.max((max - min) * 0.15, max * 0.02);
  const lo = min - padV;
  const hi = max + padV;
  const t0 = Date.parse(pts[0].day);
  const t1 = Math.max(Date.parse(pts[pts.length - 1].day), t0 + 86_400_000);
  const x = (day: string) => L + ((Date.parse(day) - t0) / (t1 - t0)) * (W - L - R);
  const y = (c: number) => T + (1 - (c - lo) / (hi - lo)) * (H - T - B);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.day).toFixed(1)} ${y(p.cents).toFixed(1)}`).join(' ');
  const area = `${line} L${x(pts[pts.length - 1].day).toFixed(1)} ${H - B} L${L} ${H - B} Z`;
  const grid = [lo + (hi - lo) * 0.15, (lo + hi) / 2, hi - (hi - lo) * 0.15];

  const months: Array<{ x: number; label: string }> = [];
  const fmt = new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-US', { month: 'short', timeZone: 'UTC' });
  const d = new Date(t0);
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 1);
  while (d.getTime() <= t1) {
    months.push({ x: x(d.toISOString().slice(0, 10)), label: fmt.format(d) });
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  const last = pts[pts.length - 1];
  const lowIdx = pts.findIndex((p) => p.cents === min);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={label}>
      {grid.map((g) => (
        <g key={g}>
          <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke="var(--color-line)" />
          <text x={L - 8} y={y(g) + 4} textAnchor="end" fontSize="12" fill="var(--color-ink-3)" className="num">
            {formatUsd(Math.round(g / 1000) * 1000)}
          </text>
        </g>
      ))}
      {months.map((m) => (
        <text key={m.x} x={m.x} y={H - 8} fontSize="12" fill="var(--color-ink-3)" textAnchor="middle">
          {m.label}
        </text>
      ))}
      <path d={area} fill="var(--color-ink)" fillOpacity="0.05" />
      <path d={line} fill="none" stroke="var(--color-ink)" strokeWidth="2" strokeLinejoin="round" />
      {lowIdx >= 0 && lowIdx !== pts.length - 1 && <circle cx={x(pts[lowIdx].day)} cy={y(min)} r="4" fill="var(--color-deal)" />}
      <circle cx={x(last.day)} cy={y(last.cents)} r="5" fill="var(--color-ink)" />
    </svg>
  );
}
