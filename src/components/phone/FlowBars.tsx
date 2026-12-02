'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PhoneBar, type BarStep } from './PhoneBar';
import { lastRememberedSize } from '@/components/site/NavLinks';
import { DEFAULT_TV_SIZE } from '@/components/site/navItems';
import { deskDistance } from '@/components/monitor/NeedCard';
import { copyFor, formatDistance, type Lang } from '@/lib/i18n/copy';
import { hrefFor, tvModelPath, tvSizePath } from '@/lib/i18n/paths';
import { flowQuery } from '@/lib/flow';
import { useTvFlow } from '@/lib/useFlow';
import { rememberMonitor, rememberTv, useLastMonitor, useLastTv } from '@/lib/lastModel';
import { monitorFlowQuery } from '@/lib/monitorFlow';
import { useMonitorFlow } from '@/lib/useMonitorFlow';

/** What you answered on screen one, as a link back to it. */
function Context({ href, text, change }: { href: string; text: string; change: string }) {
  return (
    <Link href={href} className="flex h-11 min-w-0 items-center text-[14px] font-semibold no-underline">
      <span className="truncate">{text}</span>
      <span className="ml-1.5 shrink-0 font-medium text-painter underline underline-offset-2">{change}</span>
    </Link>
  );
}

/** Top bar for the TV flow's three phone screens. */
export function TvBar({
  lang,
  step,
  size,
  family,
  modelName,
  query,
}: {
  lang: Lang;
  step: 1 | 2 | 3;
  /** the size on this page; on screen one, the size worked out so far */
  size?: number;
  /** screen three */
  family?: string;
  modelName?: string;
  /** screen one passes its own, which includes the distance before it is saved */
  query?: string;
}) {
  const t = copyFor(lang);
  const { flow, ready } = useTvFlow();
  const q = query ?? flowQuery(flow);
  const last = useLastTv();
  const [remembered, setRemembered] = useState<number | null>(null);
  useEffect(() => setRemembered(lastRememberedSize()), []);
  useEffect(() => {
    if (step === 3 && size && family) rememberTv({ size, family });
  }, [step, size, family]);

  const listSize = size ?? remembered ?? DEFAULT_TV_SIZE;
  const home = `${hrefFor(lang, '/')}${q}`;
  const list = `${tvSizePath(lang, listSize)}${q}`;
  const steps: [BarStep, BarStep, BarStep] = [
    { label: t.cam.steps[0], href: home },
    { label: t.cam.steps[1], href: list },
    { label: t.cam.steps[2], href: last && last.size === listSize ? `${tvModelPath(lang, last.size, last.family)}${q}` : null },
  ];
  const place = flow.place === 'stand' ? t.cam.ctxStand : t.cam.ctxWall;
  const context = t.cam.tvContext(listSize, ready && flow.d != null ? formatDistance(flow.d, flow.u, lang) : null, ready ? place : null);
  return (
    <PhoneBar
      lang={lang}
      section="tv"
      current={step}
      steps={steps}
      back={step === 1 ? undefined : { href: step === 2 ? home : list, label: t.cam.back }}
      title={step === 3 ? modelName : undefined}
    >
      {step === 2 && <Context href={home} text={context} change={t.cam.change} />}
    </PhoneBar>
  );
}

/** Top bar for the monitor flow's three phone screens. */
export function MonitorBar({ lang, step, slug, modelName }: { lang: Lang; step: 1 | 2 | 3; slug?: string; modelName?: string }) {
  const t = copyFor(lang);
  const { flow, ready } = useMonitorFlow();
  const q = monitorFlowQuery(flow);
  const last = useLastMonitor();
  useEffect(() => {
    if (step === 3 && slug) rememberMonitor(slug);
  }, [step, slug]);

  const home = `${hrefFor(lang, '/monitor')}${q}`;
  const list = `${hrefFor(lang, '/monitor/best')}${q}`;
  const steps: [BarStep, BarStep, BarStep] = [
    { label: t.cam.steps[0], href: home },
    { label: t.cam.steps[1], href: list },
    { label: t.cam.steps[2], href: last ? `${hrefFor(lang, `/monitor/${last}`)}${q}` : null },
  ];
  const context = t.cam.monitorContext(
    ready && flow.screen !== 'any' ? t.cam.screenShort[flow.screen] : null,
    ready && flow.cm != null ? deskDistance(flow.cm, flow.u, lang) : null,
  );
  return (
    <PhoneBar
      lang={lang}
      section="monitor"
      current={step}
      steps={steps}
      back={step === 1 ? undefined : { href: step === 2 ? home : list, label: t.cam.back }}
      title={step === 3 ? modelName : undefined}
    >
      {step === 2 && <Context href={home} text={context} change={t.cam.change} />}
    </PhoneBar>
  );
}
