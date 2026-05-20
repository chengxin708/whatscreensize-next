import type { TVProduct } from '@/types/product';

interface PKHeroProps {
  left: TVProduct;
  right: TVProduct;
  leftPct: number;
  rightPct: number;
}

export function PKHero({ left, right, leftPct, rightPct }: PKHeroProps) {
  return (
    <div className="bento-card glow">
      <div className="grid grid-cols-[1fr_auto_1fr] gap-6 items-center">
        <div className="text-center">
          <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-dim)' }}>
            {left.brand}
          </div>
          <div className="text-2xl font-bold gradient-text mt-1">{left.model}</div>
          <div className="text-4xl font-bold tabular-nums mt-3" style={{ color: 'var(--accent-orange)' }}>
            {leftPct.toFixed(1)}%
          </div>
        </div>
        <div className="text-3xl font-bold" style={{ color: 'var(--accent-cyan)' }}>
          VS
        </div>
        <div className="text-center">
          <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-dim)' }}>
            {right.brand}
          </div>
          <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{right.model}</div>
          <div className="text-4xl font-bold tabular-nums mt-3" style={{ color: 'var(--accent-cyan)' }}>
            {rightPct.toFixed(1)}%
          </div>
        </div>
      </div>

      <div className="mt-6 h-2 rounded-full overflow-hidden flex" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <div
          style={{
            width: `${leftPct}%`,
            background: 'var(--gradient-num)',
          }}
        />
        <div
          style={{
            width: `${rightPct}%`,
            background: 'var(--accent-cyan)',
            marginLeft: 'auto',
          }}
        />
      </div>
    </div>
  );
}
