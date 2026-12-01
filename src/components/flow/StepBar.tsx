'use client';

import { Steps, type StepItem } from './Steps';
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
}: {
  lang: Lang;
  step: 1 | 2 | 3;
  size?: number;
  modelName?: string;
}) {
  const t = copyFor(lang);
  const { flow } = useTvFlow();
  const q = flowQuery(flow);

  const items: StepItem[] = [
    {
      label: t.flow.steps[0],
      value:
        size != null
          ? `${size}"${flow.d != null ? ` · ${formatDistance(flow.d, flow.u, lang)}` : ''}`
          : flow.d != null
            ? formatDistance(flow.d, flow.u, lang)
            : null,
      href: `${hrefFor(lang, '/')}${q}`,
    },
    {
      label: t.flow.steps[1],
      value: step === 3 ? modelName ?? null : null,
      href: size != null ? `${hrefFor(lang, `/tv/${size}`)}${q}` : null,
    },
    { label: t.flow.steps[2], value: null, href: null },
  ];

  return <Steps items={items} current={step} label={t.flow.stepLabel} />;
}
