/**
 * Pure assembly: catalog + offers + history → TVListing view models.
 * No file or network access here so it can be tested and reused client-side.
 */
import { subScores, type FamilySpecs, type SubScores } from '@/lib/reco/scoring';
import type { StandInfo } from '@/lib/reco/standFit';
import { priceFields, type PricedFields } from './offers';
import { skuSlug, type Catalog, type CatalogFamily, type HistoryFile, type OffersFile } from './types';

export { STALE_AFTER_MS, type OfferView } from './offers';

export interface TVListing extends PricedFields {
  slug: string; // lg-c5-65
  familySlug: string; // lg-c5
  modelNumber: string | null;
  sizeInches: number;
  family: Omit<CatalogFamily, 'skus' | 'sources'>;
  specs: FamilySpecs;
  scores: SubScores;
  widthIn: number | null;
  stand: StandInfo | null;
  standIncluded: boolean;
  image: { src: string; credit: string } | null;
}

export function familySpecs(f: CatalogFamily): FamilySpecs {
  return {
    panel_type: f.panel,
    rgb_backlight: f.backlight === 'rgb',
    tier: f.tier,
    native_refresh_hz: f.refreshHz,
    hdmi21_ports: f.hdmi21,
    peak_brightness_nits: f.peakNits,
    dimming_zones: f.zones,
    dolby_vision: f.dolbyVision,
    hdr10_plus: f.hdr10Plus,
  };
}

export function buildListings(
  catalog: Catalog,
  offersFile: OffersFile,
  history: HistoryFile,
  now = new Date()
): TVListing[] {
  const out: TVListing[] = [];
  for (const fam of catalog.families) {
    const { skus, sources: _sources, images, ...familyInfo } = fam;
    // the photo whose design matches this size, else the family-wide one
    const imageFor = (size: number) => {
      const img = images?.find((i) => i.sizes?.includes(size)) ?? images?.find((i) => !i.sizes || i.sizes.length === 0);
      return img ? { src: `/images/products/tv/${img.file}`, credit: img.credit } : null;
    };
    const specs = familySpecs(fam);
    const scores = subScores(specs);
    for (const sku of skus) {
      const slug = skuSlug(fam.slug, sku.size);
      out.push({
        slug,
        familySlug: fam.slug,
        modelNumber: sku.model,
        sizeInches: sku.size,
        family: familyInfo,
        specs,
        scores,
        image: imageFor(sku.size),
        widthIn: sku.widthIn ?? null,
        standIncluded: sku.standIncluded !== false,
        stand: sku.stand
          ? { type: sku.stand.type, spanIn: sku.stand.spanIn, altSpanIn: sku.stand.altSpanIn ?? null, depthIn: sku.stand.depthIn ?? null }
          : null,
        ...priceFields(slug, sku.msrp, offersFile, history, now, fam.brand),
      });
    }
  }
  return out;
}
