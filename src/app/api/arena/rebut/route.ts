import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { arenaRebuttals } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';
import { distanceBucket } from '@/lib/arena/buckets';
import { currentYearMonthUTC, type Region } from '@/lib/arena/types';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const tvProductId = Number(url.searchParams.get('tvProductId'));
  const region = (url.searchParams.get('region') as Region) || 'zh-CN';
  const yearMonth = url.searchParams.get('yearMonth') || currentYearMonthUTC();
  const distanceMeters = Number(url.searchParams.get('distance') ?? 3.0);

  if (!Number.isInteger(tvProductId) || tvProductId <= 0) {
    return NextResponse.json({ error: 'invalid tvProductId' }, { status: 400 });
  }

  const bucket = distanceBucket(distanceMeters);

  const rows = await db
    .select()
    .from(arenaRebuttals)
    .where(
      and(
        eq(arenaRebuttals.tv_product_id, tvProductId),
        eq(arenaRebuttals.year_month, yearMonth),
        eq(arenaRebuttals.region, region),
        eq(arenaRebuttals.distance_bucket, bucket)
      )
    );

  if (rows.length === 0) {
    return NextResponse.json({
      tvProductId,
      reasons_for: [],
      reasons_against: [],
      fallback: true,
    });
  }

  return NextResponse.json({
    tvProductId,
    reasons_for: rows[0].reasons_for,
    reasons_against: rows[0].reasons_against,
    fallback: false,
  });
}
