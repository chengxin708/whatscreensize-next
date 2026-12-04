import type { TVResult, MonitorResult, MonitorSpec } from '@/types/calculator';

/** 9 ft — a typical living-room seat, used before the visitor moves the tape. */
export const DEFAULT_DISTANCE_M = 108 / 39.3701;

/** Sizes most brands sell; used to snap a computed diagonal to something you can buy. */
export const COMMON_TV_SIZES = [32, 43, 50, 55, 65, 75, 85, 98, 100, 115] as const;

const DIAG_PER_WIDTH_16_9 = 1 / 0.8716; // diagonal / width for 16:9
const M_TO_IN = 39.3701;

/** Field of view thresholds (horizontal degrees). SMPTE ≈ 30°, THX ≈ 36–40°. */
export const FOV = { min: 20, comfort: 30, immersive: 36, max: 42 } as const;

export function diagonalForFov(distanceMeters: number, fovDeg: number): number {
  const width = 2 * distanceMeters * M_TO_IN * Math.tan((fovDeg * Math.PI) / 360);
  return width * DIAG_PER_WIDTH_16_9;
}

export function fovForDiagonal(distanceMeters: number, diagonalIn: number): number {
  const width = diagonalIn / DIAG_PER_WIDTH_16_9;
  return (2 * Math.atan(width / 2 / (distanceMeters * M_TO_IN)) * 180) / Math.PI;
}

/** Snap up: people rarely regret a slightly bigger TV, often regret a smaller one. */
function snapSize(target: number, sizes: readonly number[] = COMMON_TV_SIZES): number {
  return sizes.find((s) => s >= target * 0.92) ?? sizes[sizes.length - 1];
}

export interface TVSizeGuide {
  distanceMeters: number;
  /** recommended size (≈30°, SMPTE) */
  recommended: number;
  /** bigger, cinema-like option (≈36°, THX) */
  immersive: number;
  /** exact diagonals for the comfort→immersive band, in inches */
  comfortDiagonal: number;
  immersiveDiagonal: number;
}

export function tvSizeGuide(distanceMeters: number): TVSizeGuide {
  const comfortDiagonal = diagonalForFov(distanceMeters, FOV.comfort);
  const immersiveDiagonal = diagonalForFov(distanceMeters, FOV.immersive);
  const recommended = snapSize(comfortDiagonal);
  let immersive = snapSize(immersiveDiagonal);
  if (immersive <= recommended) {
    immersive = COMMON_TV_SIZES.find((s) => s > recommended) ?? recommended;
  }
  return { distanceMeters, recommended, immersive, comfortDiagonal, immersiveDiagonal };
}

export type SizeFit = 'small' | 'slightly-small' | 'ideal' | 'immersive' | 'too-big';

export function sizeFit(diagonalIn: number, distanceMeters: number): SizeFit {
  const fov = fovForDiagonal(distanceMeters, diagonalIn);
  if (fov < 24) return 'small';
  if (fov < 28) return 'slightly-small';
  if (fov <= FOV.immersive) return 'ideal';
  if (fov <= FOV.max) return 'immersive';
  return 'too-big';
}

/** Approximate overall width of a 16:9 TV in inches: screen width plus a thin bezel. */
export function tvWidthIn(diagonalIn: number): number {
  return Math.round((diagonalIn * 0.8716 + 0.6) * 10) / 10;
}

/**
 * The TV stand we show until the visitor gives theirs: a typical 180 cm / 71 in media console
 * (IKEA BESTÅ, most "70-inch" stands). It stays the same whatever the TV size, so changing
 * the size shows whether TV and stand look right together.
 */
export const STANDARD_STAND_IN = 71; // 180 cm

const STAND_CHECK_SIZES = [32, 43, 50, 55, 65, 75, 77, 83, 85, 98, 100, 115];

/** Largest common TV size whose body is no wider than the stand. */
export function largestSizeWithin(standWidthIn: number): number | null {
  const fits = STAND_CHECK_SIZES.filter((s) => tvWidthIn(s) <= standWidthIn);
  return fits.length ? fits[fits.length - 1] : null;
}

/*
 * How a TV looks with the TV stand (media console) below it, on the wall or on the stand.
 * The usual decorating rule: the stand should be wider than the TV, with the TV at roughly
 * two-thirds to nine-tenths of its width. Wider than the stand looks top-heavy; much
 * narrower and the TV looks lost on it.
 */
export const BALANCE_MAX = 0.9;
export const BALANCE_MIN = 0.55;
export type ConsoleBalance = 'balanced' | 'flush' | 'over' | 'small';

const balancedSizes = (standWidthIn: number) =>
  STAND_CHECK_SIZES.filter((s) => tvWidthIn(s) <= standWidthIn * BALANCE_MAX && tvWidthIn(s) >= standWidthIn * BALANCE_MIN);

/** Largest size that still looks balanced with this stand. */
export function largestBalancedSize(standWidthIn: number): number | null {
  const ok = STAND_CHECK_SIZES.filter((s) => tvWidthIn(s) <= standWidthIn * BALANCE_MAX);
  return ok.length ? ok[ok.length - 1] : null;
}

export function consoleBalance(
  tvWidth: number,
  standWidthIn: number
): { status: ConsoleBalance; minStandIn: number; largest: number | null; smallest: number | null } {
  const r = tvWidth / standWidthIn;
  const status: ConsoleBalance = r > 1 ? 'over' : r > BALANCE_MAX ? 'flush' : r < BALANCE_MIN ? 'small' : 'balanced';
  return {
    status,
    minStandIn: Math.ceil(tvWidth / BALANCE_MAX),
    largest: largestBalancedSize(standWidthIn),
    smallest: balancedSizes(standWidthIn)[0] ?? null,
  };
}

/** Distance range (meters) where a given size feels ideal (28°–36°). */
export function idealDistanceRange(diagonalIn: number): { min: number; max: number } {
  const width = diagonalIn / DIAG_PER_WIDTH_16_9;
  const d = (fov: number) => width / 2 / Math.tan((fov * Math.PI) / 360) / M_TO_IN;
  return { min: d(FOV.immersive), max: d(28) };
}

/** @deprecated kept for older callers; prefer tvSizeGuide */
export function calculateTVSize(distanceMeters: number): TVResult {
  const g = tvSizeGuide(distanceMeters);
  return { best: g.immersive, good: g.recommended };
}

const monitorDatabase: Record<string, MonitorSpec[]> = {
  standard: [
    { size: 24, res: 'FHD', resolution: '1920 x 1080', ppi: 92, notes: 'Esports-focused; 360-540Hz options, cramped for productivity.', tags: ['gaming'] },
    { size: 24, res: 'QHD', resolution: '2560 x 1440', ppi: 123, notes: 'Niche high-PPI for tight desks; sharp, limited models.', tags: ['gaming', 'productivity'] },
    { size: 27, res: 'FHD', resolution: '1920 x 1080', ppi: 81, notes: 'Looks grainy in 2025; avoid unless on a tight budget.', tags: ['gaming'] },
    { size: 27, res: 'QHD', resolution: '2560 x 1440', ppi: 109, notes: 'Sweet spot; lots of OLED/IPS options for gaming and work.', tags: ['gaming', 'productivity'] },
    { size: 27, res: '4K', resolution: '3840 x 2160', ppi: 163, notes: 'Very sharp text; modern high-refresh panels suit AAA and work.', tags: ['gaming', 'productivity'] },
    { size: 27, res: '5K', resolution: '5120 x 2880', ppi: 218, notes: 'Mac/creative favorite; Retina sharpness, typically 60Hz.', tags: ['productivity'] },
    { size: 32, res: 'QHD', resolution: '2560 x 1440', ppi: 93, notes: 'Lower PPI; can look coarse up close, fine if you like large text.', tags: ['gaming', 'productivity'] },
    { size: 32, res: '4K', resolution: '3840 x 2160', ppi: 140, notes: '2025 standout; OLED/mini-LED high refresh and well-rounded.', tags: ['gaming', 'productivity'] },
    { size: 32, res: '8K', resolution: '7680 x 4320', ppi: 275, notes: 'Ultra niche; expensive and demanding, mainly professional use.', tags: ['productivity'] },
    { size: 43, res: '4K', resolution: '3840 x 2160', ppi: 104, notes: 'TV-like immersion; great for consoles/multitask, check office clarity on some OLEDs.', tags: ['gaming', 'productivity'] },
    { size: 48, res: '4K', resolution: '3840 x 2160', ppi: 92, notes: 'Needs 80cm+ desk depth to avoid strain; unmatched immersion for controller gaming.', tags: ['gaming', 'productivity'] },
  ],
  ultrawide: [
    { size: 30, res: 'WFHD', resolution: '2560 x 1080', ppi: 96, notes: 'Stretched 1080p; limited vertical space, mainly entry immersion/sim racing.', tags: ['gaming'] },
    { size: 34, res: 'WQHD', resolution: '3440 x 1440', ppi: 110, notes: 'Mainstream ultrawide; like dual 27" QHD; OLED variants excel for gaming.', tags: ['gaming', 'productivity'] },
    { size: 38, res: 'WQHD+', resolution: '3840 x 1600', ppi: 110, notes: 'More vertical room than 34"; fewer models but balanced experience.', tags: ['gaming', 'productivity'] },
    { size: 45, res: 'WQHD', resolution: '3440 x 1440', ppi: 84, notes: 'Low PPI; text looks coarse; best only for immersive games/movies.', tags: ['gaming'] },
    { size: 45, res: '5K2K', resolution: '5120 x 2160', ppi: 123, notes: 'High-PPI, high-refresh 2025 panels that fix the old 45" softness.', tags: ['gaming', 'productivity'] },
  ],
  superwide: [
    { size: 49, res: 'DFHD', resolution: '3840 x 1080', ppi: 81, notes: 'Two 27" 1080p panels side-by-side; very pixelated, not recommended.', tags: ['gaming'] },
    { size: 49, res: 'DQHD', resolution: '5120 x 1440', ppi: 109, notes: 'Dual QHD feel; great productivity; OLED for gaming, Mini-LED for burn-in safe office work.', tags: ['gaming', 'productivity'] },
    { size: 57, res: 'DUHD', resolution: '7680 x 2160', ppi: 140, notes: 'Dual 4K-class workspace; stellar clarity, needs a GPU with DP 2.1.', tags: ['gaming', 'productivity'] },
  ],
};

/** Pixel density of a common monitor size and resolution, as the monitor calculator lists it (null if not listed). */
export function commonMonitorPpi(size: number, res: string): number | null {
  for (const list of Object.values(monitorDatabase)) {
    const m = list.find((x) => x.size === size && x.res === res);
    if (m) return m.ppi;
  }
  return null;
}

export function calculateMonitorSpecs(distanceCm: number): MonitorResult {
  const idealPPI = Math.round(8732 / distanceCm);
  const comfortThreshold = idealPPI * 0.85;

  const processCategory = (monitors: MonitorSpec[]) => {
    return monitors.map((monitor) => {
      const ppiDiff = Math.abs(monitor.ppi - idealPPI);
      const isRetina = monitor.ppi >= idealPPI;
      const isComfortable = monitor.ppi >= comfortThreshold;
      const isAcceptable = isRetina || isComfortable;

      return {
        ...monitor,
        ppiDiff,
        isAcceptable,
        isBest: isRetina,
        displayName: `${monitor.size}" ${monitor.res} (${monitor.resolution})`,
      };
    });
  };

  return {
    idealPPI,
    categories: {
      standard: {
        name: { en: 'Standard Wide (16:9)', zh: '标准宽屏 (16:9)' },
        monitors: processCategory(monitorDatabase.standard).sort((a, b) => b.ppi - a.ppi),
      },
      ultrawide: {
        name: { en: 'Ultrawide (21:9)', zh: '带鱼屏 (21:9)' },
        monitors: processCategory(monitorDatabase.ultrawide).sort((a, b) => b.ppi - a.ppi),
      },
      superwide: {
        name: { en: 'Super Ultrawide (32:9)', zh: '超级带鱼屏 (32:9)' },
        monitors: processCategory(monitorDatabase.superwide).sort((a, b) => b.ppi - a.ppi),
      },
    },
  };
}

