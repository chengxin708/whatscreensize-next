export type BucketKey = 'close' | 'near' | 'typical' | 'far' | 'theater';

export const BUCKETS: Array<{ key: BucketKey; maxMeters: number }> = [
  { key: 'close', maxMeters: 1.5 },
  { key: 'near', maxMeters: 2.5 },
  { key: 'typical', maxMeters: 3.5 },
  { key: 'far', maxMeters: 5.0 },
  { key: 'theater', maxMeters: Infinity },
];

export function distanceBucket(distanceMeters: number): BucketKey {
  for (const { key, maxMeters } of BUCKETS) {
    if (distanceMeters < maxMeters) return key;
  }
  return 'theater';
}
