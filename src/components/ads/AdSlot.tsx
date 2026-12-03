import { getAdSenseClient, getAdSenseSlot, type AdPlacement } from '@/lib/ads';
import type { Lang } from '@/lib/i18n/copy';
import { AdUnit } from './AdUnit';

/**
 * Manual display ad slot for informational pages (guides and distance reference pages).
 * Renders nothing until both NEXT_PUBLIC_ADSENSE_CLIENT and a slot ID are configured,
 * so unconfigured builds and review passes never show empty frames.
 */
export function AdSlot({
  lang,
  placement,
  className,
}: {
  lang: Lang;
  placement: AdPlacement;
  className?: string;
}) {
  const client = getAdSenseClient();
  const slot = getAdSenseSlot(placement);
  if (!client || !slot) return null;

  const label = lang === 'zh' ? '广告' : 'Advertisement';
  return <AdUnit client={client} slot={slot} label={label} className={className} />;
}
