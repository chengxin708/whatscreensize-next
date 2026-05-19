import { notFound } from 'next/navigation';
import { fetchLineup } from '@/lib/arena/lineup';
import { currentYearMonthUTC } from '@/lib/arena/types';
import { db } from '@/lib/db';
import { tvProducts } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { calculateTVSize } from '@/lib/calculators';
import type { TVProduct, BuyLink } from '@/types/product';
import { ArenaClient } from './ArenaClient';

interface ArenaPageProps {
  params: Promise<{ size: string }>;
  searchParams: Promise<{ d?: string }>;
}

const VALID_SIZES = [55, 65, 75, 85, 98] as const;

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: ArenaPageProps) {
  const { size } = await params;
  return {
    title: `Best ${size}" TVs · ${currentYearMonthUTC()} · WhatScreenSize`,
    description: `本月主流 ${size} 英寸电视榜单。投票看群众更选哪台。`,
  };
}

export default async function ArenaPage({ params, searchParams }: ArenaPageProps) {
  const { size: sizeStr } = await params;
  const { d } = await searchParams;
  const size = Number(sizeStr.replace('"', ''));

  if (!VALID_SIZES.includes(size as (typeof VALID_SIZES)[number])) {
    notFound();
  }

  const distanceMeters = d ? Number(d) : 3.0;
  const { best, good } = calculateTVSize(distanceMeters);
  const altSize = size === best ? good : best;

  const region = 'zh-CN'; // TODO: detect from headers / cookie; default for v1
  const { lineup, fallback } = await fetchLineup({
    yearMonth: currentYearMonthUTC(),
    sizeInches: size,
    region,
  });

  if (!lineup) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
          本月 {size}" 榜单生成中
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          AI 正在抓取主流机型。请明日再访。
        </p>
      </div>
    );
  }

  const products = await db
    .select()
    .from(tvProducts)
    .where(inArray(tvProducts.id, lineup.tv_product_ids));

  const normalized: TVProduct[] = products.map((p) => ({
    id: p.id,
    size_inches: p.size_inches,
    brand: p.brand,
    model: p.model,
    panel_type: p.panel_type,
    resolution: p.resolution,
    price_range: p.price_range,
    features: Array.isArray(p.features) ? (p.features as string[]) : [],
    image_url: p.image_url ?? '',
    link: p.link ?? '',
    buy_links: Array.isArray(p.buy_links) ? (p.buy_links as BuyLink[]) : [],
    year: p.year,
    sort_order: p.sort_order ?? 0,
  }));

  const byId = new Map(normalized.map((p) => [p.id, p]));
  const ordered = lineup.tv_product_ids
    .map((id) => byId.get(id))
    .filter((p): p is TVProduct => Boolean(p));

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {fallback && (
        <div
          className="mb-4 px-4 py-2 rounded-lg text-xs"
          style={{
            background: 'rgba(0,212,255,0.08)',
            color: 'var(--accent-cyan)',
            border: '1px solid rgba(0,212,255,0.2)',
          }}
        >
          本月名单生成延迟,先看上月榜
        </div>
      )}
      <ArenaClient
        size={size}
        altSize={altSize}
        distanceMeters={distanceMeters}
        products={ordered}
        region={region}
      />
    </div>
  );
}
