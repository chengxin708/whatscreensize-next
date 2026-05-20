import { db } from '../../src/lib/db';
import { tvProducts, arenaLineups } from '../../src/lib/db/schema';
import { currentYearMonthUTC } from '../../src/lib/arena/types';

export async function seedTestArena() {
  // create 3 TVs if not present
  const existing = await db.select().from(tvProducts).limit(3);
  if (existing.length < 3) {
    await db.insert(tvProducts).values([
      { size_inches: 65, brand: 'TestBrandA', model: 'A1', panel_type: 'OLED', resolution: '4K', price_range: '$$$', features: [], year: 2026, slug: 'testbrand-a-65' },
      { size_inches: 65, brand: 'TestBrandB', model: 'B2', panel_type: 'Mini-LED', resolution: '4K', price_range: '$$', features: [], year: 2026, slug: 'testbrand-b-65' },
      { size_inches: 65, brand: 'TestBrandC', model: 'C3', panel_type: 'QLED', resolution: '4K', price_range: '$', features: [], year: 2026, slug: 'testbrand-c-65' },
    ]);
  }
  const ids = (await db.select().from(tvProducts).limit(3)).map((p) => p.id);
  await db.insert(arenaLineups).values({
    year_month: currentYearMonthUTC(),
    size_inches: 65,
    region: 'zh-CN',
    tv_product_ids: ids,
  }).onConflictDoNothing();
}
