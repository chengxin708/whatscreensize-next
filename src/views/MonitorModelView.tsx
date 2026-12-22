import { ScreenFit } from '@/components/ScreenFit';
import { notFound } from 'next/navigation';
import { MonitorBuyNotes } from '@/components/monitor/MonitorBuyNotes';
import { MonitorStepBar } from '@/components/flow/MonitorStepBar';
import { MonitorBar } from '@/components/phone/FlowBars';
import { Fold } from '@/components/phone/Fold';
import { BuyBar } from '@/components/phone/BuyBar';
import { OffersPanel, PriceHistory } from '@/components/tv/OffersPanel';
import { JsonLd } from '@/components/seo/JsonLd';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { allAccessories, allMonitors, findMonitor } from '@/lib/catalog/data';
import { armFit, toCompactAccessory, type ArmTier } from '@/lib/catalog/accessories';
import { toCompactMonitor } from '@/lib/catalog/monitors';
import { formatUsd } from '@/lib/pricing/stats';
import { breadcrumbJsonLd, specProps } from '@/lib/structured';
import { absolute } from '@/lib/seo';
import { colorKnown, MONITOR_USES, monitorOverall, monitorScores, sharpFromCm, type MonitorScoreKey } from '@/lib/reco/monitorScoring';

const TYPICAL_CM = 70;

export function MonitorModelView({ lang, slug }: { lang: Lang; slug: string }) {
  const t = copyFor(lang);
  const l = findMonitor(slug);
  if (!l) notFound();
  const m = l.m;
  const compact = toCompactMonitor(l);
  const scores = monitorScores(l.base, l.ppi, TYPICAL_CM);
  const sharpCm = sharpFromCm(l.ppi);
  const pct = l.stats ? Math.round(Math.abs(l.stats.vsAvg90) * 100) : 0;
  const verdict =
    l.priceIsMsrp || !l.stats
      ? t.notes.verdictMsrp
      : l.stats.verdict === 'lowest'
        ? t.notes.verdictLowest
        : l.stats.verdict === 'good'
          ? t.notes.verdictGood(pct)
          : l.stats.verdict === 'high'
            ? t.notes.verdictHigh(pct)
            : l.stats.verdict === 'new'
              ? t.notes.verdictNew
              : t.notes.verdictNormal;
  const yesNo = (v: boolean | null) => (v == null ? t.model.unknown : v ? t.mon.yes : t.mon.no);
  const u = t.model.unknown;

  const specs: Array<[string, string]> = [
    [t.model.modelNumber, m.model],
    [t.mon.specs.size, `${m.size}"${m.aspect ? ` (${m.aspect})` : ''}`],
    [t.mon.specs.resolution, m.resolution.replace('x', ' × ')],
    [t.mon.specs.ppi, `${l.ppi} PPI`],
    [t.mon.specs.panel, m.panel],
    [t.mon.specs.refresh, m.refreshHz ? `${m.refreshHz} Hz` : u],
    [t.mon.specs.brightness, m.peakNits ? `${m.peakNits.toLocaleString()} nits` : u],
    [t.mon.specs.hdr, m.hdrCert ?? t.mon.none],
    [t.mon.specs.color, m.p3 != null ? `${m.p3}%` : m.p3Claimed ? t.mon.p3Claimed : u],
    [
      t.mon.specs.usbc,
      m.usbcW == null ? t.mon.none : m.usbcW === 0 ? (lang === 'zh' ? '有接口，不供电' : 'Yes, no charging') : `${m.usbcW} W`,
    ],
    [t.mon.specs.dp, m.dp ?? u],
    [t.mon.specs.hdmi21, yesNo(m.hdmi21)],
    [t.mon.specs.kvm, yesNo(m.kvm)],
    [t.mon.specs.curved, yesNo(m.curved)],
    [t.model.year, String(m.year)],
    [t.model.msrp, l.msrpCents ? formatUsd(l.msrpCents) : u],
  ];
  const scoreRows: Array<[MonitorScoreKey, string]> = [
    ['sharpness', t.mon.scores.sharpness],
    ['motion', t.mon.scores.motion],
    ['contrast', t.mon.scores.contrast],
    ['hdr', t.mon.scores.hdr],
    ['color', t.mon.scores.color],
    ['connectivity', t.mon.scores.connectivity],
    ['workspace', t.mon.scores.workspace],
  ];

  const mount = { size: m.size, weightLb: m.weightLb ?? null, vesa: m.vesa ?? null };
  const arms = allAccessories()
    .map(toCompactAccessory)
    .filter((a) => a.kind === 'arm')
    .map((a) => ({ a, fit: armFit(a, mount) }));
  const holding = arms.filter((x) => x.fit === 'fits' || x.fit === 'adapter');
  const tierOrder: ArmTier[] = ['good', 'premium', 'ultimate'];

  const fresh = l.offers.filter((o) => o.fresh && o.priceCents);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: m.name,
    description: `${m.brand} ${m.model}: ${m.size}-inch ${m.aspect} ${m.panel} monitor, ${m.resolution.replace('x', ' × ')}${m.refreshHz ? `, ${m.refreshHz} Hz` : ''}.`,
    url: absolute(hrefFor(lang, `/monitor/${m.slug}`)),
    category: 'Computer monitors',
    brand: { '@type': 'Brand', name: m.brand },
    mpn: m.model,
    model: m.model,
    additionalProperty: specProps([
      ['Screen size (inches)', m.size],
      ['Aspect ratio', m.aspect],
      ['Resolution', m.resolution.replace('x', ' × ')],
      ['Pixel density (PPI)', l.ppi],
      ['Panel type', m.panel],
      ['Refresh rate (Hz)', m.refreshHz],
      ['Peak brightness (nits)', m.peakNits],
      ['HDR certification', m.hdrCert],
      ['DCI-P3 coverage (%)', m.p3],
      ['USB-C power delivery (W)', m.usbcW],
      ['Curved', m.curved == null ? null : m.curved ? 'Yes' : 'No'],
      ['VESA mount', m.vesa && m.vesa !== 'none' && m.vesa !== 'adapter' ? m.vesa : null],
      ['Model year', m.year],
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
            { name: t.mon.crumb, path: hrefFor(lang, '/monitor') },
            { name: m.name, path: hrefFor(lang, `/monitor/${m.slug}`) },
          ]),
        ]}
      />
      {/* phones, screen three: the flow's top bar, the verdicts, then the details folded, and a pinned buy bar */}
      <div className="app-mode bleed sticky top-0 z-20 border-b border-line lg:hidden">
        <MonitorBar lang={lang} step={3} slug={m.slug} modelName={m.name} />
      </div>
      <div className="max-lg:hidden">
        <MonitorStepBar lang={lang} step={3} modelName={m.name} />
      </div>

      <section className="mt-4 grid gap-4 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-10">
        <div className="min-w-0">
          <h1 className="cond text-[28px] font-[820] leading-[1.05] lg:text-[56px] lg:leading-[1]">{m.name}</h1>
          <p className="mt-1 text-[14px] text-ink-2 num lg:mt-3 lg:text-[17px]">
            {t.mon.meta(m.size, m.resolution.replace('x', '×'), m.panel, m.refreshHz)}
          </p>
          <p className="mt-2 text-[16px] text-ink-2 max-lg:hidden">{t.mon.sharpFrom(sharpCm, Math.round(sharpCm / 2.54))}</p>
          <MonitorBuyNotes lang={lang} m={compact} arms={arms.map((x) => x.a)} />
          <ScreenFit lang={lang} diagonal={m.size} resolution={m.resolution} />
        </div>
        <Fold
          id="prices"
          as="aside"
          title={t.price.allRetailers}
          className="scroll-mt-16 lg:sticky lg:top-6 lg:border-l lg:border-line lg:pl-8"
        >
          <h2 className="text-[19px] font-semibold max-lg:hidden">{t.notes.priceTitle}</h2>
          <p className="mb-4 text-[15px] text-ink-2 lg:mt-1">{verdict}</p>
          <OffersPanel
            lang={lang}
            p={l}
            search={/[/ ]/.test(m.model) ? m.name : `${m.brand} ${m.model}`}
            official={m.officialUrl ? { brand: m.brand, url: m.officialUrl } : null}
          />
        </Fold>
      </section>

      <Fold title={t.price.history} className="max-lg:mt-2">
        <PriceHistory lang={lang} p={l} />
      </Fold>

      <Fold as="section" title={t.notes.detailsTitle} className="max-lg:mt-2 lg:mt-16">
        <div className="grid gap-8 lg:gap-12 lg:grid-cols-2" role="group" aria-label={t.scores.title}>
          <div>
            <h2 className="cond text-[32px] font-[800] leading-none max-lg:hidden">{t.notes.detailsTitle}</h2>
            <dl className="grid gap-2.5 lg:mt-6">
              {scoreRows.map(([k, label]) => (
                <div key={k} className="grid grid-cols-[minmax(7.5rem,10rem)_1fr_2.5rem] items-center gap-3">
                  <dt className="text-[15px] text-ink-2">{label}</dt>
                  <dd className="h-2 rounded-full bg-[#eef0f2] overflow-hidden" aria-hidden="true">
                    <div className="h-full rounded-full bg-ink" style={{ width: `${scores[k] * 10}%` }} />
                  </dd>
                  <dd className="num text-[15px] font-semibold text-right">
                    {k === 'color' && !colorKnown(l.specs) && <span className="mr-0.5 font-normal text-ink-3">≈</span>}
                    {scores[k].toFixed(1)}
                  </dd>
                </div>
              ))}
            </dl>
            <table className="mt-8 w-full text-[15px]">
              <tbody>
                {MONITOR_USES.map((use) => (
                  <tr key={use} className="border-b border-line">
                    <th scope="row" className="py-2 text-left font-normal text-ink-2">
                      {t.mon.use[use]}
                    </th>
                    <td className="py-2 text-right num font-semibold">
                      {use === 'creative' && !colorKnown(l.specs) && <span className="mr-0.5 font-normal text-ink-3">≈</span>}
                      {monitorOverall(scores, use, m.panel).toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-[14px] text-ink-3">
              {t.mon.scoresNote}
              {!colorKnown(l.specs) && ` ${t.mon.colorEst}`}
            </p>
          </div>
          <div>
            <h2 className="cond text-[24px] font-[800] leading-none lg:text-[32px]">{t.model.specs}</h2>
            <dl className="mt-4 border-t border-line lg:mt-6">
              {specs.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[minmax(8rem,12rem)_1fr] gap-4 py-2.5 border-b border-line text-[15px]">
                  <dt className="text-ink-2">{k}</dt>
                  <dd className="num">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Fold>
      {arms.length > 0 && mount.weightLb != null && (
        <section id="arms" className="mt-10 scroll-mt-16 lg:mt-16" aria-labelledby="arms-title">
          <h2 id="arms-title" className="cond text-[32px] font-[800] leading-none">
            {t.acc.armsForThis}
          </h2>
          <p className="mt-2 text-[15px] text-ink-2">
            {m.vesa === 'none'
              ? t.acc.noVesaNote(m.name)
              : m.vesa === 'adapter'
                ? t.acc.adapterNote(m.name)
                : t.acc.weightNote(m.name, lang === 'zh' ? `${mount.weightLb} 磅` : `${mount.weightLb} lb`, m.vesa ?? '100x100')}
          </p>
          {holding.length === 0 ? (
            <p className="mt-4 text-[17px]">{t.acc.armsNone}</p>
          ) : (
            <ul className="mt-4 border-t border-line">
              {tierOrder.flatMap((tier) =>
                holding
                  .filter((x) => x.a.tier === tier)
                  .map(({ a }) => (
                    <li key={a.slug} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 border-b border-line">
                      <span>
                        <span className="text-[13px] font-semibold text-ink-3 mr-2">{t.acc.tiers[tier]}</span>
                        <span className="font-semibold">{a.name}</span>
                        {a.maxWeightLb != null && (
                          <span className="ml-2 text-[14px] text-ink-2">{t.acc.holds(a.minWeightLb, a.maxWeightLb)}</span>
                        )}
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="cond num text-[22px] font-[800]">{formatUsd(a.priceCents)}</span>
                        {a.url && a.retailer && (
                          <a href={a.url} target="_blank" rel="sponsored nofollow noopener" data-store={a.retailer} data-item={a.slug} data-kind="accessory" className="link text-[14px]">
                            {t.price.viewAt(a.retailer)}
                          </a>
                        )}
                      </span>
                    </li>
                  )),
              )}
            </ul>
          )}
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

export function monitorParams() {
  const list = allMonitors().map((l) => ({ slug: l.m.slug }));
  // static export needs at least one path; with an empty catalog this renders the 404 page
  return list.length ? list : [{ slug: 'none' }];
}
