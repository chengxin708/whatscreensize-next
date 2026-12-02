/**
 * Spec-based monitor scoring. Sharpness depends on how far you sit, so the
 * distance-free parts are computed once and sharpness is added per visitor.
 * All scores are 0–10, one decimal.
 */

export const MONITOR_USES = ['everyday', 'esports', 'immersive', 'work', 'creative'] as const;
export type MonitorUse = (typeof MONITOR_USES)[number];

export interface MonitorSpecs {
  size: number; // diagonal inches
  resolution: string; // "3840x2160"
  panel: string; // IPS | VA | TN | OLED | QD-OLED | Mini-LED
  refreshHz: number | null;
  peakNits: number | null;
  p3: number | null; // % DCI-P3 coverage
  /** the maker lists "P3 wide color" without a percentage (Apple) */
  p3Claimed?: boolean;
  usbcW: number | null; // USB-C power delivery watts; 0 = USB-C without PD; null = no USB-C
  kvm: boolean | null;
}

export interface MonitorBaseScores {
  motion: number;
  contrast: number;
  hdr: number;
  color: number;
  connectivity: number;
  workspace: number;
}

export type MonitorScores = MonitorBaseScores & { sharpness: number };
export type MonitorScoreKey = keyof MonitorScores;

export const MONITOR_WEIGHTS: Record<MonitorUse, MonitorScores> = {
  everyday: { sharpness: 0.25, motion: 0.2, contrast: 0.15, hdr: 0.1, color: 0.1, connectivity: 0.05, workspace: 0.15 },
  esports: { sharpness: 0.1, motion: 0.5, contrast: 0.15, hdr: 0.05, color: 0.05, connectivity: 0, workspace: 0.15 },
  immersive: { sharpness: 0.15, motion: 0.2, contrast: 0.3, hdr: 0.2, color: 0.1, connectivity: 0, workspace: 0.05 },
  work: { sharpness: 0.35, motion: 0.05, contrast: 0.05, hdr: 0, color: 0.1, connectivity: 0.2, workspace: 0.25 },
  creative: { sharpness: 0.25, motion: 0, contrast: 0.1, hdr: 0.1, color: 0.35, connectivity: 0.05, workspace: 0.15 },
};

const clamp = (n: number, lo = 0, hi = 10) => Math.min(hi, Math.max(lo, n));
const round1 = (n: number) => Math.round(n * 10) / 10;

export function isMonitorUse(v: unknown): v is MonitorUse {
  return typeof v === 'string' && (MONITOR_USES as readonly string[]).includes(v);
}

export function parseResolution(res: string): { w: number; h: number } {
  const m = /(\d{3,5})\s*[x×]\s*(\d{3,5})/.exec(res);
  return m ? { w: Number(m[1]), h: Number(m[2]) } : { w: 1920, h: 1080 };
}

export function ppiOf(size: number, resolution: string): number {
  const { w, h } = parseResolution(resolution);
  return Math.round(Math.sqrt(w * w + h * h) / size);
}

/** Pixel density at which a 20/20 eye stops resolving pixels from this distance (1 arc-minute). */
export function idealPpi(distanceCm: number): number {
  return Math.round(8732 / distanceCm);
}

/** Closest distance (cm) at which this monitor's pixels disappear. */
export function sharpFromCm(ppi: number): number {
  return Math.round(8732 / ppi);
}

export const isOledPanel = (p: string) => p === 'OLED' || p === 'QD-OLED';

/** 1.0× the ideal density → 10; 0.85× → 7.5; 0.7× → 5. */
export function sharpnessScore(ppi: number, distanceCm: number): number {
  const ratio = ppi / idealPpi(distanceCm);
  return round1(clamp(10 - (1 - ratio) * (10 / 0.6)));
}

export function motionScore(s: MonitorSpecs): number {
  const hz = s.refreshHz ?? 60;
  let base = hz >= 480 ? 10 : hz >= 360 ? 9.5 : hz >= 240 ? 9 : hz >= 165 ? 8 : hz >= 144 ? 7.5 : hz >= 120 ? 6.5 : hz >= 100 ? 5.5 : hz >= 75 ? 4 : 3;
  if (isOledPanel(s.panel)) base += 0.5; // near-instant pixel response
  return round1(clamp(base));
}

const CONTRAST: Record<string, number> = { OLED: 10, 'QD-OLED': 10, 'Mini-LED': 8, VA: 6.5, IPS: 4.5, TN: 3.5 };
export function contrastScore(s: MonitorSpecs): number {
  return CONTRAST[s.panel] ?? 4.5;
}

export function hdrScore(s: MonitorSpecs): number {
  const nits = s.peakNits ?? (isOledPanel(s.panel) ? 600 : s.panel === 'Mini-LED' ? 1000 : 350);
  return round1(clamp(2.5 * Math.log2(nits / 150)));
}

const COLOR_DEFAULT: Record<string, number> = { OLED: 85, 'QD-OLED': 95, 'Mini-LED': 90, IPS: 85, VA: 82, TN: 72 };
/** A display sold as P3 wide color covers at least this much of it; used when the maker gives no number. */
export const P3_CLAIMED = 95;

/** False when the color score is a guess from the panel type. */
export function colorKnown(s: Pick<MonitorSpecs, 'p3' | 'p3Claimed'>): boolean {
  return s.p3 != null || s.p3Claimed === true;
}

export function colorScore(s: MonitorSpecs): number {
  const p3 = s.p3 ?? (s.p3Claimed ? P3_CLAIMED : (COLOR_DEFAULT[s.panel] ?? 80));
  return round1(clamp((p3 - 75) / 2.4));
}

export function connectivityScore(s: MonitorSpecs): number {
  const w = s.usbcW;
  let base = w == null ? 2 : w >= 90 ? 9 : w >= 65 ? 8 : w >= 15 ? 6 : 4;
  if (s.kvm) base += 1;
  return clamp(base);
}

/** How much fits on screen: 1080p → 3, 1440p → ~5.5, 4K → 9, 5K and up → 10. */
export function workspaceScore(s: MonitorSpecs): number {
  const { w, h } = parseResolution(s.resolution);
  return round1(clamp(3 + 3 * Math.log2((w * h) / 2_073_600)));
}

export function monitorBaseScores(s: MonitorSpecs): MonitorBaseScores {
  return {
    motion: motionScore(s),
    contrast: contrastScore(s),
    hdr: hdrScore(s),
    color: colorScore(s),
    connectivity: connectivityScore(s),
    workspace: workspaceScore(s),
  };
}

export function monitorScores(base: MonitorBaseScores, ppi: number, distanceCm: number): MonitorScores {
  return { ...base, sharpness: sharpnessScore(ppi, distanceCm) };
}

/** OLED for all-day office work: static taskbars risk burn-in and text shows color fringing. */
export const OLED_WORK_PENALTY = 0.7;

export function monitorOverall(scores: MonitorScores, use: MonitorUse, panel?: string): number {
  const w = MONITOR_WEIGHTS[use];
  let total = (Object.keys(w) as MonitorScoreKey[]).reduce((sum, k) => sum + scores[k] * w[k], 0);
  if (use === 'work' && panel && isOledPanel(panel)) total -= OLED_WORK_PENALTY;
  return round1(clamp(total));
}
