import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProsCons, ScoreBars } from '@/components/tv/PriceBits';
import { OffersPanel, PriceHistory } from '@/components/tv/OffersPanel';
import { SizeStrip } from '@/components/tv/SizeStrip';
import { copyFor, formatDistanceRange, type Lang } from '@/lib/i18n/copy';
import { hrefFor, tvModelPath, tvSizePath } from '@/lib/i18n/paths';
import { allListings, findListing, listingsForFamily } from '@/lib/catalog/data';
import { formatUsd } from '@/lib/pricing/stats';
import { idealDistanceRange } from '@/lib/calculators';
import { overallScore, USE_CASES } from '@/lib/reco/scoring';
import { prosAndCons } from '@/lib/reco/reasons';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd } from '@/lib/structured';
import { RememberSize } from '@/components/site/RememberSize';

export function ModelView({ lang, size, family }: { lang: Lang; size: number; family: string }) {
  const t = copyFor(lang);
  const l = findListing(size, family);
  if (!l) notFound();
  const f = l.family;
  const siblings = listingsForFamily(family);
  const range = idealDistanceRange(size);
  const { pros, cons } = prosAndCons(l.specs, l.scores, lang, 4);
  const yes = lang === 'zh' ? '支持' : 'Yes';
  const no = lang === 'zh' ? '不支持' : 'No';
  const unknown = t.model.unknown;
  const hdrFormats = [f.dolbyVision ? 'Dolby Vision' : null, f.hdr10Plus ? 'HDR10+' : null, 'HDR10', 'HLG'].filter(Boolean).join(', ');

  const specs: Array<[string, string]> = [
    [t.model.modelNumber, l.modelNumber ?? unknown],
    [t.model.panel, f.panel],
    [t.model.refresh, f.refreshHz ? `${f.refreshHz} Hz` : unknown],
    [t.model.hdmi, f.hdmi21 != null ? String(f.hdmi21) : unknown],
    [t.model.brightness, f.peakNits ? `${f.peakNits.toLocaleString()} nits` : unknown],
    ...(f.panel === 'Mini-LED' || f.panel === 'LED' ? [[t.model.zones, f.zones ? f.zones.toLocaleString() : unknown] as [string, string]] : []),
    [t.model.hdrFormats, hdrFormats],
    ['Dolby Vision', f.dolbyVision == null ? unknown : f.dolbyVision ? yes : no],
    [t.model.os, f.os ?? unknown],
    [t.model.year, String(f.year)],
    [t.model.msrp, l.msrpCents ? formatUsd(l.msrpCents) : unknown],
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${f.name} ${size}"`,
    brand: { '@type': 'Brand', name: f.brand },
    ...(l.modelNumber ? { mpn: l.modelNumber, model: l.modelNumber } : {}),
    ...(l.bestOffer
      ? {
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: 'USD',
            lowPrice: (Math.min(...l.offers.filter((o) => o.fresh && o.priceCents).map((o) => o.priceCents!)) / 100).toFixed(2),
            highPrice: (Math.max(...l.offers.filter((o) => o.fresh && o.priceCents).map((o) => o.priceCents!)) / 100).toFixed(2),
            offerCount: l.offers.filter((o) => o.fresh && o.priceCents).length,
          },
        }
      : {}),
  };

  return (
    <>
      <JsonLd
        data={[
          jsonLd,
          breadcrumbJsonLd([
            { name: t.nav.home, path: hrefFor(lang, '/') },
            { name: t.sizePage.crumb(size), path: tvSizePath(lang, size) },
            { name: `${f.name} ${size}"`, path: tvModelPath(lang, size, family) },
          ]),
        ]}
      />
      <RememberSize size={size} />
      <nav aria-label="Breadcrumb" className="pt-8 text-[15px] text-ink-3">
        <Link href={tvSizePath(lang, size)} className="hover:text-ink">
          <span aria-hidden="true">← </span>
          {t.sizePage.crumb(size)}
        </Link>
      </nav>

      <section className="mt-3 grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <h1 className="cond text-[44px] md:text-[64px] font-[820] leading-[0.98]">
            {f.name} <span className="num whitespace-nowrap">{size}&quot;</span>
          </h1>
          <p className="mt-3 text-[17px] text-ink-2">{t.model.fits(formatDistanceRange(range.min, range.max, lang))}</p>
          {l.image && (
            <figure className="mt-6 m-0">
              <img src={l.image.src} alt={`${f.name} ${size}"`} className="w-full max-w-[560px] h-auto object-contain" />
              <figcaption className="mt-1 text-[13px] text-ink-3">{lang === 'zh' ? `图片：${l.image.credit}` : `Image: ${l.image.credit}`}</figcaption>
            </figure>
          )}
          <div className="mt-6">
            <ProsCons t={t} pros={pros.map((r) => r.text)} cons={cons.map((r) => r.text)} />
          </div>
        </div>

        <aside className="lg:border-l lg:border-line lg:pl-8">
          <OffersPanel lang={lang} p={l} />
        </aside>
      </section>

      <PriceHistory lang={lang} p={l} />

      <section className="mt-16 grid gap-12 lg:grid-cols-2" aria-label={t.scores.title}>
        <div>
          <h2 className="cond text-[32px] font-[800] leading-none">{t.scores.title}</h2>
          <div className="mt-6">
            <ScoreBars t={t} scores={l.scores} />
          </div>
          <table className="mt-8 w-full text-[15px]">
            <tbody>
              {USE_CASES.map((u) => (
                <tr key={u} className="border-b border-line">
                  <th scope="row" className="py-2 text-left font-normal text-ink-2">{t.use[u]}</th>
                  <td className="py-2 text-right num font-semibold">{overallScore(l.scores, u).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-[14px] text-ink-3">{t.scores.method}</p>
        </div>
        <div>
          <h2 className="cond text-[32px] font-[800] leading-none">{t.model.specs}</h2>
          <dl className="mt-6 border-t border-line">
            {specs.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[minmax(8rem,12rem)_1fr] gap-4 py-2.5 border-b border-line text-[15px]">
                <dt className="text-ink-2">{k}</dt>
                <dd className="num">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {siblings.length > 1 && (
        <section className="mt-16" aria-labelledby="sizes-title">
          <h2 id="sizes-title" className="cond text-[28px] font-[800] leading-none">{t.model.sizes}</h2>
          <div className="mt-6">
            <SizeStrip
              sizes={siblings.map((s) => ({ size: s.sizeInches, count: 1 }))}
              current={size}
              hrefFor={(s) => tvModelPath(lang, s, family)}
              countLabel={(_n) => ''}
            />
          </div>
        </section>
      )}
    </>
  );
}

export function modelParams() {
  return allListings().map((l) => ({ size: String(l.sizeInches), family: l.familySlug }));
}
