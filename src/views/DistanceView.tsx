import Link from 'next/link';
import { StepBar } from '@/components/flow/StepBar';
import { notFound } from 'next/navigation';
import { AdSlot } from '@/components/ads/AdSlot';
import { RoomScene } from '@/components/measure/RoomScene';
import { Faq } from '@/components/seo/Faq';
import { JsonLd } from '@/components/seo/JsonLd';
import { copyFor, formatDistance, type Lang } from '@/lib/i18n/copy';
import { hrefFor, tvSizePath } from '@/lib/i18n/paths';
import { availableSizes, listingsForSize } from '@/lib/catalog/data';
import { fovForDiagonal, sizeFit, tvSizeGuide } from '@/lib/calculators';
import { DISTANCE_FEET, distanceFaq, distanceSlug } from '@/lib/faq';
import { breadcrumbJsonLd, faqJsonLd } from '@/lib/structured';

const FT = 0.3048;
const TABLE_SIZES = [43, 50, 55, 65, 75, 85, 98, 115];

function nearest(size: number, sizes: number[]) {
  return sizes.length ? sizes.reduce((p, c) => (Math.abs(c - size) < Math.abs(p - size) ? c : p)) : size;
}

/** /tv-size — every distance in one table. */
export function DistanceHubView({ lang }: { lang: Lang }) {
  const t = copyFor(lang);
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.siteName, path: hrefFor(lang, '/') },
          { name: t.distance.crumb, path: hrefFor(lang, '/tv-size') },
        ])}
      />
      <StepBar lang={lang} step={1} />
      <section className="pt-8 md:pt-10">
        <h1 className="cond text-[44px] md:text-[72px] font-[820] leading-[0.98] max-w-[18ch]">{t.distance.hubTitle}</h1>
        <p className="mt-4 max-w-[60ch] text-[18px] text-ink-2">{t.distance.hubLede}</p>
      </section>
      <table className="mt-10 w-full max-w-[760px] text-left border-collapse">
        <thead>
          <tr className="border-b-2 border-ink text-[14px] text-ink-2">
            <th scope="col" className="py-2 pr-4 font-medium">{t.distance.colDistance}</th>
            <th scope="col" className="py-2 pr-4 font-medium">{t.distance.colRecommended}</th>
            <th scope="col" className="py-2 font-medium">{t.distance.colImmersive}</th>
          </tr>
        </thead>
        <tbody>
          {DISTANCE_FEET.map((ft) => {
            const g = tvSizeGuide(ft * FT);
            return (
              <tr key={ft} className="border-b border-line">
                <th scope="row" className="py-3 pr-4 font-normal">
                  <Link href={hrefFor(lang, `/tv-size/${distanceSlug(ft)}`)} className="font-semibold no-underline hover:underline underline-offset-4">
                    {formatDistance(ft * FT, 'imperial', lang)}
                  </Link>
                  <span className="ml-2 text-[14px] text-ink-3 num">{formatDistance(ft * FT, 'metric', lang)}</span>
                </th>
                <td className="py-3 pr-4 cond num text-[24px] font-[800]">{g.recommended}&quot;</td>
                <td className="py-3 cond num text-[24px] font-[800] text-ink-2">{g.immersive}&quot;</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <AdSlot lang={lang} placement="distance" className="mt-14 max-w-[760px]" />
    </>
  );
}

/** /tv-size/10-feet — answers "what size TV for 10 feet". */
export function DistanceView({ lang, ft }: { lang: Lang; ft: number }) {
  if (!(DISTANCE_FEET as readonly number[]).includes(ft)) notFound();
  const t = copyFor(lang);
  const m = ft * FT;
  const g = tvSizeGuide(m);
  const dist = formatDistance(m, lang === 'zh' ? 'metric' : 'imperial', lang);
  const faq = distanceFaq(ft, lang);
  const sizes = availableSizes().map((s) => s.size);
  const pickSize = nearest(g.recommended, sizes);
  const tvs = listingsForSize(pickSize);
  const path = `/tv-size/${distanceSlug(ft)}`;

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: t.siteName, path: hrefFor(lang, '/') },
            { name: t.distance.crumb, path: hrefFor(lang, '/tv-size') },
            { name: faq[0].q, path: hrefFor(lang, path) },
          ]),
          faqJsonLd(faq),
        ]}
      />
      <StepBar lang={lang} step={1} size={pickSize} distanceM={m} />
      <nav aria-label="Breadcrumb" className="pt-6 text-[15px] text-ink-3">
        <Link href={hrefFor(lang, '/tv-size')} className="hover:text-ink">{t.distance.crumb}</Link>
      </nav>

      <section className="mt-3 grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-start">
        <div>
          <h1 className="cond text-[40px] md:text-[56px] font-[820] leading-[1]">{faq[0].q}</h1>
          <p className="mt-6 text-[18px] text-ink-2">{t.home.answerPrefix}</p>
          <p className="cond num text-[76px] md:text-[96px] font-[840] leading-[0.92]">{t.home.answerInch(g.recommended)}</p>
          <p className="mt-4 text-[17px] max-w-[42ch]">
            {t.home.why(dist, Math.round(fovForDiagonal(m, g.recommended)))} {t.home.goBigger(g.immersive)}
          </p>
          <p className="mt-6">
            <Link href={`${hrefFor(lang, '/')}?d=${m.toFixed(2)}`} className="btn">
              {t.distance.useCalculator}
            </Link>
          </p>
        </div>
        <RoomScene
          distanceM={m}
          size={g.recommended}
          tapedSize={g.immersive}
          sizeLabel={`${g.recommended}"`}
          tapedLabel={t.scene.taped(g.immersive)}
          compareLabel={t.scene.compare(g.immersive)}
          caption={t.scene.caption(dist)}
        />
      </section>

      <section className="mt-16" aria-labelledby="sizes-title">
        <h2 id="sizes-title" className="cond text-[32px] md:text-[40px] font-[800] leading-none">{t.distance.everySize(dist)}</h2>
        <table className="mt-6 w-full max-w-[760px] text-left border-collapse">
          <thead>
            <tr className="border-b-2 border-ink text-[14px] text-ink-2">
              <th scope="col" className="py-2 pr-4 font-medium">{t.distance.colSize}</th>
              <th scope="col" className="py-2 pr-4 font-medium">{t.distance.colLooks}</th>
              <th scope="col" className="py-2 font-medium text-right">{t.distance.colAngle}</th>
            </tr>
          </thead>
          <tbody>
            {TABLE_SIZES.map((s) => {
              const fit = sizeFit(s, m);
              const good = fit === 'ideal' || fit === 'immersive';
              return (
                <tr key={s} className="border-b border-line">
                  <th scope="row" className="py-3 pr-4 font-normal">
                    {sizes.includes(s) ? (
                      <Link href={tvSizePath(lang, s)} className="cond num text-[24px] font-[800] no-underline hover:underline">
                        {s}&quot;
                      </Link>
                    ) : (
                      <span className="cond num text-[24px] font-[800]">{s}&quot;</span>
                    )}
                  </th>
                  <td className="py-3 pr-4">
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-[2px] ${good ? 'bg-tape' : 'bg-line-strong'}`} />
                      {t.fit[fit]}
                    </span>
                  </td>
                  <td className="py-3 text-right num text-ink-2">{Math.round(fovForDiagonal(m, s))}°</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {tvs.length > 0 && (
        <p className="mt-12">
          <Link href={`${hrefFor(lang, `/tv/${pickSize}`)}?d=${m.toFixed(2)}`} className="btn !min-h-[52px] !px-6 !text-[17px]">
            {t.flow.next(pickSize)}
          </Link>
        </p>
      )}

      <Faq title={t.faqTitle} items={faq.slice(1)} />

      <AdSlot lang={lang} placement="distance" className="mt-14 max-w-[760px]" />

      <nav aria-labelledby="others-title" className="mt-16">
        <h2 id="others-title" className="text-[17px] font-semibold">{t.distance.others}</h2>
        <ul className="mt-3 seg">
          {DISTANCE_FEET.map((d) => (
            <li key={d}>
              <Link href={hrefFor(lang, `/tv-size/${distanceSlug(d)}`)} aria-current={d === ft ? 'page' : undefined}>
                {formatDistance(d * FT, 'imperial', lang)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

export function distanceParams() {
  return DISTANCE_FEET.map((ft) => ({ distance: distanceSlug(ft) }));
}
