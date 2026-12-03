/**
 * Question/answer copy for FAQ sections and FAQPage structured data.
 * Answers are computed from the same calculator and data the pages show,
 * so the numbers in an answer always match the page.
 */
import { formatDistance, formatDistanceRange, type Lang } from '@/lib/i18n/copy';
import { fovForDiagonal, idealDistanceRange, sizeFit, tvSizeGuide } from '@/lib/calculators';
import { formatUsd } from '@/lib/pricing/stats';
import { TV_TIERS, type CompactTV, type TierPick, type TierPicks, type TvTier } from '@/lib/reco/recommend';

export interface QA {
  q: string;
  a: string;
}

const FT = 0.3048;
const zh = (lang: Lang) => lang === 'zh';

export function homeFaq(lang: Lang): QA[] {
  const at = (ft: number) => tvSizeGuide(ft * FT).recommended;
  const r65 = idealDistanceRange(65);
  return zh(lang)
    ? [
        {
          q: '电视买多大合适？',
          a: `先量眼睛到屏幕的距离。看节目和电影时，屏幕占视野约 30° 最舒服（SMPTE 标准）：2.7 米（9 英尺）买 ${at(9)} 寸，3 米（10 英尺）买 ${at(10)} 寸，3.7 米（12 英尺）买 ${at(12)} 寸。想要影院感可以再大一号（约 36°，接近 THX 标准）。`,
        },
        { q: '65 寸电视坐多远看合适？', a: `${formatDistanceRange(r65.min, r65.max, lang)}。再近会觉得很有包围感，再远就显得小。` },
        {
          q: '电视是不是越大越好？',
          a: '有上限。屏幕超过视野约 40° 后，看快速画面需要转动眼睛甚至头部。不过买小了后悔的人远比买大了多，所以我们推荐时向上取整。',
        },
        {
          q: 'OLED 和 Mini-LED 选哪个？',
          a: '晚上关灯看电影多选 OLED：每个像素自己发光，黑色纯净。客厅白天很亮、或者想要 75 寸以上又控制预算，选 Mini-LED：更亮，大尺寸更便宜。',
        },
        {
          q: '你们怎么挑推荐的电视？',
          a: '评分只根据公开规格和实验室测量（面板类型、背光分区、峰值亮度、刷新率、HDMI 2.1 接口），再按用途加权。价格每天从 Amazon、Best Buy、厂商官网、Walmart 和 P.C. Richard 查 3 次。不接受付费排位。',
        },
      ]
    : [
        {
          q: 'What size TV should I get?',
          a: `Measure from your eyes to the screen. For TV and movies the screen should fill about 30° of your view (the SMPTE guideline): a ${at(9)}-inch TV at 9 feet, ${at(10)} inches at 10 feet and ${at(12)} inches at 12 feet. For a cinema feel, go one size up (about 36°, close to THX).`,
        },
        { q: 'How far should you sit from a 65-inch TV?', a: `About ${formatDistanceRange(r65.min, r65.max, lang)}. Closer feels immersive; farther and it starts to look small.` },
        {
          q: 'Is a bigger TV always better?',
          a: 'Up to a point. Past about 40° of your view you have to move your eyes, or your head, to follow fast action. Still, far more people regret buying too small than too big, so we round up.',
        },
        {
          q: 'Should I get an OLED or a Mini-LED TV?',
          a: 'OLED if you mostly watch in the evening with the lights down: every pixel makes its own light, so blacks are perfect. Mini-LED if your room is bright during the day, or you want 75 inches or more on a budget: it gets brighter and costs less at big sizes.',
        },
        {
          q: 'How do you choose which TVs to recommend?',
          a: 'Scores come only from published specs and lab measurements (panel type, dimming zones, peak brightness, refresh rate, HDMI 2.1 ports), weighted by what you watch. Prices come from Amazon, Best Buy, the makers’ own stores, Walmart and P.C. Richard three times a day. Nobody can pay for a spot.',
        },
      ];
}

/** "Samsung S90H OLED ($1,297 at Amazon)" */
function priced(tv: CompactTV, lang: Lang): string {
  if (tv.priceCents == null) return tv.name;
  const p = formatUsd(tv.priceCents);
  if (tv.priceIsMsrp) return zh(lang) ? `${tv.name}（首发价 ${p}）` : `${tv.name} (launch price ${p})`;
  return zh(lang) ? `${tv.name}（${tv.retailer} 今天 ${p}）` : `${tv.name} (${p} at ${tv.retailer} today)`;
}

function both(list: Array<TierPick<CompactTV>>, lang: Lang): string {
  return list.map((p) => priced(p.tv, lang)).join(zh(lang) ? ' 和 ' : ' and the ');
}

/** One sentence per tier. */
export function tierSentence(size: number, tier: TvTier, list: Array<TierPick<CompactTV>>, lang: Lang): string | null {
  if (list.length === 0) return null;
  const names = both(list, lang);
  if (zh(lang)) {
    return tier === 'top'
      ? `现在 ${size} 寸画质最好的是 OLED 和 RGB Mini-LED 电视，主流款是 ${names}。`
      : tier === 'mid'
        ? `低一档是 Mini-LED：${names}。`
        : `普通 4K 可以看 ${names}。`;
  }
  return tier === 'top'
    ? `The best picture at ${size} inches comes from OLED and RGB Mini-LED TVs. The mainstream ${list.length > 1 ? 'picks are' : 'pick is'} the ${names}.`
    : tier === 'mid'
      ? `A tier down, in Mini-LED, get the ${names}.`
      : `For a regular 4K TV, look at the ${names}.`;
}

/** One-paragraph answer under the picks on a size page. */
export function sizeSummary(size: number, picks: TierPicks<CompactTV>, lang: Lang): string {
  return TV_TIERS.map((tier) => tierSentence(size, tier, picks[tier], lang))
    .filter(Boolean)
    .join(zh(lang) ? '' : ' ');
}

export function sizeFaq(size: number, picks: TierPicks<CompactTV>, lang: Lang): QA[] {
  const r = idealDistanceRange(size);
  const out: QA[] = [];
  const top = tierSentence(size, 'top', picks.top, lang);
  if (top) out.push({ q: zh(lang) ? `现在最好的 ${size} 寸电视是哪台？` : `What is the best ${size}-inch TV right now?`, a: top });
  const mid = tierSentence(size, 'mid', picks.mid, lang);
  if (mid) {
    out.push({
      q: zh(lang) ? `${size} 寸有没有便宜一些又不差的？` : `What is a good ${size}-inch TV for less money?`,
      a: zh(lang)
        ? `有，Mini-LED 这一档：亮度高、有分区控光。${both(picks.mid, lang)}。`
        : `A Mini-LED TV: bright, with local dimming. Get the ${both(picks.mid, lang)}.`,
    });
  }
  out.push({
    q: zh(lang) ? `${size} 寸电视坐多远看合适？` : `How far should you sit from a ${size}-inch TV?`,
    a: zh(lang)
      ? `${formatDistanceRange(r.min, r.max, lang)}。这个距离下屏幕占视野 28°–36°，看节目、电影都舒服。`
      : `${formatDistanceRange(r.min, r.max, lang)}. From there it fills 28–36° of your view, the comfortable range for TV and movies.`,
  });
  return out;
}

export const DISTANCE_FEET = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16] as const;
export const distanceSlug = (ft: number) => `${ft}-feet`;
export const parseDistanceSlug = (slug: string) => {
  const m = /^(\d{1,2})-feet$/.exec(slug);
  return m ? Number(m[1]) : null;
};

export function distanceFaq(ft: number, lang: Lang): QA[] {
  const m = ft * FT;
  const g = tvSizeGuide(m);
  const dist = formatDistance(m, zh(lang) ? 'metric' : 'imperial', lang);
  const bigger = g.immersive;
  const evenBigger = [55, 65, 75, 85, 98, 100, 115].find((s) => s > bigger);
  const smaller = [32, 43, 50, 55, 65, 75, 85].filter((s) => s < g.recommended).pop();
  const fitWord = (s: number) => {
    const f = sizeFit(s, m);
    return zh(lang)
      ? { small: '偏小', 'slightly-small': '稍小', ideal: '正合适', immersive: '有影院感', 'too-big': '太大' }[f]
      : { small: 'small', 'slightly-small': 'a little small', ideal: 'the right size', immersive: 'big and cinema-like', 'too-big': 'too big' }[f];
  };
  const qa: QA[] = [
    {
      q: zh(lang) ? `${ft} 英尺（${m.toFixed(1)} 米）距离买多大电视？` : `What size TV for ${ft} feet?`,
      a: zh(lang)
        ? `买 ${g.recommended} 寸。在 ${dist} 外，它大约占视野 ${Math.round(fovForDiagonal(m, g.recommended))}°，看节目、电影都舒服。想要影院感可以上 ${bigger} 寸。`
        : `A ${g.recommended}-inch TV. From ${dist} it fills about ${Math.round(fovForDiagonal(m, g.recommended))}° of your view, the comfortable range for TV and movies. For a cinema feel, go ${bigger} inches.`,
    },
  ];
  if (evenBigger) {
    qa.push({
      q: zh(lang) ? `${ft} 英尺看 ${evenBigger} 寸会不会太大？` : `Is a ${evenBigger}-inch TV too big for ${ft} feet?`,
      a: zh(lang)
        ? `从 ${dist} 看，${evenBigger} 寸${fitWord(evenBigger)}（约占视野 ${Math.round(fovForDiagonal(m, evenBigger))}°）。`
        : `From ${dist}, ${evenBigger} inches is ${fitWord(evenBigger)} (about ${Math.round(fovForDiagonal(m, evenBigger))}° of your view).`,
    });
  }
  if (smaller) {
    qa.push({
      q: zh(lang) ? `${ft} 英尺看 ${smaller} 寸会不会太小？` : `Is a ${smaller}-inch TV too small for ${ft} feet?`,
      a: zh(lang)
        ? `从 ${dist} 看，${smaller} 寸${fitWord(smaller)}（约占视野 ${Math.round(fovForDiagonal(m, smaller))}°）。`
        : `From ${dist}, ${smaller} inches is ${fitWord(smaller)} (about ${Math.round(fovForDiagonal(m, smaller))}° of your view).`,
    });
  }
  return qa;
}
