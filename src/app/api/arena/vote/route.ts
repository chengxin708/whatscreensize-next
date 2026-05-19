import { NextResponse } from 'next/server';
import { castVote } from '@/lib/arena/voting';
import { distanceBucket } from '@/lib/arena/buckets';
import { currentYearMonthUTC, type Region } from '@/lib/arena/types';

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  const sessionId = String(body.sessionId ?? '');
  const sizeInches = Number(body.sizeInches);
  const region = (body.region as Region) || 'zh-CN';
  const distanceMeters = Number(body.distanceMeters);
  const tvProductId = Number(body.tvProductId);

  if (!sessionId || sessionId.length > 64) {
    return NextResponse.json({ error: 'invalid sessionId' }, { status: 400 });
  }
  if (![55, 65, 75, 85, 98].includes(sizeInches)) {
    return NextResponse.json({ error: 'invalid sizeInches' }, { status: 400 });
  }
  if (!(distanceMeters >= 0 && distanceMeters < 30)) {
    return NextResponse.json({ error: 'invalid distance' }, { status: 400 });
  }
  if (!Number.isInteger(tvProductId) || tvProductId <= 0) {
    return NextResponse.json({ error: 'invalid tvProductId' }, { status: 400 });
  }

  await castVote({
    sessionId,
    yearMonth: currentYearMonthUTC(),
    sizeInches,
    region,
    distanceBucket: distanceBucket(distanceMeters),
    tvProductId,
  });

  return NextResponse.json({ ok: true });
}
