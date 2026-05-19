import type { RebutReason } from '@/lib/arena/types';

export function ReasonCard({ reason }: { reason: RebutReason }) {
  return (
    <div
      className="rounded-lg p-3 text-sm"
      style={{
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid var(--border)',
      }}
    >
      <div className="flex items-start gap-2">
        <span className="text-base leading-none mt-0.5">{reason.icon}</span>
        <div className="flex-1">
          <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
            {reason.headline}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-dim)' }}>
            {reason.mention_count} 人提及
          </div>
        </div>
      </div>
    </div>
  );
}
