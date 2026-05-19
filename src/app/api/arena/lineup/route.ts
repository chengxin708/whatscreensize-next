import { NextResponse } from 'next/server';
import { fetchLineup } from '@/lib/arena/lineup';
import type { Region } from '@/lib/arena/types';
import { currentYearMonthUTC } from '@/lib/arena/types';
import { db } from '@/lib/db';
import { tvProducts } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const size = Number(url.searchParams.get('size'));
  const region = (url.searchParams.get('region') as Region) || 'zh-CN';
  const yearMonth = url.searchParams.get('yearMonth') || currentYearMonthUTC();

  if (!size || ![55, 65, 75, 85, 98].includes(size)) {
    return NextResponse.json({ error: 'invalid size' }, { status: 400 });
  }
  if (region !== 'zh-CN' && region !== 'en-US') {
    return NextResponse.json({ error: 'invalid region' }, { status: 400 });
  }

  const { lineup, fallback } = await fetchLineup({ yearMonth, sizeInches: size, region });
  if (!lineup) {
    return NextResponse.json({ lineup: null, fallback: false, products: [] });
  }

  const products = await db
    .select()
    .from(tvProducts)
    .where(inArray(tvProducts.id, lineup.tv_product_ids));

  // preserve order from lineup.tv_product_ids
  const byId = new Map(products.map((p) => [p.id, p]));
  const ordered = lineup.tv_product_ids.map((id) => byId.get(id)).filter(Boolean);

  return NextResponse.json({
    lineup: { ...lineup, generated_at: undefined },
    fallback,
    products: ordered,
  });
}
