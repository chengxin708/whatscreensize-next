'use client';

import { useEffect, useState } from 'react';
import { Steps, type StepItem } from './Steps';
import { lastRememberedSize } from '@/components/site/NavLinks';
import { DEFAULT_TV_SIZE } from '@/components/site/navItems';
import { copyFor, formatDistance, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { flowQuery } from '@/lib/flow';
import { useTvFlow } from '@/lib/useFlow';

/**
 * ① Size → ② Model → ③ Before you buy. Done steps link back and show the
 * answer given there; the current step is marked; later steps are inert.
 */
export function StepBar({
  lang,
  step,
  size,
  modelName,
  distanceM,
}: {
  lang: Lang;
  step: 1 | 2 | 3;
  size?: number;
  modelName?: string;
  /** a page about one distance (the "10 feet" page) shows that, not the visitor's saved one */
  distanceM?: number;
}) {
  const t = copyFor(lang);
  const { flow } = useTvFlow();
  const q = flowQuery(flow);
  // "Best TVs" goes to the size on this page, else the one last worked out
  const [remembered, setRemembered] = useState<number | null>(null);
  useEffect(() => setRemembered(lastRememberedSize()), []);
  const bestSize = size ?? remembered ?? DEFAULT_TV_SIZE;
  const d = distanceM ?? flow.d;

  const items: StepItem[] = [
    {
      label: t.flow.steps[0],
      value: [size != null ? `${size}"` : null, d != null ? formatDistance(d, flow.u, lang) : null].filter(Boolean).join(' · ') || null,
      href: `${hrefFor(lang, '/')}${flowQuery({ ...flow, d })}`,
    },
    {
      label: t.flow.steps[1],
      value: step === 3 ? modelName ?? null : null,
      href: `${hrefFor(lang, `/tv/${bestSize}`)}${q}`,
    },
    { label: t.flow.steps[2], value: null, href: null },
  ];

  return <Steps items={items} current={step} label={t.flow.stepLabel} />;
}
