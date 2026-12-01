import { MonitorBrowser } from '@/components/monitor/MonitorBrowser';
import { JsonLd } from '@/components/seo/JsonLd';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { allAccessories, allMonitors } from '@/lib/catalog/data';
import { toCompactMonitor } from '@/lib/catalog/monitors';
import { toCompactAccessory } from '@/lib/catalog/accessories';
import { breadcrumbJsonLd, itemListJsonLd } from '@/lib/structured';

/** Monitor step ②. */
export function MonitorBestView({ lang }: { lang: Lang }) {
  const t = copyFor(lang);
  const monitors = allMonitors().map(toCompactMonitor);
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: t.nav.home, path: hrefFor(lang, '/') },
            { name: t.mon.crumb, path: hrefFor(lang, '/monitor') },
            { name: t.mflow.bestTitle, path: hrefFor(lang, '/monitor/best') },
          ]),
          itemListJsonLd(t.mflow.bestTitle, monitors.map((m) => ({ name: m.name, path: hrefFor(lang, `/monitor/${m.slug}`) }))),
        ]}
      />
      <MonitorBrowser lang={lang} monitors={monitors} accessories={allAccessories().map(toCompactAccessory)} />
    </>
  );
}
