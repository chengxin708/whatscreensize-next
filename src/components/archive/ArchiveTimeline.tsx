import Link from 'next/link';

interface ArchiveTimelineProps {
  months: string[]; // ['2026-04', '2026-03', ...]
}

export function ArchiveTimeline({ months }: ArchiveTimelineProps) {
  return (
    <div className="space-y-2">
      {months.map((ym) => (
        <Link
          key={ym}
          href={`/tv/archive/${ym}`}
          className="bento-card flex items-center justify-between hover:!bg-[var(--bg-card-hover)]"
        >
          <div className="font-mono text-sm" style={{ color: 'var(--text-primary)' }}>
            {ym}
          </div>
          <div className="text-xs" style={{ color: 'var(--text-dim)' }}>
            View champions →
          </div>
        </Link>
      ))}
    </div>
  );
}
