/**
 * The plain-text copies of the site that AI assistants and answer engines read:
 * /llms.txt (a short map with the key facts) and /llms-full.txt (the same, plus every table,
 * the scoring method and the guides in full). Every number here is computed from the same
 * calculator, catalog and price data the pages use, so the text always matches the site.
 */
import 'server-only';
import { allMonitors, availableSizes, listingsForSize, pricesUpdatedAt } from '@/lib/catalog/data';
import { RETAILER_NAMES, STORE_ORDER } from '@/lib/catalog/types';
import { guideMarkdown, listGuides } from '@/lib/guides';
import { DISTANCE_FEET, distanceSlug } from '@/lib/faq';
import { commonMonitorPpi, FOV, idealDistanceRange, tvSizeGuide } from '@/lib/calculators';
import { TV_TIERS, tierPicksFor, toCompact } from '@/lib/reco/recommend';
import { idealPpi, sharpFromCm } from '@/lib/reco/monitorScoring';
import { formatUsd } from '@/lib/pricing/stats';
import { CONTACT_EMAIL, INFO_PAGES, infoDoc, OPERATOR } from '@/lib/i18n/info';
import { absolute, BRAND } from '@/lib/seo';

const FT = 0.3048;
const DIAG_PER_WIDTH = 1 / 0.8716;
/** inches of 16:9 diagonal per inch of distance at a given horizontal angle */
const ratio = (deg: number) => 2 * Math.tan((deg * Math.PI) / 360) * DIAG_PER_WIDTH;

const storeList = () => {
  const names = STORE_ORDER.map((r) => (r === 'official' ? 'the makers’ own online stores' : RETAILER_NAMES[r]));
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
};

const TIER_LABEL = { top: 'best picture (OLED and RGB Mini-LED)', mid: 'second tier (Mini-LED)', basic: 'third tier (regular 4K LED)' };

function summary(): string[] {
  return [
    `# ${BRAND}`,
    '',
    `> A free calculator that tells you what size TV to buy for how far you sit, then which TVs are worth buying at that size, with US prices from ${storeList()} checked three times a day. It also finds the monitor size and resolution that look sharp from your desk distance, ranks monitors by use, and checks whether a TV fits your stand or a monitor arm can hold a monitor. English and Chinese, no account needed.`,
    '',
  ];
}

function keyFacts(): string[] {
  const updated = pricesUpdatedAt();
  const c = ratio(FOV.comfort);
  const i = ratio(FOV.immersive);
  return [
    '## Key facts',
    `- TV size rule: the screen should fill about ${FOV.comfort}° of your horizontal view for TV and movies (the SMPTE guideline); about ${FOV.immersive}° feels like a cinema (close to THX). For a 16:9 TV that is a diagonal of about ${c.toFixed(2)} × your viewing distance (${i.toFixed(2)} × for the cinema feel), measured from your eyes to the screen. The site then picks the smallest size stores sell that is no more than about 8% under that diagonal, leaning bigger because people more often regret a TV that is too small.`,
    `- Example: at 10 feet (3.0 m) the right size is ${tvSizeGuide(10 * FT).recommended} inches, or ${tvSizeGuide(10 * FT).immersive} inches for a cinema feel.`,
    `- Monitor sharpness rule: a 20/20 eye resolves about 1 arc-minute, so pixels disappear at about 8732 ÷ distance in cm pixels per inch (3438 ÷ distance in inches). At a typical 70 cm (28 in) desk distance that is about ${idealPpi(70)} PPI. A monitor at that density or above is rated sharp, within 15% is fine, below that is soft.`,
    '- How TVs are ranked: five part scores worked out from published specs and independent lab measurements (contrast, brightness, motion and gaming, HDR formats, picture processing), weighted by use: everyday, movies at night, bright rooms, gaming, sports. Each size gets three tiers: the best picture (OLED and RGB Mini-LED), Mini-LED, and regular 4K.',
    '- How monitors are ranked: sharpness at your distance, motion, contrast, HDR, color, connectivity (USB-C power, KVM) and workspace, weighted by use: everyday, fast games, story games and movies, work and coding, photo and video.',
    `- Prices: US dollars, checked three times a day at ${storeList()}. The headline price is the lowest fresh, in-stock price, compared with the past 90 days to flag a 90-day low or a price above usual. When no store price has been found yet, the launch price is shown and labeled.`,
    '- Independence: no brand or store can pay for a ranking. Some store links are affiliate links and some pages show labeled Google AdSense ads; neither changes a ranking.',
    `- Run by ${OPERATOR}${CONTACT_EMAIL ? ` (${CONTACT_EMAIL})` : ''}.`,
    updated ? `- Prices last checked: ${updated.toISOString()}` : '- Prices are checked three times a day.',
    '',
  ];
}

function distanceSection(): string[] {
  return [
    '## TV size by viewing distance',
    `- [TV size by viewing distance chart, 5 to 16 feet](${absolute('/tv-size')})`,
    ...DISTANCE_FEET.map((ft) => {
      const g = tvSizeGuide(ft * FT);
      const bigger = g.immersive > g.recommended ? `${g.immersive} inches for a cinema feel` : 'already the largest common size';
      return `- [What size TV for ${ft} feet (${(ft * FT).toFixed(1)} m)](${absolute(`/tv-size/${distanceSlug(ft)}`)}): ${g.recommended} inches (${bigger})`;
    }),
    '',
  ];
}

function bestTvSection(): string[] {
  const out = ['## Best TVs by size (three tiers, all-round ranking, today’s lowest price)'];
  for (const { size, count } of availableSizes(3)) {
    const p = tierPicksFor(listingsForSize(size).map(toCompact), 'everyday');
    const picks = TV_TIERS.filter((tier) => p[tier].length > 0)
      .map(
        (tier) =>
          `${TIER_LABEL[tier]}: ${p[tier].map(({ tv }) => `${tv.name} (${tv.priceIsMsrp ? 'launch price ' : ''}${formatUsd(tv.priceCents)})`).join(', ')}`
      )
      .join('; ');
    out.push(`- [Best ${size}-inch TVs](${absolute(`/tv/${size}`)}), ${count} TVs tracked. ${picks}`);
  }
  out.push('');
  return out;
}

function monitorSection(): string[] {
  return [
    '## Monitors',
    `- [Monitor size and resolution calculator](${absolute('/monitor')}): set your eye-to-screen distance to see which sizes and resolutions look sharp from there, then rank ${allMonitors().length} monitors for gaming, work or photo editing.`,
    `- [Best monitors for your desk](${absolute('/monitor/best')}): the monitors worth buying for your distance and use, with today’s prices and monitor arms that can hold them.`,
    '',
  ];
}

function guideSection(): string[] {
  return ['## Guides', ...listGuides().map((g) => `- [${g.title}](${absolute(`/guides/${g.slug}`)}): ${g.description}`), ''];
}

function siteSection(): string[] {
  return [
    '## About the site',
    ...INFO_PAGES.map((p) => {
      const d = infoDoc(p, 'en');
      return `- [${d.title}](${absolute(`/${p}`)}): ${d.description}`;
    }),
    '',
    '## Chinese (Simplified)',
    `Every page has a Chinese version under /zh, for example [电视尺寸计算器](${absolute('/zh')}), [按观看距离选电视尺寸](${absolute('/zh/tv-size')}), [显示器尺寸与分辨率计算器](${absolute('/zh/monitor')}) and [选购指南](${absolute('/zh/guides')}).`,
    '',
  ];
}

/** /llms.txt */
export function llmsTxt(): string {
  return [
    ...summary(),
    ...keyFacts(),
    ...distanceSection(),
    ...bestTvSection(),
    ...monitorSection(),
    ...guideSection(),
    ...siteSection(),
    '## Optional',
    `- [Full text for AI assistants](${absolute('/llms-full.txt')}): every table, the scoring method and all guides in one file.`,
    '',
  ].join('\n');
}

const SEAT_SIZES = [43, 50, 55, 65, 75, 85, 98, 100, 115];
/** [label, size, the monitor calculator's resolution key] */
const MONITORS: Array<[string, number, string]> = [
  ['24-inch 1080p', 24, 'FHD'],
  ['27-inch 1080p', 27, 'FHD'],
  ['24-inch 1440p', 24, 'QHD'],
  ['27-inch 1440p', 27, 'QHD'],
  ['32-inch 1440p', 32, 'QHD'],
  ['27-inch 4K', 27, '4K'],
  ['32-inch 4K', 32, '4K'],
  ['27-inch 5K', 27, '5K'],
  ['34-inch ultrawide 3440 × 1440', 34, 'WQHD'],
  ['49-inch super ultrawide 5120 × 1440', 49, 'DQHD'],
];

function tables(): string[] {
  const ft = (m: number) => (m / FT).toFixed(1);
  return [
    '## Table: TV size by viewing distance',
    '',
    'Exact diagonals are the 30° (comfortable) and 36° (cinema) sizes. The recommended and cinema sizes are the smallest sizes stores sell that are no more than about 8% under them.',
    '',
    '| Distance | Exact 30° size | Recommended | Exact 36° size | Cinema feel |',
    '| --- | --- | --- | --- | --- |',
    ...DISTANCE_FEET.map((d) => {
      const g = tvSizeGuide(d * FT);
      return `| ${d} ft (${(d * FT).toFixed(1)} m) | ${g.comfortDiagonal.toFixed(0)}" | ${g.recommended}" | ${g.immersiveDiagonal.toFixed(0)}" | ${g.immersive}" |`;
    }),
    '',
    '## Table: how far to sit from each TV size',
    '',
    'The range where the screen fills 28° to 36° of your view.',
    '',
    '| TV size | Closest | Farthest |',
    '| --- | --- | --- |',
    ...SEAT_SIZES.map((s) => {
      const r = idealDistanceRange(s);
      return `| ${s}" | ${ft(r.min)} ft (${r.min.toFixed(1)} m) | ${ft(r.max)} ft (${r.max.toFixed(1)} m) |`;
    }),
    '',
    '## Table: when monitor pixels stop being visible',
    '',
    '| Monitor | Pixel density | Pixels invisible from |',
    '| --- | --- | --- |',
    ...MONITORS.map(([name, size, res]) => {
      const ppi = commonMonitorPpi(size, res) ?? 0;
      const cm = sharpFromCm(ppi);
      return `| ${name} | ${ppi} PPI | ${Math.round(cm / 2.54)} in (${cm} cm) |`;
    }),
    '',
    '## Table: pixel density needed at each desk distance',
    '',
    '| Eye to screen | PPI needed |',
    '| --- | --- |',
    ...[50, 60, 70, 80, 90, 100].map((cm) => `| ${cm} cm (${Math.round(cm / 2.54)} in) | ${idealPpi(cm)} |`),
    '',
  ];
}

function monitorCatalog(): string[] {
  const rows = allMonitors()
    .slice()
    .sort((a, b) => a.m.size - b.m.size || a.m.name.localeCompare(b.m.name));
  return [
    '## Monitors tracked',
    '',
    '| Monitor | Size | Resolution | Panel | Refresh | PPI | Price today |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map(
      (l) =>
        `| [${l.m.name}](${absolute(`/monitor/${l.m.slug}`)}) | ${l.m.size}" ${l.m.aspect} | ${l.m.resolution.replace('x', ' × ')} | ${l.m.panel} | ${l.m.refreshHz ? `${l.m.refreshHz} Hz` : 'n/a'} | ${l.ppi} | ${l.priceCents == null ? 'n/a' : `${l.priceIsMsrp ? 'launch price ' : ''}${formatUsd(l.priceCents)}`} |`
    ),
    '',
  ];
}

function infoText(): string[] {
  const out: string[] = [];
  for (const p of ['methodology', 'about'] as const) {
    const d = infoDoc(p, 'en');
    out.push(`## ${d.title}`, '', `Source: ${absolute(`/${p}`)}`, '', d.lede, '');
    for (const s of d.sections) {
      out.push(`### ${s.heading}`, '', ...s.body.flatMap((b) => [b, '']));
    }
  }
  return out;
}

function guidesFull(): string[] {
  const out: string[] = [];
  for (const g of listGuides()) {
    const md = guideMarkdown(g.slug, 'en');
    if (!md) continue;
    // demote the guide's headings one level so they sit under this file's sections
    const body = md.replace(/^(#{1,5}) /gm, '#$1 ').trim();
    out.push(`Source: ${absolute(`/guides/${g.slug}`)}`, '', body, '', '---', '');
  }
  return out;
}

/** /llms-full.txt */
export function llmsFullTxt(): string {
  return [
    ...summary(),
    ...keyFacts(),
    ...tables(),
    ...distanceSection(),
    ...bestTvSection(),
    ...monitorSection(),
    ...monitorCatalog(),
    ...infoText(),
    '# Guides',
    '',
    ...guidesFull(),
    ...siteSection(),
  ].join('\n');
}
