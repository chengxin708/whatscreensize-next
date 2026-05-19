'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { ReasonCard } from './ReasonCard';
import type { RebutReason } from '@/lib/arena/types';
import type { TVProduct } from '@/types/product';

interface RebutPanelProps {
  userPick: TVProduct;
  userPickPct: number;
  crowdTop: TVProduct;
  crowdTopPct: number;
  reasonsFor: RebutReason[];      // for the crowd's top (i.e. why others picked it)
  reasonsAgainst: RebutReason[];  // for the user's pick (i.e. why some keep your pick)
  onStay: () => void;
  onSwitch: () => void;
  onBackToGrid: () => void;
}

export function RebutPanel({
  userPick,
  userPickPct,
  crowdTop,
  crowdTopPct,
  reasonsFor,
  reasonsAgainst,
  onStay,
  onSwitch,
  onBackToGrid,
}: RebutPanelProps) {
  const consensus = userPick.id === crowdTop.id;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="bento-card glow mt-6"
      >
        {consensus ? (
          <div>
            <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--accent-orange)' }}>
              群众同意你
            </div>
            <div className="text-2xl font-bold mt-2" style={{ color: 'var(--text-primary)' }}>
              你和 <span className="gradient-text">{userPickPct.toFixed(1)}%</span> 同距离买家一致
            </div>
            <div className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              {userPick.brand} {userPick.model} 在本月的优势:
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-4">
              {reasonsFor.slice(0, 3).map((r, i) => (
                <ReasonCard key={i} reason={r} />
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--accent-orange)' }}>
              群众更选
            </div>
            <div className="flex items-end justify-between mt-2 flex-wrap gap-3">
              <div>
                <div className="text-2xl font-bold gradient-text">
                  {crowdTop.brand} {crowdTop.model}
                </div>
                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {crowdTopPct.toFixed(1)}% vs 你的 {userPickPct.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="mt-5">
              <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--accent-cyan)' }}>
                为什么更多人选 {crowdTop.brand}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-2">
                {reasonsFor.slice(0, 3).map((r, i) => (
                  <ReasonCard key={i} reason={r} />
                ))}
              </div>
            </div>

            {reasonsAgainst.length > 0 && (
              <div className="mt-5">
                <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-dim)' }}>
                  也有人坚持像你一样选 {userPick.brand}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                  {reasonsAgainst.slice(0, 2).map((r, i) => (
                    <ReasonCard key={i} reason={r} />
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2 mt-6">
              <button
                onClick={onStay}
                className="px-4 py-2 rounded-lg text-sm cursor-pointer"
                style={{
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border)',
                }}
              >
                坚持 {userPick.model}
              </button>
              <button
                onClick={onSwitch}
                className="px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer"
                style={{ background: 'var(--gradient-hero)', color: '#000' }}
              >
                改投 {crowdTop.model}
              </button>
              <button
                onClick={onBackToGrid}
                className="px-4 py-2 rounded-lg text-sm cursor-pointer"
                style={{
                  background: 'transparent',
                  color: 'var(--text-dim)',
                }}
              >
                还想看更多
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
