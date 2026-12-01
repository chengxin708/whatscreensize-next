'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { copyFor, formatDistance, type Lang } from '@/lib/i18n/copy';
import { sizeFit } from '@/lib/calculators';
import { hrefFor } from '@/lib/i18n/paths';

/** "From your seat (9 ft): right size." — only when the visitor came from the calculator. */
export function SeatFit({ lang, size }: { lang: Lang; size: number }) {
  const [d, setD] = useState<number | null>(null);
  useEffect(() => {
    const v = Number(new URLSearchParams(window.location.search).get('d'));
    if (v >= 0.9 && v <= 6.1) setD(v);
  }, []);
  if (d == null) return null;
  const t = copyFor(lang);
  const fit = sizeFit(size, d);
  const good = fit === 'ideal' || fit === 'immersive';
  return (
    <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[17px]">
      <span className={`inline-block h-3 w-3 rounded-[2px] ${good ? 'bg-tape' : 'bg-high'}`} aria-hidden="true" />
      <span>{t.sizePage.fromSeat(formatDistance(d, lang === 'zh' ? 'metric' : 'imperial', lang), t.fit[fit])}</span>
      <Link href={`${hrefFor(lang, '/')}?d=${d.toFixed(2)}`} className="link text-[15px]">
        {lang === 'zh' ? '调整距离' : 'Change distance'}
      </Link>
    </p>
  );
}
