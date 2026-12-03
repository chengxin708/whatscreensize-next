import { describe, it, expect, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  ADSENSE_TAG_ID,
  DEFAULT_ADSENSE_CLIENT,
  adSensePublisherId,
  adsTxtBody,
  getAdSenseClient,
  getAdSenseSlot,
  normalizeAdSenseClient,
  normalizeAdSenseSlot,
} from '@/lib/ads';
import { AdSlot } from '@/components/ads/AdSlot';
import { infoDoc } from '@/lib/i18n/info';

const ENV_KEYS = [
  'NEXT_PUBLIC_ADSENSE_CLIENT',
  'NEXT_PUBLIC_ADSENSE_SLOT',
  'NEXT_PUBLIC_ADSENSE_SLOT_GUIDE',
  'NEXT_PUBLIC_ADSENSE_SLOT_DISTANCE',
] as const;

afterEach(() => {
  for (const k of ENV_KEYS) delete process.env[k];
  delete window.adsbygoogle;
});

describe('AdSense config helpers', () => {
  it('normalizes client IDs whether prefixed with ca- or not, and rejects junk', () => {
    expect(normalizeAdSenseClient('ca-pub-1234567890123456')).toBe('ca-pub-1234567890123456');
    expect(normalizeAdSenseClient('  pub-1234567890123456 ')).toBe('ca-pub-1234567890123456');
    expect(adSensePublisherId('ca-pub-1234567890123456')).toBe('pub-1234567890123456');
    expect(normalizeAdSenseClient('')).toBeNull();
    expect(normalizeAdSenseClient('ca-pub-abc')).toBeNull();
    expect(normalizeAdSenseClient('UA-12345-1')).toBeNull();
  });

  it('resolves placement-specific slot IDs with fallback to the default slot', () => {
    expect(normalizeAdSenseSlot('1234567890')).toBe('1234567890');
    expect(normalizeAdSenseSlot('slot-1')).toBeNull();

    process.env.NEXT_PUBLIC_ADSENSE_SLOT = '1111111111';
    expect(getAdSenseSlot('guide')).toBe('1111111111');
    expect(getAdSenseSlot('distance')).toBe('1111111111');

    process.env.NEXT_PUBLIC_ADSENSE_SLOT_GUIDE = '2222222222';
    expect(getAdSenseSlot('guide')).toBe('2222222222');
    expect(getAdSenseSlot('distance')).toBe('1111111111');
  });

  it('uses the site publisher ID by default and allows overriding or disabling via env', () => {
    expect(getAdSenseClient()).toBe(DEFAULT_ADSENSE_CLIENT);
    expect(adsTxtBody(getAdSenseClient())).toBe(
      `google.com, pub-3507796638578704, DIRECT, ${ADSENSE_TAG_ID}\n`,
    );
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT = '';
    expect(getAdSenseClient()).toBeNull();
    expect(adsTxtBody(getAdSenseClient())).toMatch(/^# Set NEXT_PUBLIC_ADSENSE_CLIENT/);
  });
});

describe('AdSlot component', () => {
  it('renders nothing when client or slot is not configured', () => {
    const { container } = render(<AdSlot lang="en" placement="guide" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders a labeled responsive ad unit and pushes once when configured', () => {
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT = 'ca-pub-1234567890123456';
    process.env.NEXT_PUBLIC_ADSENSE_SLOT = '9876543210';

    render(<AdSlot lang="zh" placement="guide" />);
    const region = screen.getByRole('complementary', { name: '广告' });
    expect(region).toBeInTheDocument();
    const ins = region.querySelector('ins.adsbygoogle');
    expect(ins).toHaveAttribute('data-ad-client', 'ca-pub-1234567890123456');
    expect(ins).toHaveAttribute('data-ad-slot', '9876543210');
    expect(window.adsbygoogle).toHaveLength(1);
  });
});

describe('Privacy policy AdSense disclosures', () => {
  it('discloses Google AdSense cookies and opt-out links in both English and Chinese', () => {
    for (const [lang, heading] of [
      ['en', 'Advertising'],
      ['zh', '广告'],
    ] as const) {
      const doc = infoDoc('privacy', lang);
      const section = doc.sections.find((s) => s.heading === heading);
      expect(section).toBeDefined();
      expect(section!.body.join(' ')).toMatch(/Google AdSense/);
      expect(section!.links?.map((l) => l.href)).toContain('https://adssettings.google.com');
    }
  });
});
