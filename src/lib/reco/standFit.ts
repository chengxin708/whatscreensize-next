/**
 * Will a TV's own stand fit on the visitor's media console?
 * Feet near the edges need a wide console; a center pedestal fits almost anything;
 * adjustable feet can often move inward.
 */

export type StandType = 'feet' | 'pedestal' | 'adjustable';

export interface StandInfo {
  type: StandType;
  /** outer span of the feet (wide position), or the pedestal's width, in inches */
  spanIn: number | null;
  /** adjustable feet: outer span in the narrow position */
  altSpanIn: number | null;
  depthIn: number | null;
}

export type FitStatus = 'fits' | 'tight' | 'no' | 'unknown';

export interface StandFitResult {
  status: FitStatus;
  /** which mounting the result assumes */
  position: 'wide' | 'narrow' | 'center' | null;
  /** inches of console the stand needs */
  needIn: number | null;
}

/** room left at each end so the feet don't sit right on the edge */
export const EDGE_MARGIN_IN = 1;

export function standFit(stand: StandInfo | null, consoleIn: number): StandFitResult {
  if (!stand || stand.spanIn == null) return { status: 'unknown', position: null, needIn: null };

  const options: Array<{ position: StandFitResult['position']; needIn: number }> =
    stand.type === 'pedestal'
      ? [{ position: 'center', needIn: stand.spanIn }]
      : stand.type === 'adjustable' && stand.altSpanIn != null
        ? [
            { position: 'wide', needIn: stand.spanIn },
            { position: 'narrow', needIn: stand.altSpanIn },
          ]
        : [{ position: 'wide', needIn: stand.spanIn }];

  // prefer the wide position (steadier) when it fits comfortably
  for (const o of options) {
    if (o.needIn + EDGE_MARGIN_IN * 2 <= consoleIn) return { status: 'fits', ...o };
  }
  for (const o of options) {
    if (o.needIn <= consoleIn) return { status: 'tight', ...o };
  }
  const narrowest = options.reduce((a, b) => (b.needIn < a.needIn ? b : a));
  return { status: 'no', ...narrowest };
}
