import Link from 'next/link';
import { db } from '@/lib/db';
import { arenaLineups, tvProducts } from '@/lib/db/schema';
import { and, eq, inArray } from 'drizzle-orm';
import { currentYearMonthUTC } from '@/lib/arena/types';

interface TodayDuelTileProps {
  sizeInches: number;
  region?: 'zh-CN' | 'en-US';
}

function pickPair(ids: number[], dateSeed: number): [number, number] | null {
  if (ids.length < 2) return null;
  const a = ids[dateSeed % ids.length];
  let b = ids[(dateSeed + 1) % ids.length];
  if (a === b) b = ids[(dateSeed + 2) % ids.length];
  return [a, b];
}

export async function TodayDuelTile({ sizeInches, region = 'zh-CN' }: TodayDuelTileProps) {
  const yearMonth = currentYearMonthUTC();
  const dayOfYear = Math.floor((Date.now() - Date.UTC(new Date().getUTCFullYear(), 0, 1)) / 86_400_000);

  const [lineup] = await db
    .select()
    .from(arenaLineups)
    .where(
      and(
        eq(arenaLineups.year_month, yearMonth),
        eq(arenaLineups.size_inches, sizeInches),
        eq(arenaLineups.region, region)
      )
    );

  if (!lineup) {
    return (
      <div className="bento-card">
        <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--accent-cyan)' }}>
          Today's Duel
        </div>
        <div className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
          本月榜单生成中…
        </div>
      </div>
    );
  }

  const pair = pickPair(lineup.tv_product_ids, dayOfYear);
  if (!pair) return null;

  const products = await db
    .select()
    .from(tvProducts)
    .where(inArray(tvProducts.id, pair));

  const [a, b] = pair.map((id) => products.find((p) => p.id === id)).filter(Boolean) as typeof products;

  if (!a || !b) return null;

  return (
    <Link
      href={`/tv/pk/${a.slug ?? a.id}-vs-${b.slug ?? b.id}`}
      className="bento-card flex flex-col gap-2 min-h-[160px]"
    >
      <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--accent-cyan)' }}>
        Today's Duel
      </div>
      <div className="flex-1 flex items-center justify-center gap-4">
        <div className="text-center">
          <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {a.brand}
          </div>
          <div className="text-xs" style={{ color: 'var(--text-dim)' }}>
            {a.model}
          </div>
        </div>
        <div className="text-base font-bold" style={{ color: 'var(--accent-orange)' }}>
          VS
        </div>
        <div className="text-center">
          <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {b.brand}
          </div>
          <div className="text-xs" style={{ color: 'var(--text-dim)' }}>
            {b.model}
          </div>
        </div>
      </div>
    </Link>
  );
}
