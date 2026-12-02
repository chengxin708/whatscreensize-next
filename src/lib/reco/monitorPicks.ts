/** Rank monitors for a seat distance, use and budget; plus plain-language pros and cons. */
import type { CompactMonitor } from '@/lib/catalog/monitors';
import { choosePicks } from './scoring';
import {
  colorKnown,
  idealPpi,
  isOledPanel,
  monitorOverall,
  monitorScores,
  sharpFromCm,
  type MonitorScores,
  type MonitorUse,
} from './monitorScoring';
import type { Lang } from '@/lib/i18n/copy';

export const SCREEN_CLASSES = ['any', '24', '27', '32', 'wide'] as const;
export type ScreenClass = (typeof SCREEN_CLASSES)[number];

export function screenClass(m: { size: number; aspect: string }): Exclude<ScreenClass, 'any'> | 'other' {
  if (m.aspect === '21:9' || m.aspect === '32:9') return 'wide';
  if (m.size < 25.5) return '24';
  if (m.size < 30) return '27';
  if (m.size < 34) return '32';
  return 'other';
}

export type RankedMonitor = CompactMonitor & { score: number; scores: MonitorScores };

export function rankMonitors(items: CompactMonitor[], distanceCm: number, use: MonitorUse): RankedMonitor[] {
  return items
    .map((m) => {
      const scores = monitorScores(m.base, m.ppi, distanceCm);
      return { ...m, scores, score: monitorOverall(scores, use, m.panel) };
    })
    .sort((a, b) => b.score - a.score || (a.priceCents ?? Infinity) - (b.priceCents ?? Infinity));
}

export function monitorPicks(
  items: CompactMonitor[],
  distanceCm: number,
  use: MonitorUse,
  budgetCents: number | null,
  screen: ScreenClass
) {
  const pool = screen === 'any' ? items : items.filter((m) => screenClass(m) === screen);
  const ranked = rankMonitors(pool, distanceCm, use).map((r, id) => ({ ...r, id, estimated: monitorEstimated(r, use) }));
  const p = choosePicks(ranked, budgetCents);
  return { best: p.best, value: p.value, budget: p.budget, ranked };
}

/**
 * Color decides a third of the photo-and-video score. Without a published gamut that third is a
 * guess from the panel type, so the monitor is ranked there but not picked.
 */
export function monitorEstimated(m: { specs: CompactMonitor['specs'] }, use: MonitorUse): boolean {
  return use === 'creative' && !colorKnown(m.specs);
}

export type SharpGrade = 'sharp' | 'fine' | 'soft';
export function sharpGrade(ppi: number, distanceCm: number): SharpGrade {
  const ratio = ppi / idealPpi(distanceCm);
  return ratio >= 1 ? 'sharp' : ratio >= 0.85 ? 'fine' : 'soft';
}

interface Reason {
  key: string;
  text: string;
}

export function monitorProsCons(
  m: CompactMonitor,
  distanceCm: number,
  use: MonitorUse,
  lang: Lang
): { pros: Reason[]; cons: Reason[] } {
  const zh = lang === 'zh';
  const hz = m.refreshHz ?? 60;
  const ideal = idealPpi(distanceCm);
  const grade = sharpGrade(m.ppi, distanceCm);
  const s = m.specs;
  const pros: Reason[] = [];
  const cons: Reason[] = [];

  const sharp = grade === 'sharp' && {
    key: 'sharp',
    text: zh
      ? `从你的位置看很清晰：${m.ppi} PPI，${sharpFromCm(m.ppi)} 厘米外就看不出像素`
      : `Sharp from your seat: ${m.ppi} PPI, pixels disappear from ${sharpFromCm(m.ppi)} cm`,
  };
  const fast =
    hz >= 240
      ? { key: 'fast', text: zh ? `${hz}Hz 高刷，打快节奏射击游戏很跟手` : `${hz}Hz — great for fast shooters` }
      : hz >= 144
        ? { key: 'smooth', text: zh ? `${hz}Hz，大多数游戏都流畅` : `${hz}Hz — smooth for most games` }
        : null;
  const oled = isOledPanel(m.panel) && {
    key: 'oled',
    text: zh ? '黑位纯净，像素响应几乎零延迟' : 'Perfect blacks and near-instant response',
  };
  const cable = (s.usbcW ?? 0) >= 65 && {
    key: 'usbc',
    text: zh ? `一根 USB-C 线就能给笔记本供电（${s.usbcW}W）` : `One USB-C cable charges your laptop (${s.usbcW}W)`,
  };
  const kvm = s.kvm && { key: 'kvm', text: zh ? '内置 KVM，两台电脑共用一套键鼠' : 'Built-in KVM to share one keyboard and mouse between two computers' };
  const color = (s.p3 ?? 0) >= 95 && {
    key: 'color',
    text: zh ? `广色域（${s.p3}% DCI-P3），适合修图剪片` : `Wide color (${s.p3}% DCI-P3) for photo and video`,
  };
  const space = m.base.workspace >= 9 && { key: 'space', text: zh ? '桌面空间大，多开窗口很方便' : 'Room for several windows side by side' };

  // order the strengths by what matters for this use
  const order: Record<MonitorUse, Array<Reason | false | null>> = {
    everyday: [sharp, oled, fast, cable, space, color],
    esports: [fast, oled, sharp],
    immersive: [oled, fast, sharp, color],
    work: [sharp, space, cable, kvm, color],
    creative: [color, sharp, space, oled, cable],
  };
  for (const r of order[use]) if (r && pros.length < 3) pros.push(r);

  if (grade === 'soft') {
    cons.push({
      key: 'soft',
      text: zh
        ? `从你的位置看文字偏糊（需要约 ${ideal} PPI，它只有 ${m.ppi}）`
        : `Text looks soft from your seat (you need about ${ideal} PPI; this has ${m.ppi})`,
    });
  }
  if (isOledPanel(m.panel) && (use === 'work' || use === 'everyday')) {
    cons.push({
      key: 'burn-in',
      text: zh ? '长期显示固定的任务栏和窗口可能烧屏，文字边缘略有彩边' : 'Static taskbars can burn in over years, and text shows slight color fringing',
    });
  }
  if (m.panel === 'IPS' && (use === 'immersive' || use === 'creative')) {
    cons.push({ key: 'ips', text: zh ? '暗室里黑色发灰' : 'Blacks look grayish in a dark room' });
  }
  if (hz < 100 && (use === 'esports' || use === 'immersive' || use === 'everyday')) {
    cons.push({ key: '60hz', text: zh ? `${hz}Hz，办公够用，打快节奏游戏吃力` : `${hz}Hz — fine for work, not for fast games` });
  }
  if (s.usbcW == null && use === 'work') {
    cons.push({ key: 'no-usbc', text: zh ? '没有 USB-C，笔记本要另外插电源' : 'No USB-C, so a laptop needs its own charger' });
  }
  return { pros, cons: cons.slice(0, 2) };
}
