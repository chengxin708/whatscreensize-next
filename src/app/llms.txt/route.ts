import { allMonitors, availableSizes, listingsForSize, pricesUpdatedAt } from '@/lib/catalog/data';
import { listGuides } from '@/lib/guides';
import { DISTANCE_FEET, distanceSlug } from '@/lib/faq';
import { tvSizeGuide } from '@/lib/calculators';
import { TV_TIERS, tierPicksFor, toCompact } from '@/lib/reco/recommend';
import { formatUsd } from '@/lib/pricing/stats';
import { absolute, BRAND } from '@/lib/seo';

/** /llms.txt — a plain-text map of the site for AI assistants and answer engines. */
export const dynamic = 'force-static';

export function GET() {
  const updated = pricesUpdatedAt();
  const lines: string[] = [
    `# ${BRAND}`,
    '',
    '> Tells you what size TV to buy for how far you sit, then which TVs are worth buying at that size, with prices from Best Buy, Amazon and Walmart checked three times a day (US market).',
    '',
    'How sizes are chosen: the screen should fill about 30° of your horizontal view for TV and movies (SMPTE guideline); about 36° feels like a cinema (close to THX). Sizes are rounded up to sizes stores sell.',
    'How TVs are ranked: scores from published specs and lab measurements (panel type, dimming zones, peak HDR brightness, refresh rate, HDMI 2.1 ports), weighted by use: everyday, movies at night, bright rooms, gaming, sports. No paid placement.',
    updated ? `Prices last checked: ${updated.toISOString()}` : 'Prices are checked three times a day.',
    '',
    '## TV size by distance',
    `- [TV size by viewing distance chart](${absolute('/tv-size')})`,
    ...DISTANCE_FEET.map((ft) => {
      const g = tvSizeGuide(ft * 0.3048);
      return `- [What size TV for ${ft} feet](${absolute(`/tv-size/${distanceSlug(ft)}`)}): ${g.recommended} inches (${g.immersive} inches for a cinema feel)`;
    }),
    '',
    '## Best TVs by size (mainstream picks in three tiers, all-round ranking)',
  ];
  for (const { size, count } of availableSizes(3)) {
    const p = tierPicksFor(listingsForSize(size).map(toCompact), 'everyday');
    const label = { top: 'best picture (OLED and RGB)', mid: 'second tier (Mini-LED)', basic: 'third tier (regular 4K)' };
    const picks = TV_TIERS.filter((tier) => p[tier].length > 0)
      .map(
        (tier) =>
          `${label[tier]}: ${p[tier].map(({ tv }) => `${tv.name} (${tv.priceIsMsrp ? 'launch price ' : ''}${formatUsd(tv.priceCents)})`).join(', ')}`
      )
      .join('; ');
    lines.push(`- [Best ${size}-inch TVs](${absolute(`/tv/${size}`)}), ${count} TVs tracked. ${picks}`);
  }
  lines.push(
    '',
    '## Other tools',
    `- [Monitor finder and size calculator](${absolute('/monitor')}): set your eye-to-screen distance and use (gaming, work, photo) to rank ${allMonitors().length} monitors; sharpness is judged against the pixel density needed from that distance (1 arc-minute).`,
    '',
    '## Guides',
    ...listGuides().map((g) => `- [${g.title}](${absolute(`/guides/${g.slug}`)}): ${g.description}`),
    '',
    `Chinese (Simplified) version of every page: ${absolute('/zh')}`,
    ''
  );
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
