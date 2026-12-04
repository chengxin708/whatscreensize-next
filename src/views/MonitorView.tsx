import { MonitorCalculator } from '@/components/monitor/MonitorCalculator';
import { Faq } from '@/components/seo/Faq';
import { JsonLd } from '@/components/seo/JsonLd';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { hrefFor } from '@/lib/i18n/paths';
import { monitorFaq } from '@/lib/faq';
import { calculatorJsonLd, faqJsonLd } from '@/lib/structured';

export function MonitorView({ lang }: { lang: Lang }) {
  const t = copyFor(lang);
  const faq = monitorFaq(lang);
  return (
    <>
      <JsonLd
        data={[
          calculatorJsonLd(lang === 'zh' ? '显示器尺寸与分辨率计算器' : 'Monitor size and resolution calculator', hrefFor(lang, '/monitor'), t.monitor.lede, lang),
          faqJsonLd(faq),
        ]}
      />
      <MonitorCalculator lang={lang} />
      <Faq title={t.faqTitle} items={faq} id="monitor-faq" />
    </>
  );
}
