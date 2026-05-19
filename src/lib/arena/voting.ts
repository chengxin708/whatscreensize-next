import { db } from '@/lib/db';
import { arenaVotes } from '@/lib/db/schema';
import type { BucketKey } from './buckets';
import type { Region } from './types';

export interface VoteInput {
  sessionId: string;
  yearMonth: string;
  sizeInches: number;
  region: Region;
  distanceBucket: BucketKey;
  tvProductId: number;
}

export async function castVote(v: VoteInput): Promise<void> {
  await db
    .insert(arenaVotes)
    .values({
      session_id: v.sessionId,
      year_month: v.yearMonth,
      size_inches: v.sizeInches,
      region: v.region,
      distance_bucket: v.distanceBucket,
      tv_product_id: v.tvProductId,
    })
    .onConflictDoUpdate({
      target: [
        arenaVotes.session_id,
        arenaVotes.year_month,
        arenaVotes.size_inches,
        arenaVotes.region,
      ],
      set: {
        tv_product_id: v.tvProductId,
        distance_bucket: v.distanceBucket,
        updated_at: new Date(),
      },
    });
}
