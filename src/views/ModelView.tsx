import { ScreenFit } from '@/components/ScreenFit';
import { notFound } from 'next/navigation';
import { ScoreBars } from '@/components/tv/PriceBits';
import { OffersPanel, PriceHistory } from '@/components/tv/OffersPanel';
import { BuyNotes } from '@/components/tv/BuyNotes';
import { SizeStrip } from '@/components/tv/SizeStrip';
import { StepBar } from '@/components/flow/StepBar';
import { TvBar } from '@/components/phone/FlowBars';
import { Fold } from '@/components/phone/Fold';
import { BuyBar } from '@/components/phone/BuyBar';
import { RememberSize } from '@/components/site/RememberSize';
import { JsonLd } from '@/components/seo/JsonLd';
import { copyFor, type Copy, type Lang } from '@/lib/i18n/copy';
import { hrefFor, tvModelPath, tvSizePath } from '@/lib/i18n/paths';
import { allListings, findListing, listingsForFamily } from '@/lib/catalog/data';
import type { TVListing } from '@/lib/catalog/listings';
import { formatUsd } from '@/lib/pricing/stats';
import { brightnessMeasured, overallScore, USE_CASES } from '@/lib/reco/scoring';
import { toCompact } from '@/lib/reco/recommend';
import { breadcrumbJsonLd, specProps } from '@/lib/structured';
import { absolute } from '@/lib/seo';

/** One sentence answering "is now a good time to buy?" */
function verdictSentence(t: Copy, l: TVListing): string {
  if (l.priceIsMsrp || !l.stats) return t.notes.verdictMsrp;
  const pct = Math.round(Math.abs(l.stats.vsAvg90) * 100);
  switch (l.stats.verdict) {
    case 'lowest':
      return t.notes.verdictLowest;
    case 'good':
      return t.notes.verdictGood(pct);
    case 'high':
      return t.notes.verdictHigh(pct);
    case 'new':
      return t.notes.verdictNew;
    default:
      return t.notes.verdictNormal;
  }
}

/** Step ③: things to know before buying this TV, and where it costs least today. */
export function ModelView({ lang, size, family }: { lang: Lang; size: number; family: string }) {
  const t = copyFor(lang);
  const l = findListing(size, family);
  if (!l) notFound();
  const f = l.family;
  const siblings = listingsForFamily(family);
  const unknown = t.model.unknown;
  const yes = lang === 'zh' ? '支持' : 'Yes';
  const no = lang === 'zh' ? '不支持' : 'No';
  const hdrFormats = [f.dolbyVision ? 'Dolby Vision' : null, f.hdr10Plus ? 'HDR10+' : null, 'HDR10', 'HLG'].filter(Boolean).join(', ');

  const specs: Array<[string, string]> = [
    [t.model.modelNumber, l.modelNumber ?? unknown],
    [t.model.panel, f.panel],
    [t.model.refresh, f.refreshHz ? `${f.refreshHz} Hz` : unknown],
    [t.model.hdmi, f.hdmi21 != null ? String(f.hdmi21) : unknown],
    [t.model.brightness, f.peakNits ? `${f.peakNits.toLocaleString()} nits` : unknown],
    ...(f.panel === 'Mini-LED' || f.panel === 'LED'
      ? [[t.model.zones, f.zones ? f.zones.toLocaleString() : unknown] as [string, string]]
      : []),
    [t.model.hdrFormats, hdrFormats],
    ['Dolby Vision', f.dolbyVision == null ? unknown : f.dolbyVision ? yes : no],
    [t.model.os, f.os ?? unknown],
    [t.model.year, String(f.year)],
    [t.model.msrp, l.msrpCents ? formatUsd(l.msrpCents) : unknown],
  ];

  const fresh = l.offers.filter((o) => o.fresh && o.priceCents);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${f.name} ${size}"`,
    description: `${f.brand} ${f.family}: ${size}-inch ${f.panel === 'Mini-LED' && f.backlight === 'rgb' ? 'RGB Mini-LED' : f.panel} TV, ${f.year} model.`,
    url: absolute(tvModelPath(lang, size, family)),
    category: 'Televisions',
    brand: { '@type': 'Brand', name: f.brand },
    ...(l.image ? { image: absolute(l.image.src) } : {}),
    ...(l.modelNumber ? { mpn: l.modelNumber, model: l.modelNumber } : {}),
    additionalProperty: specProps([
      ['Screen size (inches)', size],
      ['Panel type', f.panel === 'Mini-LED' && f.backlight === 'rgb' ? 'RGB Mini-LED' : f.panel],
      ['Refresh rate (Hz)', f.refreshHz],
      ['HDMI 2.1 ports', f.hdmi21],
      ['Peak brightness (nits)', f.peakNits],
      ['Local dimming zones', f.panel === 'Mini-LED' || f.panel === 'LED' ? f.zones : null],
      ['Dolby Vision', f.dolbyVision == null ? null : f.dolbyVision ? 'Yes' : 'No'],
      ['HDR10+', f.hdr10Plus == null ? null : f.hdr10Plus ? 'Yes' : 'No'],
      ['Smart TV platform', f.os],
      ['Model year', f.year],
    ]),
    ...(fresh.length
      ? {
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: 'USD',
            lowPrice: (Math.min(...fresh.map((o) => o.priceCents!)) / 100).toFixed(2),
            highPrice: (Math.max(...fresh.map((o) => o.priceCents!)) / 100).toFixed(2),
            offerCount: fresh.length,
          },
        }
      : {}),
  };

  return (
    <>
      <JsonLd
        data={[
          ...(jsonLd.offers ? [jsonLd] : []),
          breadcrumbJsonLd([
            { name: t.nav.home, path: hrefFor(lang, '/') },
            { name: t.sizePage.crumb(size), path: tvSizePath(lang, size) },
            { name: `${f.name} ${size}"`, path: tvModelPath(lang, size, family) },
          ]),
        ]}
      />
      <RememberSize size={size} />
      {/* phones, screen three: the flow's top bar, the verdicts, then the details folded, and a pinned buy bar */}
      <div className="app-mode bleed sticky top-0 z-20 border-b border-line lg:hidden">
        <TvBar lang={lang} step={3} size={size} family={family} modelName={`${f.brand} ${f.family}`} />
      </div>
      <div className="max-lg:hidden">
        <StepBar lang={lang} step={3} size={size} modelName={`${f.brand} ${f.family}`} />
      </div>

      <section className="mt-4 grid gap-4 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-10">
        <div className="min-w-0">
          {/* phones: name and a small photo side by side, so the three verdicts start high on the screen */}
          <header className="max-lg:grid max-lg:grid-cols-[minmax(0,1fr)_auto] max-lg:items-start max-lg:gap-x-3">
            <div className="min-w-0">
              <h1 className="cond text-[28px] font-[820] leading-[1.05] lg:text-[60px] lg:leading-[0.98]">
                {f.name} <span className="num whitespace-nowrap">{size}&quot;</span>
              </h1>
              <p className="mt-1 text-[14px] text-ink-2 lg:mt-2 lg:text-[16px]">{t.pick.meta(f.panel, f.year)}</p>
            </div>
            {l.image && (
              <figure className="m-0 max-lg:w-[104px] lg:mt-6">
                <img
                  src={l.image.src}
                  alt={`${f.name} ${size}"`}
                  className="h-auto w-full object-contain max-lg:max-h-[64px] lg:max-w-[460px]"
                />
                <figcaption className="mt-1 text-[13px] text-ink-3 max-lg:truncate max-lg:text-center max-lg:text-[11px]">
                  {lang === 'zh' ? `图片：${l.image.credit}` : `Image: ${l.image.credit}`}
                </figcaption>
              </figure>
            )}
          </header>
          <BuyNotes lang={lang} tv={toCompact(l)} />
          <ScreenFit lang={lang} diagonal={size} />
        </div>

        <Fold
          id="prices"
          as="aside"
          title={t.price.allRetailers}
          className="scroll-mt-16 lg:sticky lg:top-6 lg:border-l lg:border-line lg:pl-8"
        >
          <h2 className="text-[19px] font-semibold max-lg:hidden">{t.notes.priceTitle}</h2>
          <p className="mb-4 text-[15px] text-ink-2 lg:mt-1">{verdictSentence(t, l)}</p>
          <OffersPanel
            lang={lang}
            p={l}
            search={l.modelNumber ?? `${f.brand} ${f.family} ${size} inch TV`}
            official={f.officialUrl ? { brand: f.brand, url: f.officialUrl } : null}
          />
        </Fold>
      </section>

      <Fold title={t.price.history} className="max-lg:mt-2">
        <PriceHistory lang={lang} p={l} />
      </Fold>

      <Fold as="section" title={t.notes.detailsTitle} className="max-lg:mt-2 lg:mt-16">
        <h2 id="details-title" className="cond text-[32px] font-[800] leading-none max-lg:hidden">
          {t.notes.detailsTitle}
        </h2>
        <div className="grid gap-8 lg:mt-6 lg:gap-12 lg:grid-cols-2">
          <div>
            <ScoreBars t={t} scores={l.scores} brightnessEstimated={!brightnessMeasured(l.specs)} />
            <table className="mt-8 w-full text-[15px]">
              <tbody>
                {USE_CASES.map((u) => (
                  <tr key={u} className="border-b border-line">
                    <th scope="row" className="py-2 text-left font-normal text-ink-2">
                      {t.use[u]}
                    </th>
                    <td className="py-2 text-right num font-semibold">
                      {!brightnessMeasured(l.specs) && <span className="mr-0.5 font-normal text-ink-3">≈</span>}
                      {overallScore(l.scores, u).toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-[14px] text-ink-3">{t.scores.method}</p>
          </div>
          <dl className="border-t border-line">
            {specs.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[minmax(8rem,12rem)_1fr] gap-4 py-2.5 border-b border-line text-[15px]">
                <dt className="text-ink-2">{k}</dt>
                <dd className="num">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Fold>

      {siblings.length > 1 && (
        <section className="mt-16" aria-labelledby="sizes-title">
          <h2 id="sizes-title" className="cond text-[28px] font-[800] leading-none">
            {t.model.sizes}
          </h2>
          <div className="mt-6">
            <SizeStrip
              sizes={siblings.map((s) => ({ size: s.sizeInches, count: 1 }))}
              current={size}
              hrefFor={(s) => tvModelPath(lang, s, family)}
              countLabel={() => ''}
            />
          </div>
        </section>
      )}
      <BuyBar
        priceCents={l.priceCents}
        sub={l.bestOffer ? t.cam.lowestAt(l.bestOffer.retailerName) : t.app.listPrice}
        action={
          l.bestOffer?.url
            ? { label: t.app.buyAt(l.bestOffer.retailerName), href: l.bestOffer.url, external: true }
            : { label: t.app.seeStores, href: '#prices', external: false }
        }
      />
    </>
  );
}

export function modelParams() {
  return allListings().map((l) => ({ size: String(l.sizeInches), family: l.familySlug }));
}
