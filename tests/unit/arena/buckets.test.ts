import { describe, it, expect } from 'vitest';
import { distanceBucket, type BucketKey } from '@/lib/arena/buckets';

describe('distanceBucket', () => {
  it('returns close for 0-1.5m', () => {
    expect(distanceBucket(0.5)).toBe<BucketKey>('close');
    expect(distanceBucket(1.49)).toBe<BucketKey>('close');
  });
  it('returns near for 1.5-2.5m', () => {
    expect(distanceBucket(1.5)).toBe<BucketKey>('near');
    expect(distanceBucket(2.49)).toBe<BucketKey>('near');
  });
  it('returns typical for 2.5-3.5m', () => {
    expect(distanceBucket(2.5)).toBe<BucketKey>('typical');
    expect(distanceBucket(3.0)).toBe<BucketKey>('typical');
    expect(distanceBucket(3.49)).toBe<BucketKey>('typical');
  });
  it('returns far for 3.5-5m', () => {
    expect(distanceBucket(3.5)).toBe<BucketKey>('far');
    expect(distanceBucket(4.99)).toBe<BucketKey>('far');
  });
  it('returns theater for 5m+', () => {
    expect(distanceBucket(5.0)).toBe<BucketKey>('theater');
    expect(distanceBucket(10)).toBe<BucketKey>('theater');
  });
  it('treats 0 and negative as close', () => {
    expect(distanceBucket(0)).toBe<BucketKey>('close');
    expect(distanceBucket(-1)).toBe<BucketKey>('close');
  });
});
