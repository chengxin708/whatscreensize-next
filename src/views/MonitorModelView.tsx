import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MonitorBuyNotes } from '@/components/monitor/MonitorBuyNotes';
import { MonitorStepBar } from '@/components/flow/MonitorStepBar';
import { AppBar } from '@/components/app/AppBar';
import { BuyBar } from '@/components/app/Picks';
import { OffersPanel, PriceHistory } from '@/components/tv/OffersPanel';
import { JsonLd } from '@/components/seo/JsonLd';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { allAccessories, allMonitors, findMonitor } from '@/lib/catalog/data';
import { armFit, toCompactAccessory, type ArmTier } from '@/lib/catalog/accessories';
import { toCompactMonitor } from '@/lib/catalog/monitors';
import { formatUsd } from '@/lib/pricing/stats';
import { breadcrumbJsonLd } from '@/lib/structured';
import { MONITOR_USES, monitorOverall, monitorScores, sharpFromCm, type MonitorScoreKey } from '@/lib/reco/monitorScoring';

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
    [t.mon.specs.color, m.p3 != null ? `${m.p3}%` : u],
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
    brand: { '@type': 'Brand', name: m.brand },
    mpn: m.model,
    model: m.model,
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
          jsonLd,
          breadcrumbJsonLd([
            { name: t.nav.home, path: hrefFor(lang, '/') },
            { name: t.mon.crumb, path: hrefFor(lang, '/monitor') },
            { name: m.name, path: hrefFor(lang, `/monitor/${m.slug}`) },
          ]),
        ]}
      />
      {/* phones: the flow's top bar (back to the picks) and a pinned buy bar */}
      <AppBar
        lang={lang}
        title={m.name}
        back={{ label: t.wiz.back, href: hrefFor(lang, '/monitor/best') }}
        className="app-mode md:hidden"
      />
      <div className="max-md:hidden">
        <MonitorStepBar lang={lang} step={3} modelName={m.name} />
      </div>

      <section className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="min-w-0">
          <h1 className="cond text-[40px] md:text-[56px] font-[820] leading-[1]">{m.name}</h1>
          <p className="mt-3 text-[17px] text-ink-2 num">{t.mon.meta(m.size, m.resolution.replace('x', '×'), m.panel, m.refreshHz)}</p>
          <p className="mt-2 text-[16px] text-ink-2">{t.mon.sharpFrom(sharpCm, Math.round(sharpCm / 2.54))}</p>
          <MonitorBuyNotes lang={lang} m={compact} arms={arms.map((x) => x.a)} />
        </div>
        <aside id="prices" className="scroll-mt-20 lg:sticky lg:top-6 lg:border-l lg:border-line lg:pl-8">
          <h2 className="text-[19px] font-semibold">{t.notes.priceTitle}</h2>
          <p className="mt-1 mb-4 text-[15px] text-ink-2">{verdict}</p>
          <OffersPanel lang={lang} p={l} />
        </aside>
      </section>

      <PriceHistory lang={lang} p={l} />

      <section className="mt-16 grid gap-12 lg:grid-cols-2" aria-label={t.scores.title}>
        <div>
          <h2 className="cond text-[32px] font-[800] leading-none">{t.notes.detailsTitle}</h2>
          <dl className="mt-6 grid gap-2.5">
            {scoreRows.map(([k, label]) => (
              <div key={k} className="grid grid-cols-[minmax(7.5rem,10rem)_1fr_2.5rem] items-center gap-3">
                <dt className="text-[15px] text-ink-2">{label}</dt>
                <dd className="h-2 rounded-full bg-[#eef0f2] overflow-hidden" aria-hidden="true">
                  <div className="h-full rounded-full bg-ink" style={{ width: `${scores[k] * 10}%` }} />
                </dd>
                <dd className="num text-[15px] font-semibold text-right">{scores[k].toFixed(1)}</dd>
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
                  <td className="py-2 text-right num font-semibold">{monitorOverall(scores, use, m.panel).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-[14px] text-ink-3">{t.mon.scoresNote}</p>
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
      {arms.length > 0 && mount.weightLb != null && (
        <section className="mt-16" aria-labelledby="arms-title">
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
                          <a href={a.url} target="_blank" rel="sponsored nofollow noopener" className="link text-[14px]">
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
        sub={l.bestOffer ? `${t.app.lowest} · ${l.bestOffer.retailerName}` : t.app.listPrice}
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
