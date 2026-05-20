import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { tvProducts, arenaVotes } from '@/lib/db/schema';
import { and, eq, inArray, or, sql } from 'drizzle-orm';
import { PKHero } from '@/components/pk/PKHero';
import { PKSpecTable } from '@/components/pk/PKSpecTable';
import { computeAggregate } from '@/lib/arena/aggregate';
import { currentYearMonthUTC } from '@/lib/arena/types';
import type { TVProduct, BuyLink } from '@/types/product';

interface PKPageProps {
  params: Promise<{ matchup: string }>;
}

export const dynamic = 'force-dynamic';

function parseMatchup(slug: string): [string, string] | null {
  const parts = slug.split('-vs-');
  if (parts.length !== 2) return null;
  return [parts[0], parts[1]];
}

export async function generateMetadata({ params }: PKPageProps) {
  const { matchup } = await params;
  const parsed = parseMatchup(matchup);
  if (!parsed) return { title: 'PK · WhatScreenSize' };
  return {
    title: `${parsed[0]} vs ${parsed[1]} · WhatScreenSize`,
    description: `Direct comparison of ${parsed[0]} and ${parsed[1]} — specs, vote ratio, and reasons.`,
  };
}

export default async function PKPage({ params }: PKPageProps) {
  const { matchup } = await params;
  const parsed = parseMatchup(matchup);
  if (!parsed) notFound();

  const [slugA, slugB] = parsed;
  const products = await db
    .select()
    .from(tvProducts)
    .where(or(eq(tvProducts.slug, slugA), eq(tvProducts.slug, slugB)));

  const left = products.find((p) => p.slug === slugA);
  const right = products.find((p) => p.slug === slugB);
  if (!left || !right) notFound();

  // global current-month aggregate restricted to these two TVs at same size
  const yearMonth = currentYearMonthUTC();
  const sameSize = left.size_inches === right.size_inches ? left.size_inches : null;

  let leftPct = 50.0;
  let rightPct = 50.0;
  if (sameSize !== null) {
    const rows = await db
      .select({
        tv_product_id: arenaVotes.tv_product_id,
        votes: sql<number>`count(*)::int`,
      })
      .from(arenaVotes)
      .where(
        and(
          eq(arenaVotes.year_month, yearMonth),
          eq(arenaVotes.size_inches, sameSize),
          inArray(arenaVotes.tv_product_id, [left.id, right.id])
        )
      )
      .groupBy(arenaVotes.tv_product_id);
    const agg = computeAggregate(rows);
    leftPct = agg.find((a) => a.tvProductId === left.id)?.pct ?? 0;
    rightPct = agg.find((a) => a.tvProductId === right.id)?.pct ?? 0;
  }

  // Normalize Drizzle row → TVProduct (same pattern as /tv/[size]/page.tsx)
  const normalize = (p: typeof left): TVProduct => ({
    ...p,
    features: Array.isArray(p.features) ? (p.features as string[]) : [],
    buy_links: Array.isArray(p.buy_links) ? (p.buy_links as BuyLink[]) : [],
    image_url: p.image_url ?? '',
    link: p.link ?? '',
    sort_order: p.sort_order ?? 0,
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
      <PKHero left={normalize(left)} right={normalize(right)} leftPct={leftPct} rightPct={rightPct} />
      <PKSpecTable left={normalize(left)} right={normalize(right)} />
    </div>
  );
}
