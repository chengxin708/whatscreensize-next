import { MonitorCalculator } from '@/components/monitor/MonitorCalculator';
import { JsonLd } from '@/components/seo/JsonLd';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { calculatorJsonLd } from '@/lib/structured';
import { allAccessories, allMonitors } from '@/lib/catalog/data';
import { toCompactAccessory } from '@/lib/catalog/accessories';
import { toCompactMonitor } from '@/lib/catalog/monitors';

export function MonitorView({ lang }: { lang: Lang }) {
  const t = copyFor(lang);
  return (
    <>
      <JsonLd data={calculatorJsonLd(lang === 'zh' ? '显示器尺寸与分辨率计算器' : 'Monitor size and resolution calculator', hrefFor(lang, '/monitor'), t.monitor.lede)} />
      <MonitorCalculator
        lang={lang}
        monitors={allMonitors().map(toCompactMonitor)}
        accessories={allAccessories().map(toCompactAccessory)}
      />
    </>
  );
}
