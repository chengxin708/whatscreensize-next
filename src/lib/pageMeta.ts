/**
 * Titles and descriptions per page. Titles target what people actually search
 * ("tv size calculator", "best 65 inch tv", "what size tv for 10 feet");
 * the root layout appends "| My Screen Size Calculator".
 */
import { listingsForSize, findListing, findMonitor, allMonitors } from '@/lib/catalog/data';
import { getGuide, hasTranslation } from '@/lib/guides';
import { formatDistance, monthLabel, type Lang } from '@/lib/i18n/copy';
import { pageMeta } from '@/lib/seo';
import { tvSizeGuide } from '@/lib/calculators';
import { distanceSlug } from '@/lib/faq';
import { infoDoc, type InfoPage } from '@/lib/i18n/info';

const zh = (lang: Lang) => lang === 'zh';

/** Shorter search title for long guide headlines: drop asides, dated years, then the subtitle. */
function seoGuideTitle(title: string): string {
  let t = title.replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+in 20\d\d\b/, '');
  if (t.length > 60 && t.includes(':')) t = t.slice(0, t.indexOf(':'));
  return t;
}

export const meta = {
  home: (lang: Lang) =>
    pageMeta(
      lang,
      '/',
      zh(lang) ? '电视尺寸计算器：电视买多大合适？' : 'TV Size Calculator: What Size TV Should I Get?',
      zh(lang)
        ? '输入沙发到电视的距离，几秒算出该买多大的电视，并按用途推荐这个尺寸值得买的型号，附 Best Buy、Amazon、Walmart 每日价格。'
        : 'Enter how far you sit and get the right TV size in seconds, then see which TVs are worth buying at that size today, with daily Best Buy, Amazon and Walmart prices.'
    ),
  size: (lang: Lang, size: number) => {
    const n = listingsForSize(size).length;
    return pageMeta(
      lang,
      `/tv/${size}`,
      zh(lang) ? `${size} 寸电视推荐（${monthLabel(lang)}）` : `Best ${size}-Inch TVs (${monthLabel(lang)})`,
      zh(lang)
        ? `${n} 台 ${size} 寸电视按看电影、亮客厅、游戏、体育排名，附 Best Buy、Amazon、Walmart 今日价格和 90 天走势。`
        : `${n} ${size}-inch TVs ranked for movies, bright rooms, gaming and sports, with today’s prices at Best Buy, Amazon and Walmart.`
    );
  },
  model: (lang: Lang, size: number, family: string) => {
    const l = findListing(size, family);
    const name = l ? `${l.family.name} ${size}"` : `${family} ${size}"`;
    return pageMeta(
      lang,
      `/tv/${size}/${family}`,
      zh(lang) ? `${name} 价格走势与评分` : `${name}: Price History and Specs`,
      zh(lang)
        ? `${name} 各商店今日价格、90 天价格走势、规格和按用途评分。`
        : `${name} prices today at Best Buy, Amazon and Walmart, 90-day price history, specs, and scores for movies, bright rooms and gaming.`
    );
  },
  distanceHub: (lang: Lang) =>
    pageMeta(
      lang,
      '/tv-size',
      zh(lang) ? '按观看距离选电视尺寸（对照表）' : 'TV Size by Viewing Distance: Chart for 5 to 16 Feet',
      zh(lang) ? '从 1.5 米到 4.9 米，每个观看距离该买多大的电视。' : 'The right TV size for every seating distance from 5 to 16 feet, based on SMPTE and THX viewing angles.'
    ),
  distance: (lang: Lang, ft: number) => {
    const g = tvSizeGuide(ft * 0.3048);
    return pageMeta(
      lang,
      `/tv-size/${distanceSlug(ft)}`,
      zh(lang)
        ? `${ft} 英尺（${formatDistance(ft * 0.3048, 'metric', lang)}）买多大电视？`
        : `What Size TV for ${ft} Feet? (${formatDistance(ft * 0.3048, 'metric', lang)})`,
      zh(lang)
        ? `坐在 ${ft} 英尺外，买 ${g.recommended} 寸正合适，想要影院感上 ${g.immersive} 寸。附 ${g.recommended} 寸值得买的电视和今日价格。`
        : `From ${ft} feet, a ${g.recommended}-inch TV is the right size; go ${g.immersive}" for a cinema feel. See the best ${g.recommended}-inch TVs and today’s prices.`
    );
  },
  monitor: (lang: Lang) =>
    pageMeta(
      lang,
      '/monitor',
      zh(lang) ? '显示器尺寸与分辨率计算器' : 'Monitor Size Calculator: Size and Resolution for Your Desk',
      zh(lang)
        ? '按眼睛到屏幕的距离，算出需要多少 PPI，哪些尺寸和分辨率看起来清楚，再看值得买的型号。'
        : 'From your eye-to-screen distance, find the pixel density you need and which sizes and resolutions look sharp, then see the monitors worth buying.'
    ),
  monitorBest: (lang: Lang) =>
    pageMeta(
      lang,
      '/monitor/best',
      zh(lang) ? `显示器推荐（${monthLabel(lang)}）` : `Best Monitors (${monthLabel(lang)}): Gaming, Work and Photo`,
      zh(lang)
        ? `按你的距离和用途，从 ${allMonitors().length} 台显示器里挑出最值得买的，附各商店今日价格和支架推荐。`
        : `${allMonitors().length} monitors ranked for your distance and use, from fast gaming to photo editing, with today’s prices and arms that fit.`
    ),
  monitorModel: (lang: Lang, slug: string) => {
    const l = findMonitor(slug);
    const name = l ? l.m.name : slug;
    return pageMeta(
      lang,
      `/monitor/${slug}`,
      zh(lang) ? `${name} 价格走势与评分` : `${name}: Price History and Specs`,
      zh(lang)
        ? `${name} 各商店今日价格、90 天价格走势、规格，以及游戏、办公、修图的评分。`
        : `${name} prices today at Best Buy, Amazon and Walmart, 90-day price history, specs, and scores for gaming, work and photo editing.`
    );
  },
  info: (lang: Lang, page: InfoPage) => {
    const doc = infoDoc(page, lang);
    return pageMeta(lang, `/${page}`, doc.title, doc.description);
  },
  guides: (lang: Lang) =>
    pageMeta(
      lang,
      '/guides',
      zh(lang) ? '电视和显示器选购指南' : 'TV and Monitor Buying Guides',
      zh(lang) ? '买电视和显示器之前最常问的问题：尺寸、距离、分辨率、刷新率和安装高度。' : 'Short answers to the questions people ask before buying a TV or monitor.'
    ),
  guide: (lang: Lang, slug: string) => {
    const g = getGuide(slug, lang);
    const title = g?.contentLang === 'zh' ? g.title : seoGuideTitle(g?.title ?? slug);
    // until a Chinese translation exists, the /zh copy points its canonical at the English page
    return pageMeta(lang, `/guides/${slug}`, title, g?.description ?? '', { englishOnly: !hasTranslation(slug) });
  },
};
