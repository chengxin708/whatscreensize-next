'use client';

import { useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { calculateTVSize } from '@/lib/calculators';
import { AdjustButton } from '@/components/shared/AdjustButton';
import { RangeSlider } from '@/components/shared/RangeSlider';
import { useTranslation } from '@/lib/i18n/useTranslation';
import { fadeUp } from '@/lib/design/motion';
import type { UnitType } from '@/types/calculator';

export function CalculatorTile() {
  const { t } = useTranslation();
  const [unit, setUnit] = useState<UnitType>('imperial');
  const [value, setValue] = useState(98); // inches when imperial, cm when metric

  const min = unit === 'imperial' ? 36 : 91;
  const max = unit === 'imperial' ? 240 : 610;

  const handleUnit = useCallback(
    (next: UnitType) => {
      if (next === unit) return;
      setValue(next === 'metric' ? Math.round(value * 2.54) : Math.round(value / 2.54));
      setUnit(next);
    },
    [unit, value]
  );

  const distanceMeters = useMemo(
    () => (unit === 'imperial' ? (value * 2.54) / 100 : value / 100),
    [unit, value]
  );

  const result = useMemo(() => calculateTVSize(distanceMeters), [distanceMeters]);

  const displayValue = useMemo(() => {
    if (unit === 'imperial') {
      const ft = Math.floor(value / 12);
      const inch = value % 12;
      return inch > 0 ? `${ft} ft ${inch} in` : `${ft} ft`;
    }
    return `${value} cm`;
  }, [unit, value]);

  return (
    <motion.div
      className="bento-card glow col-span-1 md:col-span-2"
      variants={fadeUp}
      initial="hidden"
      animate="visible"
    >
      <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--accent-orange)' }}>
        {t.labelDistance}
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div>
          <div className="text-5xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {displayValue}
          </div>
          <div className="text-sm mt-1" style={{ color: 'var(--text-dim)' }}>
            → Best <span className="gradient-text font-bold">{result.best}"</span>
            <span className="mx-2">·</span>
            Good {result.good}"
          </div>
        </div>

        <div
          className="flex rounded-full overflow-hidden text-xs"
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)' }}
        >
          <button
            onClick={() => handleUnit('imperial')}
            className="px-3 py-1.5 cursor-pointer"
            style={{
              background: unit === 'imperial' ? 'var(--accent-orange)' : 'transparent',
              color: unit === 'imperial' ? '#000' : 'var(--text-secondary)',
            }}
          >
            ft/in
          </button>
          <button
            onClick={() => handleUnit('metric')}
            className="px-3 py-1.5 cursor-pointer"
            style={{
              background: unit === 'metric' ? 'var(--accent-orange)' : 'transparent',
              color: unit === 'metric' ? '#000' : 'var(--text-secondary)',
            }}
          >
            cm
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        <AdjustButton onClick={() => setValue((v) => Math.max(min, v - 1))} direction="decrement" longPressCallback={() => setValue((v) => Math.max(min, v - 1))} />
        <RangeSlider min={min} max={max} value={value} onChange={setValue} displayValue={displayValue} />
        <AdjustButton onClick={() => setValue((v) => Math.min(max, v + 1))} direction="increment" longPressCallback={() => setValue((v) => Math.min(max, v + 1))} />
      </div>

      <div className="mt-4 flex gap-2">
        <Link
          href={`/tv/${result.best}?d=${distanceMeters.toFixed(2)}`}
          className="flex-1 text-center rounded-lg py-2.5 text-sm font-semibold cursor-pointer"
          style={{ background: 'var(--gradient-hero)', color: '#000' }}
        >
          → 进入 {result.best}" 擂台
        </Link>
        <Link
          href={`/tv/${result.good}?d=${distanceMeters.toFixed(2)}`}
          className="flex-1 text-center rounded-lg py-2.5 text-sm font-semibold cursor-pointer"
          style={{
            background: 'transparent',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border)',
          }}
        >
          {result.good}"
        </Link>
      </div>
    </motion.div>
  );
}
