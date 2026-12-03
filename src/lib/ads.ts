/**
 * Google AdSense helpers.
 * Everything is driven by NEXT_PUBLIC_ADSENSE_* env vars at build time so a static export
 * stays clean in local dev and turns on automatically once a publisher ID is configured.
 */

export const ADSENSE_TAG_ID = 'f08c47fec0942fa0';
export const DEFAULT_ADSENSE_CLIENT = 'ca-pub-3507796638578704';

export type AdPlacement = 'guide' | 'distance';

/** Accepts either "ca-pub-1234567890123456" or "pub-1234567890123456"; returns "ca-pub-…" or null. */
export function normalizeAdSenseClient(raw?: string | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  const candidate = trimmed.startsWith('pub-') ? `ca-${trimmed}` : trimmed;
  return /^ca-pub-\d{10,20}$/.test(candidate) ? candidate : null;
}

/** Seller ID for /ads.txt ("pub-1234567890123456"), or null when unconfigured. */
export function adSensePublisherId(raw?: string | null): string | null {
  const client = normalizeAdSenseClient(raw);
  return client ? client.slice(3) : null;
}

/** Validates a numeric AdSense ad-unit slot ID (e.g. "1234567890"). */
export function normalizeAdSenseSlot(raw?: string | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  return /^\d{6,20}$/.test(trimmed) ? trimmed : null;
}

export function getAdSenseClient(): string | null {
  if (process.env.NEXT_PUBLIC_ADSENSE_CLIENT !== undefined) {
    return normalizeAdSenseClient(process.env.NEXT_PUBLIC_ADSENSE_CLIENT);
  }
  return DEFAULT_ADSENSE_CLIENT;
}

export function getAdSenseSlot(placement: AdPlacement): string | null {
  const specific =
    placement === 'guide'
      ? process.env.NEXT_PUBLIC_ADSENSE_SLOT_GUIDE
      : process.env.NEXT_PUBLIC_ADSENSE_SLOT_DISTANCE;
  return normalizeAdSenseSlot(specific) ?? normalizeAdSenseSlot(process.env.NEXT_PUBLIC_ADSENSE_SLOT);
}

/** Plain-text body for /ads.txt following IAB ads.txt v1.1. */
export function adsTxtBody(rawClient?: string | null): string {
  const pubId = adSensePublisherId(rawClient);
  if (!pubId) {
    return '# Set NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX to publish your Google AdSense seller record.\n';
  }
  return `google.com, ${pubId}, DIRECT, ${ADSENSE_TAG_ID}\n`;
}
