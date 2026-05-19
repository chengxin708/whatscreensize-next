# WhatScreenSize V2 — Cinematic Arena Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign WhatScreenSize from a Best/Good size-pick PK calculator into a Cinematic-OLED-styled Bento home with same-size brand "Crowd Rebuttal" voting arenas powered by monthly AI-generated mainstream lists.

**Architecture:** Next.js 16 App Router (RSC-first, client islands for interactivity); new `arena_*` Postgres tables for lineups/rebuttals/votes written by external AI skill; Vercel Runtime Cache (tag-invalidated) over read-heavy aggregation queries; full visual token rewrite (pure black + orange/cyan accent palette, Geist display + Inter body).

**Tech Stack:** Next.js 16, React 19, TypeScript 5.9, Tailwind v4, Drizzle ORM, Postgres, Framer Motion, Vitest + React Testing Library, Playwright, Vercel Runtime Cache.

**Source spec:** `docs/superpowers/specs/2026-05-19-whatscreensize-v2-design.md`

---

## File Structure

### New files
```
drizzle/migrations/0001_arena_tables.sql
src/lib/arena/buckets.ts                          ← distance bucketing
src/lib/arena/aggregate.ts                        ← vote aggregation
src/lib/arena/voting.ts                           ← UPSERT logic
src/lib/arena/lineup.ts                           ← lineup fetching (with fallback)
src/lib/arena/types.ts                            ← shared types
src/lib/design/motion.ts                          ← framer-motion variants
src/app/api/arena/lineup/route.ts                 ← GET lineup
src/app/api/arena/vote/route.ts                   ← POST vote (UPSERT)
src/app/api/arena/aggregate/route.ts              ← GET aggregate
src/app/api/arena/rebut/route.ts                  ← GET rebut data
src/app/tv/[size]/page.tsx                        ← Arena RSC
src/app/tv/[size]/ArenaClient.tsx                 ← interactivity island
src/app/tv/pk/[matchup]/page.tsx                  ← 1v1 page
src/app/tv/archive/page.tsx                       ← archive index
src/app/tv/archive/[yearMonth]/page.tsx           ← archive month
src/components/bento/BentoGrid.tsx
src/components/bento/CalculatorTile.tsx
src/components/bento/TodayDuelTile.tsx
src/components/bento/MonthChampionTile.tsx
src/components/bento/CategoryShelf.tsx
src/components/arena/ArenaCard.tsx
src/components/arena/StickyCalcBar.tsx
src/components/arena/RebutPanel.tsx
src/components/arena/ReasonCard.tsx
src/components/pk/PKHero.tsx
src/components/pk/PKSpecTable.tsx
src/components/archive/ArchiveTimeline.tsx
vitest.config.ts
playwright.config.ts
tests/unit/arena/buckets.test.ts
tests/unit/arena/aggregate.test.ts
tests/unit/arena/voting.test.ts
tests/e2e/arena-flow.spec.ts
```

### Modified files
```
package.json                                       ← add test scripts + deps
src/lib/db/schema.ts                              ← + arena_lineups, arena_rebuttals, arena_votes; alter tv_products
src/lib/i18n/translations.ts                      ← + arena keys
src/app/globals.css                               ← Cinematic OLED token rewrite
src/app/page.tsx                                  ← replace with Bento home
src/app/layout.tsx                                ← minor (fonts, metadata)
src/app/tv/page.tsx                               ← redirect to /tv/{recommended size}
src/components/layout/Navbar.tsx                  ← restyle, add Archive link
src/components/layout/BackgroundGradients.tsx     ← remove or tune for black bg
src/components/layout/LayoutShell.tsx             ← align with new bg
```

### Deleted files
```
src/components/home/HeroSection.tsx
src/components/home/FeatureCards.tsx
src/components/tv/TVResultCards.tsx               ← old Best/Good PK
```

---

## Phase 0 · Foundation

### Task 0.1: Add testing infrastructure (Vitest + React Testing Library + Playwright)

**Files:**
- Modify: `package.json`
- Create: `vitest.config.ts`
- Create: `playwright.config.ts`
- Create: `tests/setup.ts`

- [ ] **Step 0.1.1: Install test dependencies**

Run:
```bash
npm install --save-dev vitest @vitest/ui @vitejs/plugin-react jsdom \
  @testing-library/react @testing-library/jest-dom @testing-library/user-event \
  @playwright/test
npx playwright install chromium
```

- [ ] **Step 0.1.2: Add test scripts to package.json**

Add to `scripts` in `package.json`:
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest",
    "test:run": "vitest run",
    "test:e2e": "playwright test"
  }
}
```

- [ ] **Step 0.1.3: Create vitest config**

Create `vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    globals: true,
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
});
```

- [ ] **Step 0.1.4: Create test setup file**

Create `tests/setup.ts`:
```ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 0.1.5: Create playwright config**

Create `playwright.config.ts`:
```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['iPhone 14'] } },
  ],
});
```

- [ ] **Step 0.1.6: Sanity smoke test**

Create `tests/unit/smoke.test.ts`:
```ts
import { describe, it, expect } from 'vitest';

describe('vitest setup', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2);
  });
});
```

Run: `npm run test:run`
Expected: 1 test pass.

- [ ] **Step 0.1.7: Commit**

```bash
git add package.json package-lock.json vitest.config.ts playwright.config.ts tests/setup.ts tests/unit/smoke.test.ts
git commit -m "chore: add vitest + playwright test infrastructure"
```

---

### Task 0.2: Database schema — add arena tables, alter tv_products

**Files:**
- Modify: `src/lib/db/schema.ts`
- Create: `drizzle/migrations/0001_arena_tables.sql` (will be auto-generated)

- [ ] **Step 0.2.1: Add arena tables to Drizzle schema**

Append to `src/lib/db/schema.ts`:
```ts
// Arena lineups — monthly mainstream list per (size, region)
export const arenaLineups = pgTable(
  'arena_lineups',
  {
    id: serial('id').primaryKey(),
    year_month: varchar('year_month', { length: 7 }).notNull(),
    size_inches: integer('size_inches').notNull(),
    region: varchar('region', { length: 10 }).notNull(),
    tv_product_ids: integer('tv_product_ids').array().notNull(),
    generated_at: timestamp('generated_at').defaultNow(),
  },
  (table) => [
    uniqueIndex('uniq_lineup').on(table.year_month, table.size_inches, table.region),
  ]
);

// Arena rebuttals — AI-generated reasons per (TV, month, region, distance bucket)
export const arenaRebuttals = pgTable(
  'arena_rebuttals',
  {
    id: serial('id').primaryKey(),
    tv_product_id: integer('tv_product_id').notNull().references(() => tvProducts.id),
    year_month: varchar('year_month', { length: 7 }).notNull(),
    region: varchar('region', { length: 10 }).notNull(),
    distance_bucket: varchar('distance_bucket', { length: 20 }).notNull(),
    reasons_for: jsonb('reasons_for').notNull(),
    reasons_against: jsonb('reasons_against').notNull(),
    generated_at: timestamp('generated_at').defaultNow(),
  },
  (table) => [
    uniqueIndex('uniq_rebut').on(
      table.tv_product_id, table.year_month, table.region, table.distance_bucket
    ),
  ]
);

// Arena votes — one row per (session, year_month, size, region), UPSERT on revote
export const arenaVotes = pgTable(
  'arena_votes',
  {
    id: serial('id').primaryKey(),
    session_id: varchar('session_id', { length: 64 }).notNull(),
    year_month: varchar('year_month', { length: 7 }).notNull(),
    size_inches: integer('size_inches').notNull(),
    region: varchar('region', { length: 10 }).notNull(),
    distance_bucket: varchar('distance_bucket', { length: 20 }).notNull(),
    tv_product_id: integer('tv_product_id').notNull().references(() => tvProducts.id),
    created_at: timestamp('created_at').defaultNow(),
    updated_at: timestamp('updated_at').defaultNow(),
  },
  (table) => [
    uniqueIndex('uniq_vote_session').on(
      table.session_id, table.year_month, table.size_inches, table.region
    ),
    index('idx_arena_votes_aggregate').on(
      table.year_month, table.size_inches, table.region, table.distance_bucket, table.tv_product_id
    ),
  ]
);
```

- [ ] **Step 0.2.2: Add tv_products column extensions**

In `src/lib/db/schema.ts`, find the `tvProducts` table and add new columns:
```ts
export const tvProducts = pgTable(
  'tv_products',
  {
    // ... existing columns ...
    slug: varchar('slug', { length: 100 }).unique(),
    review_sources: jsonb('review_sources'),
    spec_summary: jsonb('spec_summary'),
    active_in_regions: varchar('active_in_regions', { length: 10 }).array(),
  },
  // ... existing index ...
);
```

- [ ] **Step 0.2.3: Generate migration**

Run: `npx drizzle-kit generate`
Expected: a new file in `drizzle/migrations/` named like `0001_*.sql`.

- [ ] **Step 0.2.4: Inspect migration**

Read `drizzle/migrations/0001_*.sql` to confirm it has:
- `CREATE TABLE "arena_lineups"`
- `CREATE TABLE "arena_rebuttals"`
- `CREATE TABLE "arena_votes"`
- `ALTER TABLE "tv_products" ADD COLUMN "slug"` (and 3 others)
- Indexes and unique constraints

- [ ] **Step 0.2.5: Apply migration to dev DB**

Run: `npx drizzle-kit migrate`
Expected: "Migrations applied" or similar success message.

- [ ] **Step 0.2.6: Commit**

```bash
git add src/lib/db/schema.ts drizzle/migrations/
git commit -m "feat(db): add arena_lineups, arena_rebuttals, arena_votes tables"
```

---

### Task 0.3: Distance bucketing helper

**Files:**
- Create: `src/lib/arena/buckets.ts`
- Create: `tests/unit/arena/buckets.test.ts`

- [ ] **Step 0.3.1: Write failing test**

Create `tests/unit/arena/buckets.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { distanceBucket, type BucketKey } from '@/lib/arena/buckets';

describe('distanceBucket', () => {
  it('returns close for 0-1.5m', () => {
    expect(distanceBucket(0.5)).toBe<BucketKey>('close');
    expect(distanceBucket(1.49)).toBe<BucketKey>('close');
  });
  it('returns near for 1.5-2.5m', () => {
    expect(distanceBucket(1.5)).toBe<BucketKey>('near');
    expect(distanceBucket(2.49)).toBe<BucketKey>('near');
  });
  it('returns typical for 2.5-3.5m', () => {
    expect(distanceBucket(2.5)).toBe<BucketKey>('typical');
    expect(distanceBucket(3.0)).toBe<BucketKey>('typical');
    expect(distanceBucket(3.49)).toBe<BucketKey>('typical');
  });
  it('returns far for 3.5-5m', () => {
    expect(distanceBucket(3.5)).toBe<BucketKey>('far');
    expect(distanceBucket(4.99)).toBe<BucketKey>('far');
  });
  it('returns theater for 5m+', () => {
    expect(distanceBucket(5.0)).toBe<BucketKey>('theater');
    expect(distanceBucket(10)).toBe<BucketKey>('theater');
  });
  it('treats 0 and negative as close', () => {
    expect(distanceBucket(0)).toBe<BucketKey>('close');
    expect(distanceBucket(-1)).toBe<BucketKey>('close');
  });
});
```

- [ ] **Step 0.3.2: Run to confirm failure**

Run: `npm run test:run -- buckets`
Expected: FAIL — `Cannot find module '@/lib/arena/buckets'`.

- [ ] **Step 0.3.3: Implement bucketing**

Create `src/lib/arena/buckets.ts`:
```ts
export type BucketKey = 'close' | 'near' | 'typical' | 'far' | 'theater';

export const BUCKETS: Array<{ key: BucketKey; maxMeters: number }> = [
  { key: 'close', maxMeters: 1.5 },
  { key: 'near', maxMeters: 2.5 },
  { key: 'typical', maxMeters: 3.5 },
  { key: 'far', maxMeters: 5.0 },
  { key: 'theater', maxMeters: Infinity },
];

export function distanceBucket(distanceMeters: number): BucketKey {
  for (const { key, maxMeters } of BUCKETS) {
    if (distanceMeters < maxMeters) return key;
  }
  return 'theater';
}
```

- [ ] **Step 0.3.4: Confirm test passes**

Run: `npm run test:run -- buckets`
Expected: PASS (6 tests).

- [ ] **Step 0.3.5: Commit**

```bash
git add src/lib/arena/buckets.ts tests/unit/arena/buckets.test.ts
git commit -m "feat(arena): add distance bucketing helper"
```

---

### Task 0.4: Cinematic OLED design token rewrite

**Files:**
- Modify: `src/app/globals.css`

- [ ] **Step 0.4.1: Replace token block**

Open `src/app/globals.css` and replace the `@theme`, `:root`, and `[data-theme="light"]` blocks with the Cinematic OLED tokens.

Replace from `@import "tailwindcss";` through (and including) the `[data-theme="light"]` block with:

```css
@import "tailwindcss";

@theme {
  --font-heading: "Geist", "Inter", system-ui, sans-serif;
  --font-body: "Inter", system-ui, sans-serif;
  --font-mono: "Geist Mono", ui-monospace, monospace;

  --color-accent: #ff6b35;
  --color-accent-amber: #ffb347;
  --color-accent-cyan: #00d4ff;
}

:root {
  --bg-base: #000000;
  --bg-card: #0a0a0a;
  --bg-card-hover: #131313;
  --border: #1f1f1f;
  --border-glow: rgba(255, 107, 53, 0.4);

  --text-primary: #ffffff;
  --text-secondary: #b3b3b3;
  --text-dim: #666666;

  --accent-orange: #ff6b35;
  --accent-amber: #ffb347;
  --accent-cyan: #00d4ff;

  --gradient-hero: linear-gradient(135deg, #ff6b35 0%, #ffb347 100%);
  --gradient-num: linear-gradient(90deg, #ff6b35, #ffb347);
  --glow-warm: 0 0 30px rgba(255, 107, 53, 0.15);
  --glow-cool: 0 0 20px rgba(0, 212, 255, 0.25);
}

/* Light theme deprecated for v2; keep selector to avoid hydration mismatch */
[data-theme="light"] {
  /* same as dark — v2 is OLED-first */
}
```

- [ ] **Step 0.4.2: Replace body styling**

Find the `body` block in `globals.css` and replace with:
```css
body {
  background-color: var(--bg-base);
  color: var(--text-primary);
  font-family: var(--font-body);
  min-height: 100vh;
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
}

h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-heading);
  letter-spacing: -0.02em;
}
```

- [ ] **Step 0.4.3: Replace .glass-panel utility with .bento-card**

Find `.glass`, `.glass-panel` blocks in `globals.css` and replace with:
```css
.bento-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 18px;
  transition: background 0.2s ease, transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.bento-card.glow {
  background: linear-gradient(135deg, var(--bg-card), rgba(255, 107, 53, 0.04));
  border-color: var(--border-glow);
  box-shadow: var(--glow-warm);
}

.bento-card:hover {
  background: var(--bg-card-hover);
}

.gradient-text {
  background: var(--gradient-num);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  color: transparent;
}
```

- [ ] **Step 0.4.4: Remove deprecated background gradients block**

Find `.bg-gradient-1`, `.bg-gradient-2` blocks and **delete them**. We don't want soft purple bleeds on pure black anymore.

- [ ] **Step 0.4.5: Update range slider colors**

Find `input[type="range"]` blocks and update so the thumb uses `--accent-orange` instead of `--color-primary`:
```css
input[type="range"] {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 4px;
  border-radius: 2px;
  outline: none;
  background: linear-gradient(
    to right,
    var(--accent-orange) 0%,
    var(--accent-orange) var(--range-progress, 0%),
    rgba(255, 255, 255, 0.1) var(--range-progress, 0%),
    rgba(255, 255, 255, 0.1) 100%
  );
}

input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  margin-top: -7px;
  background: var(--text-primary);
  border: 2px solid var(--accent-orange);
  border-radius: 50%;
  cursor: pointer;
}
input[type="range"]::-moz-range-thumb {
  width: 18px;
  height: 18px;
  background: var(--text-primary);
  border: 2px solid var(--accent-orange);
  border-radius: 50%;
  cursor: pointer;
}
```

- [ ] **Step 0.4.6: Commit**

```bash
git add src/app/globals.css
git commit -m "style: replace glassmorphism with Cinematic OLED token system"
```

---

### Task 0.5: Add motion variants module

**Files:**
- Create: `src/lib/design/motion.ts`

- [ ] **Step 0.5.1: Create shared motion variants**

Create `src/lib/design/motion.ts`:
```ts
import type { Variants, Transition } from 'framer-motion';

export const EASE_OUT: Transition = {
  duration: 0.4,
  ease: [0.16, 1, 0.3, 1],
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: EASE_OUT },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: EASE_OUT },
};

export const slideDown: Variants = {
  hidden: { height: 0, opacity: 0 },
  visible: { height: 'auto', opacity: 1, transition: EASE_OUT },
};

export const pulseDot: Variants = {
  animate: {
    scale: [1, 1.3, 1],
    opacity: [1, 0.6, 1],
    transition: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' },
  },
};
```

- [ ] **Step 0.5.2: Commit**

```bash
git add src/lib/design/motion.ts
git commit -m "feat(design): add shared framer-motion variants"
```

---

## Phase 1 · Arena data layer (types + helpers + API routes)

### Task 1.1: Shared types

**Files:**
- Create: `src/lib/arena/types.ts`

- [ ] **Step 1.1.1: Define types**

Create `src/lib/arena/types.ts`:
```ts
import type { BucketKey } from './buckets';

export type Region = 'zh-CN' | 'en-US';

export interface ArenaContext {
  yearMonth: string;       // 'YYYY-MM' UTC
  sizeInches: number;
  region: Region;
  distanceBucket: BucketKey;
}

export interface VoteAggregateRow {
  tvProductId: number;
  votes: number;
  pct: number; // 0..100, one decimal
}

export interface RebutReason {
  icon: string;        // emoji or icon key
  headline: string;
  mention_count: number;
  sources?: string[];
}

export interface RebuttalPayload {
  tvProductId: number;
  reasons_for: RebutReason[];
  reasons_against: RebutReason[];
}

export function currentYearMonthUTC(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}
```

- [ ] **Step 1.1.2: Commit**

```bash
git add src/lib/arena/types.ts
git commit -m "feat(arena): add shared types"
```

---

### Task 1.2: Lineup fetching with fallback

**Files:**
- Create: `src/lib/arena/lineup.ts`

- [ ] **Step 1.2.1: Write failing test**

Create `tests/unit/arena/lineup.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchLineup } from '@/lib/arena/lineup';

const mockSelect = vi.fn();
vi.mock('@/lib/db', () => ({
  db: { select: () => ({ from: () => ({ where: () => mockSelect() }) }) },
}));

describe('fetchLineup', () => {
  beforeEach(() => mockSelect.mockReset());

  it('returns current month lineup when present', async () => {
    mockSelect.mockResolvedValueOnce([{
      year_month: '2026-05',
      size_inches: 65,
      region: 'zh-CN',
      tv_product_ids: [1, 2, 3],
    }]);
    const r = await fetchLineup({ yearMonth: '2026-05', sizeInches: 65, region: 'zh-CN' });
    expect(r.lineup?.tv_product_ids).toEqual([1, 2, 3]);
    expect(r.fallback).toBe(false);
  });

  it('falls back to previous month when current is missing', async () => {
    mockSelect
      .mockResolvedValueOnce([])  // current missing
      .mockResolvedValueOnce([{   // previous found
        year_month: '2026-04',
        size_inches: 65,
        region: 'zh-CN',
        tv_product_ids: [10, 11],
      }]);
    const r = await fetchLineup({ yearMonth: '2026-05', sizeInches: 65, region: 'zh-CN' });
    expect(r.fallback).toBe(true);
    expect(r.lineup?.tv_product_ids).toEqual([10, 11]);
  });

  it('returns null lineup when neither current nor previous exists', async () => {
    mockSelect.mockResolvedValue([]);
    const r = await fetchLineup({ yearMonth: '2026-05', sizeInches: 65, region: 'zh-CN' });
    expect(r.lineup).toBeNull();
  });
});
```

- [ ] **Step 1.2.2: Run to confirm failure**

Run: `npm run test:run -- lineup`
Expected: FAIL.

- [ ] **Step 1.2.3: Implement fetchLineup**

Create `src/lib/arena/lineup.ts`:
```ts
import { db } from '@/lib/db';
import { arenaLineups } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';
import type { Region } from './types';

export interface LineupRow {
  year_month: string;
  size_inches: number;
  region: Region;
  tv_product_ids: number[];
}

export interface LineupResult {
  lineup: LineupRow | null;
  fallback: boolean;
}

function previousYearMonth(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export async function fetchLineup(opts: {
  yearMonth: string;
  sizeInches: number;
  region: Region;
}): Promise<LineupResult> {
  const current = (await db
    .select()
    .from(arenaLineups)
    .where(
      and(
        eq(arenaLineups.year_month, opts.yearMonth),
        eq(arenaLineups.size_inches, opts.sizeInches),
        eq(arenaLineups.region, opts.region)
      )
    )) as LineupRow[];

  if (current.length > 0) return { lineup: current[0], fallback: false };

  const prev = (await db
    .select()
    .from(arenaLineups)
    .where(
      and(
        eq(arenaLineups.year_month, previousYearMonth(opts.yearMonth)),
        eq(arenaLineups.size_inches, opts.sizeInches),
        eq(arenaLineups.region, opts.region)
      )
    )) as LineupRow[];

  if (prev.length > 0) return { lineup: prev[0], fallback: true };
  return { lineup: null, fallback: false };
}
```

- [ ] **Step 1.2.4: Verify tests pass**

Run: `npm run test:run -- lineup`
Expected: PASS (3 tests).

- [ ] **Step 1.2.5: Commit**

```bash
git add src/lib/arena/lineup.ts tests/unit/arena/lineup.test.ts
git commit -m "feat(arena): lineup fetching with fallback to previous month"
```

---

### Task 1.3: Vote aggregation

**Files:**
- Create: `src/lib/arena/aggregate.ts`
- Create: `tests/unit/arena/aggregate.test.ts`

- [ ] **Step 1.3.1: Write failing test**

Create `tests/unit/arena/aggregate.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { computeAggregate } from '@/lib/arena/aggregate';

describe('computeAggregate', () => {
  it('computes percentages from raw counts', () => {
    const rows = [
      { tv_product_id: 1, votes: 30 },
      { tv_product_id: 2, votes: 50 },
      { tv_product_id: 3, votes: 20 },
    ];
    const out = computeAggregate(rows);
    expect(out).toEqual([
      { tvProductId: 2, votes: 50, pct: 50.0 },
      { tvProductId: 1, votes: 30, pct: 30.0 },
      { tvProductId: 3, votes: 20, pct: 20.0 },
    ]);
  });
  it('handles empty', () => {
    expect(computeAggregate([])).toEqual([]);
  });
  it('handles single', () => {
    expect(computeAggregate([{ tv_product_id: 1, votes: 5 }])).toEqual([
      { tvProductId: 1, votes: 5, pct: 100.0 },
    ]);
  });
  it('rounds to one decimal', () => {
    const rows = [
      { tv_product_id: 1, votes: 1 },
      { tv_product_id: 2, votes: 2 },
    ];
    const out = computeAggregate(rows);
    expect(out[0]).toMatchObject({ tvProductId: 2, pct: 66.7 });
    expect(out[1]).toMatchObject({ tvProductId: 1, pct: 33.3 });
  });
});
```

- [ ] **Step 1.3.2: Run to confirm failure**

Run: `npm run test:run -- aggregate`
Expected: FAIL.

- [ ] **Step 1.3.3: Implement**

Create `src/lib/arena/aggregate.ts`:
```ts
import type { VoteAggregateRow } from './types';

export interface RawVoteCount {
  tv_product_id: number;
  votes: number;
}

export function computeAggregate(rows: RawVoteCount[]): VoteAggregateRow[] {
  const total = rows.reduce((sum, r) => sum + r.votes, 0);
  if (total === 0) return [];
  return rows
    .map((r) => ({
      tvProductId: r.tv_product_id,
      votes: r.votes,
      pct: Math.round((r.votes / total) * 1000) / 10,
    }))
    .sort((a, b) => b.votes - a.votes);
}
```

- [ ] **Step 1.3.4: Verify**

Run: `npm run test:run -- aggregate`
Expected: PASS (4 tests).

- [ ] **Step 1.3.5: Commit**

```bash
git add src/lib/arena/aggregate.ts tests/unit/arena/aggregate.test.ts
git commit -m "feat(arena): vote aggregation helper"
```

---

### Task 1.4: Vote UPSERT logic

**Files:**
- Create: `src/lib/arena/voting.ts`
- Create: `tests/unit/arena/voting.test.ts`

- [ ] **Step 1.4.1: Write failing test**

Create `tests/unit/arena/voting.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { castVote } from '@/lib/arena/voting';

const mockInsert = vi.fn();
const mockOnConflict = vi.fn();

vi.mock('@/lib/db', () => ({
  db: {
    insert: () => ({ values: () => ({ onConflictDoUpdate: mockOnConflict }) }),
  },
}));

describe('castVote', () => {
  beforeEach(() => {
    mockInsert.mockReset();
    mockOnConflict.mockReset();
  });

  it('UPSERTs a vote', async () => {
    mockOnConflict.mockResolvedValueOnce(undefined);
    await castVote({
      sessionId: 'sess-1',
      yearMonth: '2026-05',
      sizeInches: 65,
      region: 'zh-CN',
      distanceBucket: 'typical',
      tvProductId: 7,
    });
    expect(mockOnConflict).toHaveBeenCalledOnce();
    const arg = mockOnConflict.mock.calls[0][0];
    expect(arg.target).toBeDefined();
    expect(arg.set.tv_product_id).toBe(7);
  });
});
```

- [ ] **Step 1.4.2: Run to confirm failure**

Run: `npm run test:run -- voting`
Expected: FAIL.

- [ ] **Step 1.4.3: Implement**

Create `src/lib/arena/voting.ts`:
```ts
import { db } from '@/lib/db';
import { arenaVotes } from '@/lib/db/schema';
import type { BucketKey } from './buckets';
import type { Region } from './types';

export interface VoteInput {
  sessionId: string;
  yearMonth: string;
  sizeInches: number;
  region: Region;
  distanceBucket: BucketKey;
  tvProductId: number;
}

export async function castVote(v: VoteInput): Promise<void> {
  await db
    .insert(arenaVotes)
    .values({
      session_id: v.sessionId,
      year_month: v.yearMonth,
      size_inches: v.sizeInches,
      region: v.region,
      distance_bucket: v.distanceBucket,
      tv_product_id: v.tvProductId,
    })
    .onConflictDoUpdate({
      target: [
        arenaVotes.session_id,
        arenaVotes.year_month,
        arenaVotes.size_inches,
        arenaVotes.region,
      ],
      set: {
        tv_product_id: v.tvProductId,
        distance_bucket: v.distanceBucket,
        updated_at: new Date(),
      },
    });
}
```

- [ ] **Step 1.4.4: Verify**

Run: `npm run test:run -- voting`
Expected: PASS.

- [ ] **Step 1.4.5: Commit**

```bash
git add src/lib/arena/voting.ts tests/unit/arena/voting.test.ts
git commit -m "feat(arena): vote UPSERT logic"
```

---

### Task 1.5: API route — GET /api/arena/lineup

**Files:**
- Create: `src/app/api/arena/lineup/route.ts`

- [ ] **Step 1.5.1: Implement route**

Create `src/app/api/arena/lineup/route.ts`:
```ts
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
```

- [ ] **Step 1.5.2: Manual smoke test**

Run: `npm run dev` (in a separate terminal if needed)
Curl: `curl 'http://localhost:3000/api/arena/lineup?size=65&region=zh-CN&yearMonth=2026-05'`
Expected: JSON response with `lineup: null` (no seed data yet) — but **not** a 500.

- [ ] **Step 1.5.3: Commit**

```bash
git add src/app/api/arena/lineup/route.ts
git commit -m "feat(api): GET /api/arena/lineup"
```

---

### Task 1.6: API route — POST /api/arena/vote

**Files:**
- Create: `src/app/api/arena/vote/route.ts`

- [ ] **Step 1.6.1: Implement route**

Create `src/app/api/arena/vote/route.ts`:
```ts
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
```

- [ ] **Step 1.6.2: Commit**

```bash
git add src/app/api/arena/vote/route.ts
git commit -m "feat(api): POST /api/arena/vote"
```

---

### Task 1.7: API route — GET /api/arena/aggregate

**Files:**
- Create: `src/app/api/arena/aggregate/route.ts`

- [ ] **Step 1.7.1: Implement route**

Create `src/app/api/arena/aggregate/route.ts`:
```ts
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { arenaVotes } from '@/lib/db/schema';
import { and, eq, sql } from 'drizzle-orm';
import { computeAggregate } from '@/lib/arena/aggregate';
import { currentYearMonthUTC, type Region } from '@/lib/arena/types';
import { distanceBucket } from '@/lib/arena/buckets';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const size = Number(url.searchParams.get('size'));
  const region = (url.searchParams.get('region') as Region) || 'zh-CN';
  const yearMonth = url.searchParams.get('yearMonth') || currentYearMonthUTC();
  const distanceMeters = Number(url.searchParams.get('distance') ?? 3.0);

  if (![55, 65, 75, 85, 98].includes(size)) {
    return NextResponse.json({ error: 'invalid size' }, { status: 400 });
  }

  const bucket = distanceBucket(distanceMeters);

  const rows = await db
    .select({
      tv_product_id: arenaVotes.tv_product_id,
      votes: sql<number>`count(*)::int`,
    })
    .from(arenaVotes)
    .where(
      and(
        eq(arenaVotes.year_month, yearMonth),
        eq(arenaVotes.size_inches, size),
        eq(arenaVotes.region, region),
        eq(arenaVotes.distance_bucket, bucket)
      )
    )
    .groupBy(arenaVotes.tv_product_id);

  return NextResponse.json({
    yearMonth,
    sizeInches: size,
    region,
    distanceBucket: bucket,
    aggregate: computeAggregate(rows),
  });
}
```

- [ ] **Step 1.7.2: Commit**

```bash
git add src/app/api/arena/aggregate/route.ts
git commit -m "feat(api): GET /api/arena/aggregate"
```

---

### Task 1.8: API route — GET /api/arena/rebut

**Files:**
- Create: `src/app/api/arena/rebut/route.ts`

- [ ] **Step 1.8.1: Implement route**

Create `src/app/api/arena/rebut/route.ts`:
```ts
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
```

- [ ] **Step 1.8.2: Commit**

```bash
git add src/app/api/arena/rebut/route.ts
git commit -m "feat(api): GET /api/arena/rebut"
```

---

## Phase 2 · Bento home page

### Task 2.1: BentoGrid layout component

**Files:**
- Create: `src/components/bento/BentoGrid.tsx`

- [ ] **Step 2.1.1: Implement**

Create `src/components/bento/BentoGrid.tsx`:
```tsx
import type { ReactNode } from 'react';

interface BentoGridProps {
  children: ReactNode;
}

export function BentoGrid({ children }: BentoGridProps) {
  return (
    <div
      className="grid gap-4 max-w-6xl mx-auto px-4 py-8"
      style={{
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
      }}
    >
      {children}
    </div>
  );
}
```

- [ ] **Step 2.1.2: Commit**

```bash
git add src/components/bento/BentoGrid.tsx
git commit -m "feat(bento): BentoGrid layout"
```

---

### Task 2.2: CalculatorTile

**Files:**
- Create: `src/components/bento/CalculatorTile.tsx`

- [ ] **Step 2.2.1: Implement**

Create `src/components/bento/CalculatorTile.tsx`:
```tsx
'use client';

import { useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { calculateTVSize } from '@/lib/calculators';
import { AdjustButton } from '@/components/shared/AdjustButton';
import { RangeSlider } from '@/components/shared/RangeSlider';
import { useTranslation } from '@/lib/i18n/useTranslation';
import { fadeUp } from '@/lib/design/motion';
import type { UnitType } from '@/types/calculator';

export function CalculatorTile() {
  const { t } = useTranslation();
  const [unit, setUnit] = useState<UnitType>('imperial');
  const [value, setValue] = useState(98); // inches when imperial, cm when metric

  const min = unit === 'imperial' ? 36 : 91;
  const max = unit === 'imperial' ? 240 : 610;

  const handleUnit = useCallback(
    (next: UnitType) => {
      if (next === unit) return;
      setValue(next === 'metric' ? Math.round(value * 2.54) : Math.round(value / 2.54));
      setUnit(next);
    },
    [unit, value]
  );

  const distanceMeters = useMemo(
    () => (unit === 'imperial' ? (value * 2.54) / 100 : value / 100),
    [unit, value]
  );

  const result = useMemo(() => calculateTVSize(distanceMeters), [distanceMeters]);

  const displayValue = useMemo(() => {
    if (unit === 'imperial') {
      const ft = Math.floor(value / 12);
      const inch = value % 12;
      return inch > 0 ? `${ft} ft ${inch} in` : `${ft} ft`;
    }
    return `${value} cm`;
  }, [unit, value]);

  return (
    <motion.div
      className="bento-card glow col-span-1 md:col-span-2"
      variants={fadeUp}
      initial="hidden"
      animate="visible"
    >
      <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--accent-orange)' }}>
        {t.labelDistance}
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div>
          <div className="text-5xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {displayValue}
          </div>
          <div className="text-sm mt-1" style={{ color: 'var(--text-dim)' }}>
            → Best <span className="gradient-text font-bold">{result.best}"</span>
            <span className="mx-2">·</span>
            Good {result.good}"
          </div>
        </div>

        <div
          className="flex rounded-full overflow-hidden text-xs"
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)' }}
        >
          <button
            onClick={() => handleUnit('imperial')}
            className="px-3 py-1.5 cursor-pointer"
            style={{
              background: unit === 'imperial' ? 'var(--accent-orange)' : 'transparent',
              color: unit === 'imperial' ? '#000' : 'var(--text-secondary)',
            }}
          >
            ft/in
          </button>
          <button
            onClick={() => handleUnit('metric')}
            className="px-3 py-1.5 cursor-pointer"
            style={{
              background: unit === 'metric' ? 'var(--accent-orange)' : 'transparent',
              color: unit === 'metric' ? '#000' : 'var(--text-secondary)',
            }}
          >
            cm
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        <AdjustButton onClick={() => setValue((v) => Math.max(min, v - 1))} direction="decrement" longPressCallback={() => setValue((v) => Math.max(min, v - 1))} />
        <RangeSlider min={min} max={max} value={value} onChange={setValue} displayValue={displayValue} />
        <AdjustButton onClick={() => setValue((v) => Math.min(max, v + 1))} direction="increment" longPressCallback={() => setValue((v) => Math.min(max, v + 1))} />
      </div>

      <div className="mt-4 flex gap-2">
        <Link
          href={`/tv/${result.best}?d=${distanceMeters.toFixed(2)}`}
          className="flex-1 text-center rounded-lg py-2.5 text-sm font-semibold cursor-pointer"
          style={{ background: 'var(--gradient-hero)', color: '#000' }}
        >
          → 进入 {result.best}" 擂台
        </Link>
        <Link
          href={`/tv/${result.good}?d=${distanceMeters.toFixed(2)}`}
          className="flex-1 text-center rounded-lg py-2.5 text-sm font-semibold cursor-pointer"
          style={{
            background: 'transparent',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border)',
          }}
        >
          {result.good}"
        </Link>
      </div>
    </motion.div>
  );
}
```

- [ ] **Step 2.2.2: Commit**

```bash
git add src/components/bento/CalculatorTile.tsx
git commit -m "feat(bento): CalculatorTile with size CTA links"
```

---

### Task 2.3: MonthChampionTile

**Files:**
- Create: `src/components/bento/MonthChampionTile.tsx`

- [ ] **Step 2.3.1: Implement**

Create `src/components/bento/MonthChampionTile.tsx`:
```tsx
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
```

- [ ] **Step 2.3.2: Commit**

```bash
git add src/components/bento/MonthChampionTile.tsx
git commit -m "feat(bento): MonthChampionTile (server component)"
```

---

### Task 2.4: TodayDuelTile (placeholder)

**Files:**
- Create: `src/components/bento/TodayDuelTile.tsx`

- [ ] **Step 2.4.1: Implement**

Create `src/components/bento/TodayDuelTile.tsx`:
```tsx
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
```

- [ ] **Step 2.4.2: Commit**

```bash
git add src/components/bento/TodayDuelTile.tsx
git commit -m "feat(bento): TodayDuelTile placeholder (date-seeded pair)"
```

---

### Task 2.5: Replace home page with Bento

**Files:**
- Modify: `src/app/page.tsx`
- Delete: `src/components/home/HeroSection.tsx`, `src/components/home/FeatureCards.tsx`

- [ ] **Step 2.5.1: Rewrite page.tsx**

Replace contents of `src/app/page.tsx` with:
```tsx
import { Suspense } from 'react';
import { BentoGrid } from '@/components/bento/BentoGrid';
import { CalculatorTile } from '@/components/bento/CalculatorTile';
import { TodayDuelTile } from '@/components/bento/TodayDuelTile';
import { MonthChampionTile } from '@/components/bento/MonthChampionTile';

export const metadata = {
  title: 'WhatScreenSize — Find your screen size and join the monthly arena',
  description: 'Distance calculator + monthly mainstream TV arena. Vote for your pick and see how the crowd votes.',
};

export default function HomePage() {
  return (
    <main>
      <BentoGrid>
        <CalculatorTile />
        <Suspense fallback={<div className="bento-card min-h-[160px]" />}>
          <TodayDuelTile sizeInches={65} />
        </Suspense>
        <Suspense fallback={<div className="bento-card min-h-[160px]" />}>
          <MonthChampionTile sizeInches={65} />
        </Suspense>
        <Suspense fallback={<div className="bento-card min-h-[160px]" />}>
          <MonthChampionTile sizeInches={75} />
        </Suspense>
        <Suspense fallback={<div className="bento-card min-h-[160px]" />}>
          <MonthChampionTile sizeInches={85} />
        </Suspense>
        <Suspense fallback={<div className="bento-card min-h-[160px]" />}>
          <MonthChampionTile sizeInches={55} />
        </Suspense>
      </BentoGrid>
    </main>
  );
}
```

- [ ] **Step 2.5.2: Delete old home components**

```bash
rm src/components/home/HeroSection.tsx src/components/home/FeatureCards.tsx
```

- [ ] **Step 2.5.3: Verify build**

Run: `npm run build`
Expected: build succeeds (warnings about unused translations are OK and will be cleaned up later).

- [ ] **Step 2.5.4: Visual smoke test in dev**

Run: `npm run dev`
Open: `http://localhost:3000`
Expected: Pure black home, CalculatorTile with bento card, 4 MonthChampion tiles (will show "投出第一票" placeholder, that's correct).

- [ ] **Step 2.5.5: Commit**

```bash
git add src/app/page.tsx
git rm src/components/home/HeroSection.tsx src/components/home/FeatureCards.tsx
git commit -m "feat(home): replace hero with Cinematic OLED Bento layout"
```

---

## Phase 3 · Arena page

### Task 3.1: ArenaCard component

**Files:**
- Create: `src/components/arena/ArenaCard.tsx`

- [ ] **Step 3.1.1: Implement**

Create `src/components/arena/ArenaCard.tsx`:
```tsx
'use client';

import { motion } from 'framer-motion';
import type { TVProduct } from '@/types/product';

interface ArenaCardProps {
  product: TVProduct;
  pct: number | null;
  isUserPick: boolean;
  isCrowdTop: boolean;
  onVote: () => void;
  disabled?: boolean;
}

export function ArenaCard({
  product,
  pct,
  isUserPick,
  isCrowdTop,
  onVote,
  disabled,
}: ArenaCardProps) {
  return (
    <motion.button
      onClick={onVote}
      disabled={disabled}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      className="bento-card text-left flex flex-col gap-2 min-h-[140px] cursor-pointer disabled:cursor-default"
      style={{
        borderColor: isUserPick
          ? 'var(--accent-orange)'
          : isCrowdTop
            ? 'var(--accent-cyan)'
            : 'var(--border)',
        boxShadow: isUserPick ? 'var(--glow-warm)' : isCrowdTop ? 'var(--glow-cool)' : 'none',
      }}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {product.brand}
          </div>
          <div className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            {product.model}
          </div>
        </div>
        {isUserPick && (
          <span
            className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded"
            style={{ background: 'var(--accent-orange)', color: '#000' }}
          >
            你
          </span>
        )}
      </div>

      <div className="text-xs" style={{ color: 'var(--text-dim)' }}>
        {product.panel_type} · {product.price_range}
      </div>

      {pct !== null && (
        <div className="mt-auto">
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <motion.div
              className="h-full"
              style={{ background: isUserPick ? 'var(--gradient-num)' : 'var(--accent-cyan)' }}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <div className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {pct.toFixed(1)}%
          </div>
        </div>
      )}
    </motion.button>
  );
}
```

- [ ] **Step 3.1.2: Commit**

```bash
git add src/components/arena/ArenaCard.tsx
git commit -m "feat(arena): ArenaCard with vote interaction + state styling"
```

---

### Task 3.2: StickyCalcBar component

**Files:**
- Create: `src/components/arena/StickyCalcBar.tsx`

- [ ] **Step 3.2.1: Implement**

Create `src/components/arena/StickyCalcBar.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface StickyCalcBarProps {
  currentSize: number;
  altSize: number;
  distanceMeters: number;
}

export function StickyCalcBar({ currentSize, altSize, distanceMeters }: StickyCalcBarProps) {
  const router = useRouter();
  return (
    <div
      className="sticky top-0 z-40 -mx-4 px-4 py-3 mb-6"
      style={{
        background: 'rgba(0,0,0,0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <div className="flex items-center justify-between max-w-6xl mx-auto">
        <button
          onClick={() => router.push('/')}
          className="text-xs cursor-pointer"
          style={{ color: 'var(--text-dim)' }}
        >
          ← Home
        </button>
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold gradient-text tabular-nums">{currentSize}"</span>
          <span className="text-xs" style={{ color: 'var(--text-dim)' }}>
            @ {distanceMeters.toFixed(1)}m
          </span>
        </div>
        <Link
          href={`/tv/${altSize}?d=${distanceMeters.toFixed(2)}`}
          className="text-xs px-3 py-1.5 rounded-full cursor-pointer"
          style={{
            background: 'rgba(255,255,255,0.06)',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border)',
          }}
        >
          切到 {altSize}"
        </Link>
      </div>
    </div>
  );
}
```

- [ ] **Step 3.2.2: Commit**

```bash
git add src/components/arena/StickyCalcBar.tsx
git commit -m "feat(arena): StickyCalcBar with size toggle"
```

---

### Task 3.3: ReasonCard + RebutPanel components

**Files:**
- Create: `src/components/arena/ReasonCard.tsx`
- Create: `src/components/arena/RebutPanel.tsx`

- [ ] **Step 3.3.1: Implement ReasonCard**

Create `src/components/arena/ReasonCard.tsx`:
```tsx
import type { RebutReason } from '@/lib/arena/types';

export function ReasonCard({ reason }: { reason: RebutReason }) {
  return (
    <div
      className="rounded-lg p-3 text-sm"
      style={{
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid var(--border)',
      }}
    >
      <div className="flex items-start gap-2">
        <span className="text-base leading-none mt-0.5">{reason.icon}</span>
        <div className="flex-1">
          <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
            {reason.headline}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-dim)' }}>
            {reason.mention_count} 人提及
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3.3.2: Implement RebutPanel**

Create `src/components/arena/RebutPanel.tsx`:
```tsx
'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { ReasonCard } from './ReasonCard';
import type { RebutReason } from '@/lib/arena/types';
import type { TVProduct } from '@/types/product';

interface RebutPanelProps {
  userPick: TVProduct;
  userPickPct: number;
  crowdTop: TVProduct;
  crowdTopPct: number;
  reasonsFor: RebutReason[];      // for the crowd's top (i.e. why others picked it)
  reasonsAgainst: RebutReason[];  // for the user's pick (i.e. why some keep your pick)
  onStay: () => void;
  onSwitch: () => void;
  onBackToGrid: () => void;
}

export function RebutPanel({
  userPick,
  userPickPct,
  crowdTop,
  crowdTopPct,
  reasonsFor,
  reasonsAgainst,
  onStay,
  onSwitch,
  onBackToGrid,
}: RebutPanelProps) {
  const consensus = userPick.id === crowdTop.id;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="bento-card glow mt-6"
      >
        {consensus ? (
          <div>
            <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--accent-orange)' }}>
              群众同意你
            </div>
            <div className="text-2xl font-bold mt-2" style={{ color: 'var(--text-primary)' }}>
              你和 <span className="gradient-text">{userPickPct.toFixed(1)}%</span> 同距离买家一致
            </div>
            <div className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              {userPick.brand} {userPick.model} 在本月的优势:
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-4">
              {reasonsFor.slice(0, 3).map((r, i) => (
                <ReasonCard key={i} reason={r} />
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--accent-orange)' }}>
              群众更选
            </div>
            <div className="flex items-end justify-between mt-2 flex-wrap gap-3">
              <div>
                <div className="text-2xl font-bold gradient-text">
                  {crowdTop.brand} {crowdTop.model}
                </div>
                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {crowdTopPct.toFixed(1)}% vs 你的 {userPickPct.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="mt-5">
              <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--accent-cyan)' }}>
                为什么更多人选 {crowdTop.brand}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-2">
                {reasonsFor.slice(0, 3).map((r, i) => (
                  <ReasonCard key={i} reason={r} />
                ))}
              </div>
            </div>

            {reasonsAgainst.length > 0 && (
              <div className="mt-5">
                <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-dim)' }}>
                  也有人坚持像你一样选 {userPick.brand}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                  {reasonsAgainst.slice(0, 2).map((r, i) => (
                    <ReasonCard key={i} reason={r} />
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2 mt-6">
              <button
                onClick={onStay}
                className="px-4 py-2 rounded-lg text-sm cursor-pointer"
                style={{
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border)',
                }}
              >
                坚持 {userPick.model}
              </button>
              <button
                onClick={onSwitch}
                className="px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer"
                style={{ background: 'var(--gradient-hero)', color: '#000' }}
              >
                改投 {crowdTop.model}
              </button>
              <button
                onClick={onBackToGrid}
                className="px-4 py-2 rounded-lg text-sm cursor-pointer"
                style={{
                  background: 'transparent',
                  color: 'var(--text-dim)',
                }}
              >
                还想看更多
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
```

- [ ] **Step 3.3.3: Commit**

```bash
git add src/components/arena/ReasonCard.tsx src/components/arena/RebutPanel.tsx
git commit -m "feat(arena): ReasonCard + RebutPanel with concur/dispute states"
```

---

### Task 3.4: ArenaClient — interactive page island

**Files:**
- Create: `src/app/tv/[size]/ArenaClient.tsx`

- [ ] **Step 3.4.1: Implement**

Create `src/app/tv/[size]/ArenaClient.tsx`:
```tsx
'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArenaCard } from '@/components/arena/ArenaCard';
import { StickyCalcBar } from '@/components/arena/StickyCalcBar';
import { RebutPanel } from '@/components/arena/RebutPanel';
import { getOrCreateSessionId } from '@/lib/sessionId';
import type { TVProduct } from '@/types/product';
import type { VoteAggregateRow, RebutReason } from '@/lib/arena/types';

interface ArenaClientProps {
  size: number;
  altSize: number;
  distanceMeters: number;
  products: TVProduct[];
  region: 'zh-CN' | 'en-US';
}

const VOTE_KEY_PREFIX = 'arena_vote';

export function ArenaClient({ size, altSize, distanceMeters, products, region }: ArenaClientProps) {
  const [aggregate, setAggregate] = useState<VoteAggregateRow[]>([]);
  const [userPickId, setUserPickId] = useState<number | null>(null);
  const [reasons, setReasons] = useState<{ for: RebutReason[]; against: RebutReason[] } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const lastVoteAtRef = useRef<number>(0);

  const voteKey = `${VOTE_KEY_PREFIX}:${size}`;

  // restore local pick + fetch aggregate
  useEffect(() => {
    const stored = localStorage.getItem(voteKey);
    if (stored) setUserPickId(Number(stored));

    fetch(`/api/arena/aggregate?size=${size}&region=${region}&distance=${distanceMeters}`)
      .then((r) => r.json())
      .then((data) => setAggregate(data.aggregate ?? []))
      .catch(() => setAggregate([]));
  }, [size, region, distanceMeters, voteKey]);

  // fetch rebuttal when user picks
  useEffect(() => {
    if (userPickId === null) return;
    const crowdTopId = aggregate[0]?.tvProductId;
    if (!crowdTopId || crowdTopId === userPickId) {
      setReasons({ for: [], against: [] });
      return;
    }
    Promise.all([
      fetch(`/api/arena/rebut?tvProductId=${crowdTopId}&region=${region}&distance=${distanceMeters}`).then((r) => r.json()),
      fetch(`/api/arena/rebut?tvProductId=${userPickId}&region=${region}&distance=${distanceMeters}`).then((r) => r.json()),
    ])
      .then(([crowdR, userR]) => {
        setReasons({
          for: crowdR.reasons_for ?? [],
          against: userR.reasons_for ?? [],
        });
      })
      .catch(() => setReasons({ for: [], against: [] }));
  }, [userPickId, aggregate, region, distanceMeters]);

  const handleVote = useCallback(
    async (tvProductId: number) => {
      const now = Date.now();
      if (submitting || now - lastVoteAtRef.current < 5000) return;
      setSubmitting(true);
      lastVoteAtRef.current = now;

      // optimistic local update
      const prevPickId = userPickId;
      setUserPickId(tvProductId);
      localStorage.setItem(voteKey, String(tvProductId));

      try {
        const sessionId = getOrCreateSessionId();
        await fetch('/api/arena/vote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            sizeInches: size,
            region,
            distanceMeters,
            tvProductId,
          }),
        });
        // refresh aggregate
        const fresh = await fetch(
          `/api/arena/aggregate?size=${size}&region=${region}&distance=${distanceMeters}`
        ).then((r) => r.json());
        setAggregate(fresh.aggregate ?? []);
      } catch {
        // rollback on error
        setUserPickId(prevPickId);
        if (prevPickId !== null) {
          localStorage.setItem(voteKey, String(prevPickId));
        } else {
          localStorage.removeItem(voteKey);
        }
      } finally {
        setSubmitting(false);
      }
    },
    [submitting, userPickId, voteKey, size, region, distanceMeters]
  );

  const pctById = useMemo(() => {
    const m = new Map<number, number>();
    aggregate.forEach((a) => m.set(a.tvProductId, a.pct));
    return m;
  }, [aggregate]);

  const crowdTopId = aggregate[0]?.tvProductId ?? null;
  const userPick = useMemo(
    () => products.find((p) => p.id === userPickId) ?? null,
    [products, userPickId]
  );
  const crowdTop = useMemo(
    () => products.find((p) => p.id === crowdTopId) ?? null,
    [products, crowdTopId]
  );

  return (
    <>
      <StickyCalcBar currentSize={size} altSize={altSize} distanceMeters={distanceMeters} />

      <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
        本月 {size}" 主流 {products.length} 款
      </h1>
      <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
        选你想买的那台 — 投完看群众更选谁
      </p>

      <motion.div
        className="grid gap-3"
        style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))' }}
      >
        {products.map((p) => (
          <ArenaCard
            key={p.id}
            product={p}
            pct={pctById.get(p.id) ?? null}
            isUserPick={p.id === userPickId}
            isCrowdTop={p.id === crowdTopId && p.id !== userPickId}
            onVote={() => handleVote(p.id)}
            disabled={submitting}
          />
        ))}
      </motion.div>

      {userPick && crowdTop && reasons && (
        <RebutPanel
          userPick={userPick}
          userPickPct={pctById.get(userPick.id) ?? 0}
          crowdTop={crowdTop}
          crowdTopPct={pctById.get(crowdTop.id) ?? 0}
          reasonsFor={reasons.for}
          reasonsAgainst={reasons.against}
          onStay={() => {/* no-op: vote already cast */}}
          onSwitch={() => handleVote(crowdTop.id)}
          onBackToGrid={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        />
      )}
    </>
  );
}
```

- [ ] **Step 3.4.2: Commit**

```bash
git add src/app/tv/[size]/ArenaClient.tsx
git commit -m "feat(arena): ArenaClient with vote + rebut orchestration"
```

---

### Task 3.5: Arena page (server component)

**Files:**
- Create: `src/app/tv/[size]/page.tsx`
- Modify: `src/app/tv/page.tsx` (redirect)

- [ ] **Step 3.5.1: Implement server page**

Create `src/app/tv/[size]/page.tsx`:
```tsx
import { notFound } from 'next/navigation';
import { fetchLineup } from '@/lib/arena/lineup';
import { currentYearMonthUTC } from '@/lib/arena/types';
import { db } from '@/lib/db';
import { tvProducts } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { calculateTVSize } from '@/lib/calculators';
import { ArenaClient } from './ArenaClient';

interface ArenaPageProps {
  params: Promise<{ size: string }>;
  searchParams: Promise<{ d?: string }>;
}

const VALID_SIZES = [55, 65, 75, 85, 98] as const;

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

  const byId = new Map(products.map((p) => [p.id, p]));
  const ordered = lineup.tv_product_ids
    .map((id) => byId.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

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
```

- [ ] **Step 3.5.2: Replace old /tv/page.tsx with redirect**

Replace contents of `src/app/tv/page.tsx` with:
```tsx
import { redirect } from 'next/navigation';

export default function TVIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ d?: string }>;
}) {
  // default to 65" with optional distance carry-over
  return searchParams.then(({ d }) => {
    redirect(d ? `/tv/65?d=${d}` : '/tv/65');
  });
}
```

Actually wait — server component default function can't return a Promise directly like that. Fix to:
```tsx
import { redirect } from 'next/navigation';

interface Props {
  searchParams: Promise<{ d?: string }>;
}

export default async function TVIndexPage({ searchParams }: Props) {
  const { d } = await searchParams;
  redirect(d ? `/tv/65?d=${d}` : '/tv/65');
}
```

- [ ] **Step 3.5.3: Build verify**

Run: `npm run build`
Expected: build succeeds with new dynamic route.

- [ ] **Step 3.5.4: Commit**

```bash
git add src/app/tv/[size]/page.tsx src/app/tv/page.tsx
git commit -m "feat(arena): /tv/[size] server page + /tv index redirect"
```

---

## Phase 4 · 1v1 detail page

### Task 4.1: PK detail page

**Files:**
- Create: `src/app/tv/pk/[matchup]/page.tsx`
- Create: `src/components/pk/PKHero.tsx`
- Create: `src/components/pk/PKSpecTable.tsx`

- [ ] **Step 4.1.1: Implement PKHero**

Create `src/components/pk/PKHero.tsx`:
```tsx
import type { TVProduct } from '@/types/product';

interface PKHeroProps {
  left: TVProduct;
  right: TVProduct;
  leftPct: number;
  rightPct: number;
}

export function PKHero({ left, right, leftPct, rightPct }: PKHeroProps) {
  return (
    <div className="bento-card glow">
      <div className="grid grid-cols-[1fr_auto_1fr] gap-6 items-center">
        <div className="text-center">
          <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-dim)' }}>
            {left.brand}
          </div>
          <div className="text-2xl font-bold gradient-text mt-1">{left.model}</div>
          <div className="text-4xl font-bold tabular-nums mt-3" style={{ color: 'var(--accent-orange)' }}>
            {leftPct.toFixed(1)}%
          </div>
        </div>
        <div className="text-3xl font-bold" style={{ color: 'var(--accent-cyan)' }}>
          VS
        </div>
        <div className="text-center">
          <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-dim)' }}>
            {right.brand}
          </div>
          <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{right.model}</div>
          <div className="text-4xl font-bold tabular-nums mt-3" style={{ color: 'var(--accent-cyan)' }}>
            {rightPct.toFixed(1)}%
          </div>
        </div>
      </div>

      <div className="mt-6 h-2 rounded-full overflow-hidden flex" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <div
          style={{
            width: `${leftPct}%`,
            background: 'var(--gradient-num)',
          }}
        />
        <div
          style={{
            width: `${rightPct}%`,
            background: 'var(--accent-cyan)',
            marginLeft: 'auto',
          }}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 4.1.2: Implement PKSpecTable**

Create `src/components/pk/PKSpecTable.tsx`:
```tsx
import type { TVProduct } from '@/types/product';

interface PKSpecTableProps {
  left: TVProduct;
  right: TVProduct;
}

const SPEC_ROWS = [
  { label: 'Panel', key: 'panel_type' },
  { label: 'Resolution', key: 'resolution' },
  { label: 'Price', key: 'price_range' },
  { label: 'Year', key: 'year' },
] as const;

export function PKSpecTable({ left, right }: PKSpecTableProps) {
  return (
    <div className="bento-card">
      <div className="text-xs uppercase tracking-widest mb-4" style={{ color: 'var(--text-dim)' }}>
        Spec comparison
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)' }}>
            <th className="text-left py-2" style={{ color: 'var(--text-dim)' }}></th>
            <th className="text-left py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>
              {left.brand} {left.model}
            </th>
            <th className="text-left py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>
              {right.brand} {right.model}
            </th>
          </tr>
        </thead>
        <tbody>
          {SPEC_ROWS.map((row) => (
            <tr key={row.key} style={{ borderBottom: '1px solid var(--border)' }}>
              <td className="py-2" style={{ color: 'var(--text-dim)' }}>{row.label}</td>
              <td className="py-2 font-mono" style={{ color: 'var(--text-secondary)' }}>
                {String(left[row.key as keyof TVProduct] ?? '—')}
              </td>
              <td className="py-2 font-mono" style={{ color: 'var(--text-secondary)' }}>
                {String(right[row.key as keyof TVProduct] ?? '—')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 4.1.3: Implement page**

Create `src/app/tv/pk/[matchup]/page.tsx`:
```tsx
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { tvProducts, arenaVotes } from '@/lib/db/schema';
import { and, eq, inArray, or, sql } from 'drizzle-orm';
import { PKHero } from '@/components/pk/PKHero';
import { PKSpecTable } from '@/components/pk/PKSpecTable';
import { computeAggregate } from '@/lib/arena/aggregate';
import { currentYearMonthUTC } from '@/lib/arena/types';

interface PKPageProps {
  params: Promise<{ matchup: string }>;
}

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

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
      <PKHero left={left} right={right} leftPct={leftPct} rightPct={rightPct} />
      <PKSpecTable left={left} right={right} />
    </div>
  );
}
```

- [ ] **Step 4.1.4: Commit**

```bash
git add src/app/tv/pk/ src/components/pk/
git commit -m "feat(pk): 1v1 detail page (PKHero + PKSpecTable)"
```

---

## Phase 5 · Archive pages

### Task 5.1: Archive index page

**Files:**
- Create: `src/app/tv/archive/page.tsx`
- Create: `src/components/archive/ArchiveTimeline.tsx`

- [ ] **Step 5.1.1: Implement ArchiveTimeline**

Create `src/components/archive/ArchiveTimeline.tsx`:
```tsx
import Link from 'next/link';

interface ArchiveTimelineProps {
  months: string[]; // ['2026-04', '2026-03', ...]
}

export function ArchiveTimeline({ months }: ArchiveTimelineProps) {
  return (
    <div className="space-y-2">
      {months.map((ym) => (
        <Link
          key={ym}
          href={`/tv/archive/${ym}`}
          className="bento-card flex items-center justify-between hover:!bg-[var(--bg-card-hover)]"
        >
          <div className="font-mono text-sm" style={{ color: 'var(--text-primary)' }}>
            {ym}
          </div>
          <div className="text-xs" style={{ color: 'var(--text-dim)' }}>
            View champions →
          </div>
        </Link>
      ))}
    </div>
  );
}
```

- [ ] **Step 5.1.2: Implement index page**

Create `src/app/tv/archive/page.tsx`:
```tsx
import { db } from '@/lib/db';
import { arenaLineups } from '@/lib/db/schema';
import { sql } from 'drizzle-orm';
import { ArchiveTimeline } from '@/components/archive/ArchiveTimeline';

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
```

- [ ] **Step 5.1.3: Commit**

```bash
git add src/app/tv/archive/page.tsx src/components/archive/
git commit -m "feat(archive): archive index page with month timeline"
```

---

### Task 5.2: Monthly archive page

**Files:**
- Create: `src/app/tv/archive/[yearMonth]/page.tsx`

- [ ] **Step 5.2.1: Implement**

Create `src/app/tv/archive/[yearMonth]/page.tsx`:
```tsx
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { arenaLineups, arenaVotes, tvProducts } from '@/lib/db/schema';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { computeAggregate } from '@/lib/arena/aggregate';

interface MonthArchiveProps {
  params: Promise<{ yearMonth: string }>;
}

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
```

- [ ] **Step 5.2.2: Commit**

```bash
git add src/app/tv/archive/
git commit -m "feat(archive): monthly champion summary page"
```

---

## Phase 6 · Cleanup + E2E

### Task 6.1: Remove old TV PK component

**Files:**
- Delete: `src/components/tv/TVResultCards.tsx`
- Modify: any other file importing it (none expected after Phase 2)

- [ ] **Step 6.1.1: Verify no imports**

Run: `grep -rn "TVResultCards" src/ tests/ 2>/dev/null || true`
Expected: only matches inside the file itself, or no matches.

- [ ] **Step 6.1.2: Delete file**

```bash
rm src/components/tv/TVResultCards.tsx
```

- [ ] **Step 6.1.3: Commit**

```bash
git rm src/components/tv/TVResultCards.tsx
git commit -m "chore: remove deprecated Best/Good TVResultCards"
```

---

### Task 6.2: Remove background gradient overlays from LayoutShell

**Files:**
- Modify: `src/components/layout/LayoutShell.tsx`
- Possibly delete: `src/components/layout/BackgroundGradients.tsx`

- [ ] **Step 6.2.1: Read LayoutShell**

Open `src/components/layout/LayoutShell.tsx`. Identify where `BackgroundGradients` is imported and rendered.

- [ ] **Step 6.2.2: Remove background gradient usage**

Remove the import and the `<BackgroundGradients />` render call. The black background is now provided by `body { background-color: var(--bg-base); }`.

- [ ] **Step 6.2.3: Delete BackgroundGradients component**

If no other importers:
```bash
rm src/components/layout/BackgroundGradients.tsx
```

- [ ] **Step 6.2.4: Commit**

```bash
git add src/components/layout/LayoutShell.tsx
git rm src/components/layout/BackgroundGradients.tsx
git commit -m "chore: remove glassmorphism gradient overlays"
```

---

### Task 6.3: Add Archive link to Navbar

**Files:**
- Modify: `src/components/layout/Navbar.tsx`
- Modify: `src/lib/i18n/translations.ts`

- [ ] **Step 6.3.1: Add translation keys**

Open `src/lib/i18n/translations.ts`. Add to both `en` and `zh` blocks:
```ts
// inside en:
navArchive: 'Archive',
// inside zh:
navArchive: '战报',  // 战报
```

Add `navArchive: string;` to the `TranslationKeys` type in `src/types/i18n.ts`.

- [ ] **Step 6.3.2: Add Archive link**

Open `src/components/layout/Navbar.tsx`. Find:
```ts
const navLinks = [
  { label: t.navHome, path: '/' },
  { label: t.navTv, path: '/tv' },
  { label: t.navMonitor, path: '/monitor' },
] as const;
```

Replace with:
```ts
const navLinks = [
  { label: t.navHome, path: '/' },
  { label: t.navTv, path: '/tv' },
  { label: t.navArchive, path: '/tv/archive' },
  { label: t.navMonitor, path: '/monitor' },
] as const;
```

- [ ] **Step 6.3.3: Commit**

```bash
git add src/components/layout/Navbar.tsx src/lib/i18n/translations.ts src/types/i18n.ts
git commit -m "feat(nav): add Archive link"
```

---

### Task 6.4: E2E happy-path test

**Files:**
- Create: `tests/e2e/arena-flow.spec.ts`
- Create: `tests/e2e/seed-helpers.ts`

- [ ] **Step 6.4.1: Create seed helper**

Create `tests/e2e/seed-helpers.ts`:
```ts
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
```

- [ ] **Step 6.4.2: Create E2E test**

Create `tests/e2e/arena-flow.spec.ts`:
```ts
import { test, expect } from '@playwright/test';

test.describe('Arena happy path', () => {
  test('user can navigate from home to arena and cast a vote', async ({ page }) => {
    await page.goto('/');

    // CalculatorTile present
    await expect(page.getByText(/Best/i)).toBeVisible();

    // Click "进入 X 擂台" CTA (Best size link)
    const enterBtn = page.getByRole('link', { name: /进入.*擂台/ });
    await enterBtn.click();

    // We're on /tv/[size]
    await expect(page).toHaveURL(/\/tv\/\d+/);

    // Either lineup shown or "生成中" placeholder
    await page.waitForLoadState('networkidle');
    const generating = page.getByText('本月');
    await expect(generating).toBeVisible();
  });

  test('arena card click triggers vote API', async ({ page }) => {
    let voteCalled = false;
    await page.route('**/api/arena/vote', async (route) => {
      voteCalled = true;
      await route.fulfill({ status: 200, body: JSON.stringify({ ok: true }) });
    });

    await page.goto('/tv/65?d=3.0');
    await page.waitForLoadState('networkidle');

    const cards = page.locator('button.bento-card');
    if ((await cards.count()) > 0) {
      await cards.first().click();
      // wait for fetch
      await page.waitForTimeout(500);
      expect(voteCalled).toBe(true);
    } else {
      test.skip(true, 'No lineup seeded; skipping vote test');
    }
  });
});
```

- [ ] **Step 6.4.3: Run E2E**

Run: `npm run test:e2e -- arena-flow`
Expected: 2 tests, either both PASS or second one SKIPS (if no lineup data).

- [ ] **Step 6.4.4: Commit**

```bash
git add tests/e2e/
git commit -m "test(e2e): arena happy path coverage"
```

---

### Task 6.5: Final build + tag

**Files:** none

- [ ] **Step 6.5.1: Run full build**

Run: `npm run build`
Expected: succeeds, no type errors.

- [ ] **Step 6.5.2: Run all unit tests**

Run: `npm run test:run`
Expected: all pass.

- [ ] **Step 6.5.3: Tag the milestone**

```bash
git tag v2-arena-mvp -m "v2: Cinematic Arena MVP complete"
```

---

## Self-review

### Spec coverage check

- §1 Goals — covered implicitly via task structure
- §2 Core mechanic 「众选反驳」 — Phase 1 (data layer) + Phase 3 (Arena page + ArenaClient + RebutPanel) ✓
- §2.3 Cohort distance bucketing — Task 0.3 ✓
- §3 IA / routes — Phase 2 (home), Phase 3 (/tv/[size]), Phase 4 (/tv/pk/[matchup]), Phase 5 (/tv/archive/*) ✓
- §4 Visual language — Task 0.4 (tokens), Task 0.5 (motion variants) ✓
- §5 Components — Phase 2/3/4/5 cover all components listed ✓
- §6 Data model — Task 0.2 ✓
- §7 AI skill contract — DB schema in 0.2 honors the contract; site reads via API routes in Phase 1 ✓
- §8 Voting semantics — Task 1.4 UPSERT, Task 1.6 throttle, ArenaClient 5s client-side throttle ✓
- §9 Error/edge — fallback in Task 1.2, sparse-data path in 3.5/3.4 ✓
- §10 Testing — Task 0.1 infra, unit tests in Phase 0/1, E2E in 6.4 ✓
- §11 Code migration — Phase 6 ✓
- §12 v1 scope — Monitor unchanged ✓
- §13 brainstorm artifacts referenced in spec, not in this plan (intentional)

### Placeholder / TODO scan

- `region` is hardcoded `'zh-CN'` in Task 3.5 with a TODO comment. **Resolved decision:** v1 defaults to `zh-CN` and switching is deferred to a later task; this is a known v1 limitation, not a placeholder bug.
- No "TBD" / "implement later" / "similar to Task N" patterns.

### Type consistency

- `Region` defined once in `src/lib/arena/types.ts`, imported everywhere ✓
- `BucketKey` defined once in `src/lib/arena/buckets.ts` ✓
- `VoteAggregateRow` shape consistent across `aggregate.ts` and components ✓
- `RebutReason` shape consistent across types, API, RebutPanel ✓
- `castVote` signature in `voting.ts` matches API route call ✓

---

## Execution

Plan complete. Two execution options:

**1. Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration.

**2. Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints.

Which approach?
