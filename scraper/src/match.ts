import type { Listing, Target } from './types';

/** Listings that are not the plain TV/monitor: bundles, accessories made "for" a model. Used units: see isUsedTitle. */
const EXCLUDE = new RegExp(
  [
    String.raw`\b(bundle|package|combo|protection|warranty)\b`,
    String.raw`\b(sound ?bar|subwoofer|mount(?:ing)? (?:kit|bracket)|wall mount|bracket|cover|dust|screen protector|stand only|remote only|replacement|parts|power cord)\b`,
    // a screen sold together with something: "TV with a WireLogic HDMI Cable", "with Walts Fixed Mount ... Surge Protector"
    String.raw`\b(hdmi cable|surge protector|outlet surge|fixed mount|tilt(?:ing)? mount|full[- ]motion mount|installation)\b`,
    String.raw`\bwith (?:an? )?(?:[\w.&'"”-]+ ){0,6}(?:cable|mount|soundbar|plan|kit)\b`,
    String.raw`\b(compatible with|designed for|fits)\b`,
    String.raw`\bfor (?:sony|lg|samsung|tcl|hisense|vizio|roku|insignia|asus|dell|msi|acer|benq|gigabyte|aoc|alienware)\b`,
  ].join('|'),
  'i'
);

/**
 * Not a new unit. Every store has its own word: Walmart puts "Restored" in front of the title, Amazon adds
 * "(Renewed)", others say refurbished, open box, pre-owned or used. A Walmart listing can switch: the same item id
 * is titled "Restored Hisense ..." while a refurbished unit is on offer and "Hisense ..." when a new one is back.
 */
const USED = new RegExp(
  [
    // "not refurbished", "never used": a new unit saying so
    String.raw`(?<!\b(?:not|non|never|no)[\s-]+)\b(?:refurb(?:ished)?|reconditioned|pre[\s-]?owned)\b`,
    String.raw`(?<!\b(?:not|non|never|no)[\s-]+)(?<!\beasy[\s-])\bopen[\s-]?box\b`,
    // "restored colors" describes the picture, not the unit
    String.raw`(?<!\b(?:not|non|never|no)[\s-]+)\b(?:restored|re-?newed)\b(?!\s+(?:colou?rs?|details?|pictures?|images?|contrast|clarity|sound|audio|design|look)\b)`,
    // "can be used as a TV", "used for gaming" describe what it does
    String.raw`(?<!\b(?:not|non|never|no|be|is|are|commonly|widely|often)[\s-]+)\bused\b(?!\s+(?:for|as|with|in|by|to|on|at|when)\b)`,
  ].join('|'),
  'i'
);

export function isUsedTitle(title: string): boolean {
  return USED.test(title);
}

/** Two or more; capped at 12 so a screen size in front of the word ("27 Pack of 1") is not read as a count. */
const COUNT = String.raw`(?:[2-9]|1[0-2]|two|three|four|five|six|eight|ten|twelve)`;

/**
 * Several of the product sold as one listing: "2 Pack", "(2-Pack)", "2PK", "Two-Pack", "Twin Pack", "Pack of 2",
 * "Bundle of 2", "Multipack". Its price is for all of them. "1 Pack", "Pack of 1", "battery pack" and "Backpack"
 * are single items. A bare "2 x" is left alone: titles use it for ports and resolutions ("2 x HDMI", "3840 x 2160").
 */
const MULTI_PACK = new RegExp(
  [
    // not "2.1 Pack" or "V2 Pack", and not the "2 Pack" inside "Gen 2 Pack of 1"
    String.raw`(?<![\w.])${COUNT}\)?[\s-]*(?:packs?|pk)\b(?!\s+of\s+(?:1|one)\b)`,
    String.raw`\b(?:twin|dual|double|triple)[\s-]+pack\b`,
    String.raw`\b(?:packs?|bundle|set|lot|case|box)\s+of\s+\(?${COUNT}\b(?!\.\d)`,
    String.raw`\bmulti[\s-]?packs?\b`,
  ].join('|'),
  'i'
);

export function isMultiPack(title: string): boolean {
  return MULTI_PACK.test(title);
}

/** One new unit: what every price on the site has to be, whatever the product and the store. */
export function isOneNewUnit(title: string): boolean {
  return !isMultiPack(title) && !isUsedTitle(title);
}

export function isExcludedTitle(title: string, kind?: Target['kind']): boolean {
  // for arms and stands "mount" and "bracket" are the product, so the word list is for screens only
  return !isOneNewUnit(title) || (kind !== 'accessory' && EXCLUDE.test(title));
}

export function normalizeModel(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Core of a model number without region/retail suffixes, e.g.
 * OLED65C5PUA → OLED65C5, QN65S90FAFXZA → QN65S90F, 65QM8K → 65QM8K.
 */
export function modelCore(model: string): string {
  const m = normalizeModel(model);
  const lg = /^(OLED\d{2}[A-Z]\d)/.exec(m);
  if (lg) return lg[1];
  const lgLed = /^(\d{2,3}(?:QNED|MRGB|NANO|UT|UA)\d{2}[A-Z])/.exec(m); // 75MRGB95BUA → 75MRGB95B
  if (lgLed) return lgLed[1];
  const samsung = /^((?:QN|UN)\d{2}[A-Z]{1,2}\d{2,3}[A-Z]?)/.exec(m);
  if (samsung) return samsung[1];
  const sony = /^(K\d{2}[A-Z]{1,2}\d{2,3}(?:M\d)?)/.exec(m); // keep M2: it marks the generation
  if (sony) return sony[1];
  return m;
}

function titleHasSize(title: string, size: number): boolean {
  return new RegExp(`\\b${size}(?:\\s*(?:"|”|''|in\\b|inch|-inch|\\s*class))`, 'i').test(title);
}

function titleHasFamily(title: string, family: string): boolean {
  const t = title.toUpperCase().replace(/\s+/g, ' ');
  const f = family.toUpperCase().trim();
  // family like "C5" must be a standalone token; multi-word families ("BRAVIA 8 II") as a phrase
  const escaped = f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  // "BRAVIA 8" must not match "BRAVIA 8 II" (a newer generation)
  const nextGen = /\bII$/.test(f) ? '' : '(?!\\s+(?:II|2)\\b)';
  return new RegExp(`(^|[^A-Z0-9])${escaped}${nextGen}([^A-Z0-9]|$)`).test(t);
}

/**
 * Best Buy lists Hisense TVs by series and year only: "Hisense - 55" Class U8 Series ... (2025)" for the
 * 55U8QG. The last two letters of a Hisense family are its generation, so U8QG is "U8", QD7QF is "QD7".
 */
export function seriesStem(brand: string, family: string): string | null {
  if (brand.toLowerCase() !== 'hisense') return null;
  return /^([A-Z]{1,2}\d)[A-Z]{2}$/.exec(family.toUpperCase().trim())?.[1] ?? null;
}

function titleHasSeriesAndYear(title: string, target: Target): boolean {
  const stem = seriesStem(target.brand, target.family);
  if (!stem || !target.year) return false;
  return (
    title.toLowerCase().includes(target.brand.toLowerCase()) &&
    new RegExp(`(^|[^A-Z0-9])${stem}\\s+Series\\b`, 'i').test(title) &&
    title.includes(`(${target.year})`)
  );
}

export type MatchStrength = 'model' | 'family' | null;

export function matchStrength(listing: Listing, target: Target): MatchStrength {
  if (isExcludedTitle(listing.title, target.kind)) return null;
  if (target.kind === 'accessory') {
    // brand plus model number; accessories have no screen size to cross-check
    const brandOk = listing.title.toLowerCase().includes(target.brand.toLowerCase());
    const model = normalizeModel(target.modelNumber);
    return brandOk && model.length >= 4 && normalizeModel(listing.title).includes(model) ? 'model' : null;
  }
  const core = target.modelNumber ? modelCore(target.modelNumber) : '';
  if (core.length >= 4 && normalizeModel(listing.title).includes(core)) return 'model';
  if (
    titleHasSize(listing.title, target.sizeInches) &&
    (titleHasFamily(listing.title, target.family) || titleHasSeriesAndYear(listing.title, target))
  ) {
    return 'family';
  }
  return null;
}

/**
 * Reject prices that are clearly a different product (an accessory, or a bigger size).
 * Without an MSRP, a screen still can't cost less than ~$3 per diagonal inch (a wall mount can).
 */
export function priceIsPlausible(priceCents: number | null, msrpCents: number | null, sizeInches = 0): boolean {
  if (priceCents == null) return false;
  // screens: no real TV or monitor sells under $50 or $3 an inch (that's a mount or a cover);
  // accessories (no size) can be $20, so only the list-price band guards them
  const floor = sizeInches > 0 ? Math.max(50_00, sizeInches * 3_00) : 5_00;
  if (priceCents < floor) return false;
  if (msrpCents == null) return true;
  return priceCents >= msrpCents * 0.2 && priceCents <= msrpCents * 1.6;
}

/**
 * Pick the listing that is our TV. Order of preference:
 * exact model match > family+size match, then first-party seller, then page order.
 */
export function pickListing(listings: Listing[], target: Target): Listing | null {
  const scored = listings
    .map((l, index) => ({ l, index, strength: matchStrength(l, target) }))
    .filter((x) => x.strength && priceIsPlausible(x.l.priceCents, target.msrpCents, target.sizeInches));
  if (scored.length === 0) return null;
  scored.sort(
    (a, b) =>
      (a.strength === 'model' ? 0 : 1) - (b.strength === 'model' ? 0 : 1) ||
      (a.l.firstParty ? 0 : 1) - (b.l.firstParty ? 0 : 1) ||
      a.index - b.index
  );
  return scored[0].l;
}

export function parseUsd(text: string | null | undefined): number | null {
  if (!text) return null;
  const m = /\$?\s*([0-9]{1,3}(?:,[0-9]{3})*|[0-9]+)(?:\.([0-9]{2}))?/.exec(text);
  if (!m) return null;
  const dollars = Number(m[1].replace(/,/g, ''));
  const cents = m[2] ? Number(m[2]) : 0;
  return dollars * 100 + cents;
}
