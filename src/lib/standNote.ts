import { STANDARD_STAND_IN, consoleBalance } from '@/lib/calculators';
import { formatLength, type Copy, type Lang } from '@/lib/i18n/copy';
import type { UnitType } from '@/types/calculator';

export type NoteTone = 'good' | 'warn' | 'bad';

/** Does this TV look right with the visitor's TV stand, hanging above it or standing on it? */
export function balanceNote(
  t: Copy,
  o: { size: number; tvWidthIn: number; standIn: number | null; place: 'wall' | 'stand'; unit: UnitType; lang: Lang },
): { tone: NoteTone; text: string } {
  const len = (v: number) => formatLength(v, o.unit, o.lang);
  const standIn = o.standIn ?? STANDARD_STAND_IN;
  // "your 60 in TV stand", or "a typical 71 in TV stand" until they give theirs
  const stand = o.standIn != null ? t.stand.yours(len(standIn)) : t.stand.typical(len(standIn));
  const b = consoleBalance(o.tvWidthIn, standIn);
  const tvW = len(o.tvWidthIn);
  switch (b.status) {
    case 'over': {
      const over = len(o.tvWidthIn - standIn);
      const lead = o.place === 'wall' ? t.stand.overWall(o.size, tvW, over, stand, len(b.minStandIn)) : t.stand.over(o.size, tvW, over);
      const tail = b.largest ? ` ${t.stand.largest(b.largest)}` : o.place === 'stand' ? ` ${t.stand.noneFits}` : '';
      return { tone: 'bad', text: lead + tail };
    }
    case 'flush':
      return { tone: 'warn', text: t.stand.flush(o.size, tvW, stand, len(b.minStandIn)) };
    case 'small':
      if (b.smallest && b.smallest > o.size) return { tone: 'warn', text: t.stand.small(o.size, tvW, stand, b.smallest) };
      return { tone: 'good', text: t.stand.balanced(o.size, tvW, stand) };
    default:
      return { tone: 'good', text: t.stand.balanced(o.size, tvW, stand) };
  }
}

/** The same judgement in a few words, for the phone's preview chip and verdict row. */
export function balanceShort(
  t: Copy,
  o: { size: number; tvWidthIn: number; standIn: number | null; unit: UnitType; lang: Lang },
): { tone: NoteTone; text: string } {
  const standIn = o.standIn ?? STANDARD_STAND_IN;
  const b = consoleBalance(o.tvWidthIn, standIn);
  if (b.status === 'over') return { tone: 'bad', text: t.cam.balance.over(formatLength(o.tvWidthIn - standIn, o.unit, o.lang)) };
  if (b.status === 'flush') return { tone: 'warn', text: t.cam.balance.flush };
  if (b.status === 'small' && b.smallest != null && b.smallest > o.size) return { tone: 'warn', text: t.cam.balance.small };
  return { tone: 'good', text: t.cam.balance.balanced(formatLength(standIn, o.unit, o.lang)) };
}

/** One or two words on the same judgement, for the phone preview's corner. */
export function balanceWord(t: Copy, o: { size: number; tvWidthIn: number; standIn: number | null }): { tone: NoteTone; text: string } {
  const b = consoleBalance(o.tvWidthIn, o.standIn ?? STANDARD_STAND_IN);
  if (b.status === 'over') return { tone: 'bad', text: t.cam.balanceWord.over };
  if (b.status === 'flush') return { tone: 'warn', text: t.cam.balanceWord.flush };
  if (b.status === 'small' && b.smallest != null && b.smallest > o.size) return { tone: 'warn', text: t.cam.balanceWord.small };
  return { tone: 'good', text: t.cam.balanceWord.balanced };
}
