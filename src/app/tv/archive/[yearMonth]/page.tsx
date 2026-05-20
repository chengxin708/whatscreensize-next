import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { arenaLineups, arenaVotes, tvProducts } from '@/lib/db/schema';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { computeAggregate } from '@/lib/arena/aggregate';

interface MonthArchiveProps {
  params: Promise<{ yearMonth: string }>;
}

export const dynamic = 'force-dynamic';

const YM_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export async function generateMetadata({ params }: MonthArchiveProps) {
  const { yearMonth } = await params;
  return {
    title: `${yearMonth} TV Champions · WhatScreenSize`,
    description: `${yearMonth} 月 主流 TV 各尺寸冠军归档`,
  };
}

export default async function MonthArchivePage({ params }: MonthArchiveProps) {
  const { yearMonth } = await params;
  if (!YM_RE.test(yearMonth)) notFound();

  const lineups = await db
    .select()
    .from(arenaLineups)
    .where(eq(arenaLineups.year_month, yearMonth));

  if (lineups.length === 0) notFound();

  // For each size, compute champion
  const champions = await Promise.all(
    lineups.map(async (lineup) => {
      const rows = await db
        .select({
          tv_product_id: arenaVotes.tv_product_id,
          votes: sql<number>`count(*)::int`,
        })
        .from(arenaVotes)
        .where(
          and(
            eq(arenaVotes.year_month, yearMonth),
            eq(arenaVotes.size_inches, lineup.size_inches),
            inArray(arenaVotes.tv_product_id, lineup.tv_product_ids)
          )
        )
        .groupBy(arenaVotes.tv_product_id);

      const agg = computeAggregate(rows);
      const topId = agg[0]?.tvProductId;
      if (!topId) return { size: lineup.size_inches, product: null, pct: 0 };
      const [product] = await db.select().from(tvProducts).where(eq(tvProducts.id, topId)).limit(1);
      return { size: lineup.size_inches, product: product ?? null, pct: agg[0]?.pct ?? 0 };
    })
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-2 gradient-text">{yearMonth} Champions</h1>
      <p className="text-sm mb-8" style={{ color: 'var(--text-secondary)' }}>
        本月各尺寸的主流冠军
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {champions.map(({ size, product, pct }) => (
          <div key={size} className="bento-card">
            <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--accent-orange)' }}>
              {size}" Champion
            </div>
            {product ? (
              <>
                <div className="text-xl font-bold mt-2" style={{ color: 'var(--text-primary)' }}>
                  {product.brand} {product.model}
                </div>
                <div className="text-3xl font-bold gradient-text tabular-nums mt-2">
                  {pct.toFixed(1)}%
                </div>
              </>
            ) : (
              <div className="text-sm mt-2" style={{ color: 'var(--text-dim)' }}>
                No votes this month
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
