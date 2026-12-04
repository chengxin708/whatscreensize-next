import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { INFO_UPDATED, infoDoc, type InfoPage } from '@/lib/i18n/info';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd, infoPageJsonLd } from '@/lib/structured';
import { USE_CASES, USE_CASE_WEIGHTS, type ScoreKey } from '@/lib/reco/scoring';
import { MONITOR_USES, MONITOR_WEIGHTS, type MonitorScoreKey } from '@/lib/reco/monitorScoring';

const pct = (n: number) => (n ? `${Math.round(n * 100)}%` : '');

/** A table of how much each part score counts for each use, read straight from the scoring code. */
function Weights({ caption, cols, rows }: { caption: string; cols: string[]; rows: Array<[string, number[]]> }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[34rem] text-[15px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b-2 border-ink text-left">
            <td />
            {cols.map((c) => (
              <th key={c} scope="col" className="py-2 pl-3 text-right font-semibold">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, values]) => (
            <tr key={label} className="border-b border-line">
              <th scope="row" className="py-2 pr-3 text-left font-normal text-ink-2">
                {label}
              </th>
              {values.map((v, i) => (
                <td key={i} className="num py-2 pl-3 text-right">
                  {pct(v)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** About, scoring method, privacy: the pages about the site itself. */
export function InfoView({ lang, page }: { lang: Lang; page: InfoPage }) {
  const t = copyFor(lang);
  const doc = infoDoc(page, lang);
  const tvKeys: ScoreKey[] = ['contrast', 'brightness', 'motion', 'hdr', 'processing'];
  const monKeys: MonitorScoreKey[] = ['sharpness', 'motion', 'contrast', 'hdr', 'color', 'connectivity', 'workspace'];
  const updated = new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(INFO_UPDATED));
  // "Sharpness at 70 cm" names a page's own distance; here the part is just sharpness
  const sharpness = lang === 'zh' ? '清晰度' : 'Sharpness';
  return (
    <article className="pt-10 md:pt-14">
      <JsonLd
        data={[
          infoPageJsonLd({
            kind: page === 'about' ? 'AboutPage' : 'WebPage',
            title: doc.title,
            description: doc.description,
            path: hrefFor(lang, `/${page}`),
            modified: INFO_UPDATED,
            lang,
          }),
          breadcrumbJsonLd([
            { name: t.nav.home, path: hrefFor(lang, '/') },
            { name: doc.nav, path: hrefFor(lang, `/${page}`) },
          ]),
        ]}
      />
      <h1 className="cond max-w-[20ch] text-[44px] font-[820] leading-[0.98] md:text-[64px]">{doc.title}</h1>
      <p className="mt-4 max-w-[60ch] text-[18px] text-ink-2">{doc.lede}</p>
      <div className="mt-10 max-w-[68ch]">
        {doc.sections.map((s) => (
          <section key={s.heading} className="border-t border-line py-7">
            <h2 className="cond text-[26px] font-[800] leading-tight">{s.heading}</h2>
            {s.body.map((p) => (
              <p key={p} className="mt-3 text-[17px] leading-[1.6] text-ink-2">
                {p}
              </p>
            ))}
            {s.links && s.links.length > 0 && (
              <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[16px]">
                {s.links.map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="link">
                    {l.label}
                  </a>
                ))}
              </p>
            )}
            {s.table === 'tvWeights' && (
              <Weights
                caption={s.heading}
                cols={tvKeys.map((k) => t.scores[k])}
                rows={USE_CASES.map((u) => [t.use[u], tvKeys.map((k) => USE_CASE_WEIGHTS[u][k])])}
              />
            )}
            {s.table === 'monitorWeights' && (
              <Weights
                caption={s.heading}
                cols={monKeys.map((k) => (k === 'sharpness' ? sharpness : t.mon.scores[k]))}
                rows={MONITOR_USES.map((u) => [t.mon.use[u], monKeys.map((k) => MONITOR_WEIGHTS[u][k])])}
              />
            )}
          </section>
        ))}
        <p className="border-t border-line pt-6 text-[14px] text-ink-3">
          {lang === 'zh' ? `最后更新：${updated}` : `Last updated ${updated}`}
        </p>
      </div>
    </article>
  );
}
