import { isOled, type FamilySpecs, type SubScores } from './scoring';

export type Lang = 'en' | 'zh';

export interface Reason {
  key: string;
  text: string;
}

type Rule = {
  key: string;
  when: (s: FamilySpecs, sc: SubScores) => boolean;
  en: (s: FamilySpecs) => string;
  zh: (s: FamilySpecs) => string;
};

const PROS: Rule[] = [
  {
    key: 'perfect-blacks',
    when: (s) => isOled(s.panel_type),
    en: () => 'Perfect blacks — every pixel lights itself, ideal for movies in a dark room',
    zh: () => '像素自发光，黑位纯净，关灯看电影最出效果',
  },
  {
    key: 'deep-contrast',
    when: (s, sc) => !isOled(s.panel_type) && sc.contrast >= 8,
    en: (s) => `Deep contrast from ${s.dimming_zones ? s.dimming_zones.toLocaleString() + ' ' : ''}local dimming zones`,
    zh: (s) => `${s.dimming_zones ? s.dimming_zones.toLocaleString() + ' 个' : '大量'}背光分区，对比度高`,
  },
  {
    key: 'very-bright',
    when: (_s, sc) => sc.brightness >= 8.5,
    en: (s) => `Very bright${s.peak_brightness_nits ? ` (~${s.peak_brightness_nits.toLocaleString()} nits)` : ''} — easy to watch in a sunny room`,
    zh: (s) => `亮度很高${s.peak_brightness_nits ? `（约 ${s.peak_brightness_nits.toLocaleString()} 尼特）` : ''}，白天客厅也看得清`,
  },
  {
    key: 'gaming',
    when: (s) => (s.native_refresh_hz ?? 0) >= 120 && (s.hdmi21_ports ?? 0) >= 2,
    en: (s) => `${s.native_refresh_hz}Hz with ${s.hdmi21_ports} HDMI 2.1 ports — great for PS5, Xbox and PC`,
    zh: (s) => `${s.native_refresh_hz}Hz 高刷 + ${s.hdmi21_ports} 个 HDMI 2.1，PS5/Xbox/电脑都合适`,
  },
  {
    key: 'all-hdr',
    when: (s) => Boolean(s.dolby_vision && s.hdr10_plus),
    en: () => 'Supports both Dolby Vision and HDR10+',
    zh: () => '杜比视界和 HDR10+ 都支持',
  },
  {
    key: 'processing',
    when: (s) => s.tier === 'flagship',
    en: () => 'Flagship processing — clean upscaling and smooth gradients',
    zh: () => '旗舰级画质芯片，低画质片源也能处理得干净',
  },
];

const CONS: Rule[] = [
  {
    key: 'dim',
    when: (_s, sc) => sc.brightness < 5,
    en: () => 'Not very bright — can look washed out in a sunny room',
    zh: () => '亮度偏低，阳光强的房间会发灰',
  },
  {
    key: 'oled-brightness',
    when: (s, sc) => isOled(s.panel_type) && sc.brightness < 7,
    en: () => 'Less punchy than Mini-LED in bright rooms',
    zh: () => '在亮房间里不如 Mini-LED 有冲击力',
  },
  {
    key: 'gray-blacks',
    when: (_s, sc) => sc.contrast < 6,
    en: () => 'Blacks look grayish in a dark room',
    zh: () => '关灯看时黑色发灰',
  },
  {
    key: 'blooming',
    when: (s, sc) => s.panel_type === 'Mini-LED' && sc.contrast < 8,
    en: () => 'Some halo (blooming) around bright objects on dark backgrounds',
    zh: () => '暗背景下亮物体周围会有光晕',
  },
  {
    key: '60hz',
    when: (s) => (s.native_refresh_hz ?? 60) < 100,
    en: () => '60Hz panel — fine for TV, limited for fast games',
    zh: () => '60Hz 面板，看节目够用，打快节奏游戏吃力',
  },
  {
    key: 'few-hdmi21',
    when: (s) => (s.native_refresh_hz ?? 60) >= 120 && (s.hdmi21_ports ?? 0) <= 1,
    en: () => 'Only one HDMI 2.1 port for consoles',
    zh: () => '只有 1 个 HDMI 2.1 口，接多台主机不方便',
  },
  {
    key: 'no-dv',
    when: (s) => s.dolby_vision === false,
    en: () => 'No Dolby Vision (Netflix/Disney+ fall back to HDR10)',
    zh: () => '不支持杜比视界（流媒体会退回 HDR10）',
  },
];

export function prosAndCons(s: FamilySpecs, sc: SubScores, lang: Lang, max = 3): { pros: Reason[]; cons: Reason[] } {
  const pick = (rules: Rule[]) =>
    rules
      .filter((r) => r.when(s, sc))
      .slice(0, max)
      .map((r) => ({ key: r.key, text: lang === 'zh' ? r.zh(s) : r.en(s) }));
  return { pros: pick(PROS), cons: pick(CONS) };
}
