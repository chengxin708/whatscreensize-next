import { Suspense } from 'react';
import { BentoGrid } from '@/components/bento/BentoGrid';
import { CalculatorTile } from '@/components/bento/CalculatorTile';
import { TodayDuelTile } from '@/components/bento/TodayDuelTile';
import { MonthChampionTile } from '@/components/bento/MonthChampionTile';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'WhatScreenSize — Find your screen size and join the monthly arena',
  description: 'Distance calculator + monthly mainstream TV arena. Vote for your pick and see how the crowd votes.',
};

export default function HomePage() {
  return (
    <main>
      <BentoGrid>
        <CalculatorTile />
        <Suspense fallback={<div className="bento-card min-h-[160px]" />}>
          <TodayDuelTile sizeInches={65} />
        </Suspense>
        <Suspense fallback={<div className="bento-card min-h-[160px]" />}>
          <MonthChampionTile sizeInches={65} />
        </Suspense>
        <Suspense fallback={<div className="bento-card min-h-[160px]" />}>
          <MonthChampionTile sizeInches={75} />
        </Suspense>
        <Suspense fallback={<div className="bento-card min-h-[160px]" />}>
          <MonthChampionTile sizeInches={85} />
        </Suspense>
        <Suspense fallback={<div className="bento-card min-h-[160px]" />}>
          <MonthChampionTile sizeInches={55} />
        </Suspense>
      </BentoGrid>
    </main>
  );
}
