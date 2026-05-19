'use client';

import { motion } from 'framer-motion';
import type { TVProduct } from '@/types/product';

interface ArenaCardProps {
  product: TVProduct;
  pct: number | null;
  isUserPick: boolean;
  isCrowdTop: boolean;
  onVote: () => void;
  disabled?: boolean;
}

export function ArenaCard({
  product,
  pct,
  isUserPick,
  isCrowdTop,
  onVote,
  disabled,
}: ArenaCardProps) {
  return (
    <motion.button
      onClick={onVote}
      disabled={disabled}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      className="bento-card text-left flex flex-col gap-2 min-h-[140px] cursor-pointer disabled:cursor-default"
      style={{
        borderColor: isUserPick
          ? 'var(--accent-orange)'
          : isCrowdTop
            ? 'var(--accent-cyan)'
            : 'var(--border)',
        boxShadow: isUserPick ? 'var(--glow-warm)' : isCrowdTop ? 'var(--glow-cool)' : 'none',
      }}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {product.brand}
          </div>
          <div className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            {product.model}
          </div>
        </div>
        {isUserPick && (
          <span
            className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded"
            style={{ background: 'var(--accent-orange)', color: '#000' }}
          >
            你
          </span>
        )}
      </div>

      <div className="text-xs" style={{ color: 'var(--text-dim)' }}>
        {product.panel_type} · {product.price_range}
      </div>

      {pct !== null && (
        <div className="mt-auto">
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <motion.div
              className="h-full"
              style={{ background: isUserPick ? 'var(--gradient-num)' : 'var(--accent-cyan)' }}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <div className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {pct.toFixed(1)}%
          </div>
        </div>
      )}
    </motion.button>
  );
}
