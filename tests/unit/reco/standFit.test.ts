import { describe, it, expect } from 'vitest';
import { standFit } from '@/lib/reco/standFit';

describe('standFit', () => {
  it('is unknown without measurements', () => {
    expect(standFit(null, 60).status).toBe('unknown');
    expect(standFit({ type: 'feet', spanIn: null, altSpanIn: null, depthIn: null }, 60).status).toBe('unknown');
  });

  it('checks edge feet against the console with a margin at each end', () => {
    const feet = { type: 'feet' as const, spanIn: 50, altSpanIn: null, depthIn: 10 };
    expect(standFit(feet, 60)).toEqual({ status: 'fits', position: 'wide', needIn: 50 });
    expect(standFit(feet, 51).status).toBe('tight');
    expect(standFit(feet, 48)).toEqual({ status: 'no', position: 'wide', needIn: 50 });
  });

  it('lets a center pedestal fit narrow consoles', () => {
    expect(standFit({ type: 'pedestal', spanIn: 20, altSpanIn: null, depthIn: 9 }, 30)).toEqual({
      status: 'fits',
      position: 'center',
      needIn: 20,
    });
  });

  it('falls back to the narrow position of adjustable feet', () => {
    const adj = { type: 'adjustable' as const, spanIn: 56, altSpanIn: 30, depthIn: 12 };
    expect(standFit(adj, 70)).toMatchObject({ status: 'fits', position: 'wide' });
    expect(standFit(adj, 40)).toMatchObject({ status: 'fits', position: 'narrow', needIn: 30 });
    expect(standFit(adj, 29)).toMatchObject({ status: 'no', position: 'narrow' });
  });
});
