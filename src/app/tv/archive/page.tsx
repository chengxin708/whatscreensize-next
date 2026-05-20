import { db } from '@/lib/db';
import { arenaLineups } from '@/lib/db/schema';
import { sql } from 'drizzle-orm';
import { ArchiveTimeline } from '@/components/archive/ArchiveTimeline';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'TV Arena Archive · WhatScreenSize',
  description: '历月主流 TV 榜单与冠军归档',
};

export default async function ArchiveIndexPage() {
  const months = await db
    .selectDistinct({ ym: arenaLineups.year_month })
    .from(arenaLineups)
    .orderBy(sql`${arenaLineups.year_month} desc`);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
        Arena Archive
      </h1>
      <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
        每月榜单的历史归档 — 看冠军是怎样轮换的
      </p>
      <ArchiveTimeline months={months.map((m) => m.ym)} />
    </div>
  );
}
