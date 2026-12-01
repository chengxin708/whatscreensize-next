import { describe, it, expect } from 'vitest';
import { armFit } from '@/lib/catalog/accessories';

const lx = { minWeightLb: 7, maxWeightLb: 25, maxScreenIn: 34, vesa: ['75x75', '100x100'] };

describe('armFit', () => {
  it('fits a typical 27" monitor', () => {
    expect(armFit(lx, { size: 27, weightLb: 10.4, vesa: '100x100' })).toBe('fits');
  });
  it('flags weight, size and VESA problems', () => {
    expect(armFit(lx, { size: 45, weightLb: 28, vesa: '100x100' })).toBe('too-heavy');
    expect(armFit(lx, { size: 24, weightLb: 5, vesa: '100x100' })).toBe('too-light');
    expect(armFit(lx, { size: 39, weightLb: 20, vesa: '100x100' })).toBe('too-big');
    expect(armFit(lx, { size: 27, weightLb: 10, vesa: '200x100' })).toBe('no-vesa');
    expect(armFit(lx, { size: 27, weightLb: 10, vesa: 'none' })).toBe('no-vesa');
  });
  it('notes when a monitor needs a VESA adapter', () => {
    expect(armFit(lx, { size: 27, weightLb: 12, vesa: 'adapter' })).toBe('adapter');
  });
  it('is unknown without weights', () => {
    expect(armFit(lx, { size: 27, weightLb: null, vesa: '100x100' })).toBe('unknown');
  });
});
