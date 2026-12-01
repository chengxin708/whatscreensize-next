'use client';

import { Steps, type StepItem } from './Steps';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { monitorFlowQuery } from '@/lib/monitorFlow';
import { useMonitorFlow } from '@/lib/useMonitorFlow';

const distLabel = (cm: number, u: 'imperial' | 'metric', lang: Lang) =>
  u === 'imperial'
    ? `${Math.round(cm / 2.54)}${lang === 'zh' ? ' 英寸' : ' in'}`
    : `${cm}${lang === 'zh' ? ' 厘米' : ' cm'}`;

/** ① Distance → ② Model → ③ Before you buy, for monitors. */
export function MonitorStepBar({ lang, step, modelName }: { lang: Lang; step: 1 | 2 | 3; modelName?: string }) {
  const t = copyFor(lang);
  const { flow } = useMonitorFlow();
  const q = monitorFlowQuery(flow);
  const first = [flow.cm != null ? distLabel(flow.cm, flow.u, lang) : null, flow.screen !== 'any' ? t.mon.screen[flow.screen] : null]
    .filter(Boolean)
    .join(lang === 'zh' ? '，' : ', ');
  const items: StepItem[] = [
    { label: t.mflow.steps[0], value: first || null, href: `${hrefFor(lang, '/monitor')}${q}` },
    { label: t.mflow.steps[1], value: step === 3 ? modelName ?? null : null, href: `${hrefFor(lang, '/monitor/best')}${q}` },
    { label: t.mflow.steps[2] },
  ];
  return <Steps items={items} current={step} label={t.flow.stepLabel} />;
}
