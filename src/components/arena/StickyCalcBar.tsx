'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface StickyCalcBarProps {
  currentSize: number;
  altSize: number;
  distanceMeters: number;
}

export function StickyCalcBar({ currentSize, altSize, distanceMeters }: StickyCalcBarProps) {
  const router = useRouter();
  return (
    <div
      className="sticky top-0 z-40 -mx-4 px-4 py-3 mb-6"
      style={{
        background: 'rgba(0,0,0,0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <div className="flex items-center justify-between max-w-6xl mx-auto">
        <button
          onClick={() => router.push('/')}
          className="text-xs cursor-pointer"
          style={{ color: 'var(--text-dim)' }}
        >
          ← Home
        </button>
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold gradient-text tabular-nums">{currentSize}"</span>
          <span className="text-xs" style={{ color: 'var(--text-dim)' }}>
            @ {distanceMeters.toFixed(1)}m
          </span>
        </div>
        <Link
          href={`/tv/${altSize}?d=${distanceMeters.toFixed(2)}`}
          className="text-xs px-3 py-1.5 rounded-full cursor-pointer"
          style={{
            background: 'rgba(255,255,255,0.06)',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border)',
          }}
        >
          切到 {altSize}"
        </Link>
      </div>
    </div>
  );
}
