import Link from 'next/link';
import { db } from '@/lib/db';
import { arenaVotes, tvProducts } from '@/lib/db/schema';
import { and, eq, sql } from 'drizzle-orm';
import { computeAggregate } from '@/lib/arena/aggregate';
import { currentYearMonthUTC } from '@/lib/arena/types';

interface MonthChampionTileProps {
  sizeInches: number;
  region?: 'zh-CN' | 'en-US';
}

export async function MonthChampionTile({ sizeInches, region = 'zh-CN' }: MonthChampionTileProps) {
  const yearMonth = currentYearMonthUTC();

  // aggregate across all distance buckets for the "headline" champion
  const rows = await db
    .select({
      tv_product_id: arenaVotes.tv_product_id,
      votes: sql<number>`count(*)::int`,
    })
    .from(arenaVotes)
    .where(
      and(
        eq(arenaVotes.year_month, yearMonth),
        eq(arenaVotes.size_inches, sizeInches),
        eq(arenaVotes.region, region)
      )
    )
    .groupBy(arenaVotes.tv_product_id);

  const agg = computeAggregate(rows);
  const top = agg[0];

  if (!top) {
    return (
      <Link href={`/tv/${sizeInches}`} className="bento-card flex flex-col justify-between min-h-[160px]">
        <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-dim)' }}>
          {yearMonth} · {sizeInches}"
        </div>
        <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          擂台开启,投出第一票 →
        </div>
      </Link>
    );
  }

  const product = await db
    .select()
    .from(tvProducts)
    .where(eq(tvProducts.id, top.tvProductId))
    .limit(1);

  if (product.length === 0) {
    return null;
  }

  return (
    <Link href={`/tv/${sizeInches}`} className="bento-card flex flex-col justify-between min-h-[160px]">
      <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-dim)' }}>
        本月 #1 · {sizeInches}"
      </div>
      <div>
        <div className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
          {product[0].brand} {product[0].model}
        </div>
        <div className="text-3xl font-bold gradient-text tabular-nums mt-2">
          {top.pct}%
        </div>
        <div className="text-xs mt-1" style={{ color: 'var(--text-dim)' }}>
          {top.votes.toLocaleString()} 票
        </div>
      </div>
    </Link>
  );
}
