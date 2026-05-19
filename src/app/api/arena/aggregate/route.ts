import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { arenaVotes } from '@/lib/db/schema';
import { and, eq, sql } from 'drizzle-orm';
import { computeAggregate } from '@/lib/arena/aggregate';
import { currentYearMonthUTC, type Region } from '@/lib/arena/types';
import { distanceBucket } from '@/lib/arena/buckets';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const size = Number(url.searchParams.get('size'));
  const region = (url.searchParams.get('region') as Region) || 'zh-CN';
  const yearMonth = url.searchParams.get('yearMonth') || currentYearMonthUTC();
  const distanceMeters = Number(url.searchParams.get('distance') ?? 3.0);

  if (![55, 65, 75, 85, 98].includes(size)) {
    return NextResponse.json({ error: 'invalid size' }, { status: 400 });
  }

  const bucket = distanceBucket(distanceMeters);

  const rows = await db
    .select({
      tv_product_id: arenaVotes.tv_product_id,
      votes: sql<number>`count(*)::int`,
    })
    .from(arenaVotes)
    .where(
      and(
        eq(arenaVotes.year_month, yearMonth),
        eq(arenaVotes.size_inches, size),
        eq(arenaVotes.region, region),
        eq(arenaVotes.distance_bucket, bucket)
      )
    )
    .groupBy(arenaVotes.tv_product_id);

  return NextResponse.json({
    yearMonth,
    sizeInches: size,
    region,
    distanceBucket: bucket,
    aggregate: computeAggregate(rows),
  });
}
