import { PriceBlock, VerdictTag } from './PriceBits';
import { PriceChart } from './PriceChart';
import { copyFor, formatCheckedAt, type Lang } from '@/lib/i18n/copy';
import { formatUsd } from '@/lib/pricing/stats';
import type { PricedFields } from '@/lib/catalog/offers';

/** Where to look when we have no listing of our own to link to. */
const SEARCH: Array<[string, (q: string) => string]> = [
  ['Amazon', (q) => `https://www.amazon.com/s?k=${q}`],
  ['Best Buy', (q) => `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`],
];

/** Today's best price plus every store we check. Shared by TV and monitor pages. */
export function OffersPanel({
  lang,
  p,
  search,
  official,
}: {
  lang: Lang;
  p: PricedFields;
  /** model number or name to search stores for */
  search?: string;
  /** the maker's own page for this model */
  official?: { brand: string; url: string } | null;
}) {
  const t = copyFor(lang);
  // nothing to click through to: no store has a current price with a link
  const noLink = !p.offers.some((o) => o.url && o.priceCents != null && o.fresh);
  return (
    <>
      <PriceBlock
        big
        t={t}
        p={{
          priceCents: p.priceCents,
          priceIsMsrp: p.priceIsMsrp,
          listPriceCents: p.bestOffer?.listPriceCents ?? null,
          retailer: p.bestOffer?.retailerName ?? null,
          verdict: p.stats?.verdict ?? null,
          vsAvg90: p.stats?.vsAvg90 ?? null,
          spark: [],
        }}
      />
      {p.offers.some((o) => o.priceCents != null) && (
        <>
          <h2 className="mt-6 text-[15px] font-semibold">{t.price.allRetailers}</h2>
          <ul className="mt-2 border-t border-line">
            {p.offers.filter((o) => o.priceCents != null).map((o) => (
              <li key={o.retailer} className="flex items-center justify-between gap-3 py-3 border-b border-line">
                <span>
                  <span className="block font-medium">{o.retailer === 'official' ? t.price.officialSite(o.retailerName) : o.retailerName}</span>
                  <span className="block text-[13px] text-ink-3">
                    {o.inStock === false
                      ? t.price.outOfStock
                      : o.lastSuccessAt
                        ? t.price.checked(formatCheckedAt(new Date(o.lastSuccessAt), lang) ?? '')
                        : ''}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className={`cond num text-[24px] font-[800] ${o.fresh ? '' : 'text-ink-3'}`}>{formatUsd(o.priceCents)}</span>
                  {o.url && (
                    <a href={o.url} target="_blank" rel="sponsored nofollow noopener" data-store={o.retailer} data-kind="buy" className="btn !min-h-[38px] !px-3.5 !text-[14px]">
                      {lang === 'zh' ? '去看看' : 'View'}
                      <span className="sr-only"> {o.retailerName}</span>
                    </a>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {official && !p.offers.some((o) => o.retailer === 'official' && o.priceCents != null) && (
        <p className="mt-4 flex items-center justify-between gap-3 border-b border-line pb-3">
          <span>
            <span className="block font-medium">{t.price.officialSite(official.brand)}</span>
            <span className="block text-[13px] text-ink-3">{t.price.officialNote}</span>
          </span>
          <a href={official.url} target="_blank" rel="nofollow noopener" data-store="official" data-kind="official" className="btn btn-quiet !min-h-[38px] !px-3.5 !text-[14px]">
            {lang === 'zh' ? '去官网' : 'Visit'}
            <span className="sr-only"> {official.brand}</span>
          </a>
        </p>
      )}
      {noLink && search && (
        <div className="mt-6">
          <p className="text-[15px] text-ink-2">{t.price.searchStores}</p>
          <p className="mt-2 flex flex-wrap gap-2">
            {SEARCH.map(([name, url]) => (
              <a
                key={name}
                href={url(encodeURIComponent(search))}
                target="_blank"
                rel="nofollow noopener"
                data-store={name}
                data-kind="search"
                className="btn btn-quiet !min-h-[40px] !px-3.5 !text-[14px]"
              >
                {t.price.searchAt(name)}
              </a>
            ))}
          </p>
        </div>
      )}
    </>
  );
}

export function PriceHistory({ lang, p }: { lang: Lang; p: PricedFields }) {
  const t = copyFor(lang);
  return (
    <section className="lg:mt-16" aria-labelledby="history-title">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="history-title" className="cond text-[32px] font-[800] leading-none max-lg:hidden">{t.price.history}</h2>
        <VerdictTag t={t} verdict={p.stats?.verdict ?? null} vsAvg90={p.stats?.vsAvg90 ?? null} />
      </div>
      {p.history.length >= 2 ? (
        <>
          <div className="mt-4">
            <PriceChart points={p.history} lang={lang} label={t.price.history} />
          </div>
          {p.stats && (
            <p className="mt-2 text-[15px] text-ink-2 num">
              {t.price.low90(formatUsd(p.stats.low90Cents))}
              {lang === 'zh' ? '，' : '. '}
              {lang === 'zh' ? `90 天均价 ${formatUsd(p.stats.avg90Cents)}` : `90-day average ${formatUsd(p.stats.avg90Cents)}.`}
            </p>
          )}
        </>
      ) : (
        <p className="mt-4 max-w-[60ch] text-[17px] text-ink-2">{t.price.historyEmpty}</p>
      )}
    </section>
  );
}
