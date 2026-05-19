# WhatScreenSize V2 — Cinematic Arena Redesign

**Date:** 2026-05-19
**Status:** Design — awaiting user review before implementation planning
**Scope:** v1 = TV only. Monitor redesign deferred.

---

## TL;DR

把现有的「TV 尺寸计算器 + Best/Good PK」重做成「计算器作为入口磁石 + 同尺寸主流机型『众选反驳』社交擂台」。

- **机制核心**:用户输入观看距离 → 看到推荐尺寸(例 65")→ 进入该尺寸的「本月主流」卡片网格 → 挑出心里那台投票 → 投完立刻看到「群众更选的是谁 + AI 总结的 3 条反驳理由」→ 可坚持原选或改投。
- **IA**:首页改为 Bento 同屏并列(计算器 / 今日 PK / 月度 #1 / 类目入口)。
- **视觉**:Cinematic OLED — 纯黑底 + 橙青光晕 + 大字硬朗 + 渐变数字,把"屏幕"作为视觉主体。
- **数据生产**:每月一次的 AI research skill(独立子项目)抓主流名单 + 总结评测/评论 → 写入 DB;站点是只读消费者。
- **保留**:guides / monitor / admin 暂不动。`tv_votes` 表保留作历史归档,不再写入。
- **删除**:Best/Good 投票按钮。

---

## 1. 目标与成功标准

### 1.1 产品目标

1. **吸引点多元化** — calculator 保留为入口磁石,但不再是唯一吸引点。「本月主流 PK」成为同等权重的吸引点。
2. **社交属性** — 用户带着购物倾向来,站点用「群众反驳」帮 TA 验证或挑战那个倾向,而不是娱乐 TA。
3. **内容自更新** — 每月主流名单 + 反驳理由由 AI skill 自动生成,人工运营成本接近 0。

### 1.2 成功标准

- 用户从着陆到投出第一票 ≤ 60 秒(目前 ≥ 90 秒,因为要看 Best/Good 然后才投)。
- 投票率(unique session 中投票的比例)≥ 25%(目前现有 PK ≈ 10%,数据待确认)。
- 单页面停留时长 ≥ 2 min(目前未知,需埋点)。
- 月底归档页(`/tv/archive/YYYY-MM`)成为长期 SEO 资产 — 上线 6 个月后从 archive 入站 UV ≥ 总 UV 的 15%。

### 1.3 非目标(v1)

- Monitor 重设计 — Monitor 页保持现状。
- 登录系统 — 投票仍匿名。
- 用户评论 / UGC — 反驳理由全由 AI 生成,不开放用户写评论。
- 多语种(超出 EN/ZH)。
- 跨尺寸排行(只在同尺寸内排)。
- 用户提名 / 社区投票决定上榜机型。

---

## 2. 核心机制 — 「众选反驳」

### 2.1 端到端流程

```
┌─────────────────────────────────────────────────────────────┐
│ 1. 首页 Bento                                                │
│    用户看到大字计算器 (默认 3.0 m) + 今日 PK + 月度 #1      │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼ 调整距离 → 实时显示 Best (65") / Good (55")
┌─────────────────────────────────────────────────────────────┐
│ 2. 点 [进入 65" 擂台]                                        │
│    路由 → /tv/65"                                            │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. 65" 擂台页                                                │
│    顶部:粘性距离条 (3.0 m | 65" | 切到 55")                 │
│    主体:本月 12 款 65" 卡片网格 + 每张卡的实时得票率        │
│    动作:点任一张 = 投我的票                                 │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼ 用户点了 [LG C4]
┌─────────────────────────────────────────────────────────────┐
│ 4. 投票后即时反馈                                            │
│    如果群众 #1 = LG C4 (你的选择) →                         │
│       "和大家一致,你和 38% 的同距离买家做出同样选择"        │
│    如果群众 #1 ≠ 你的选择 (比如 = Sony X90L) →              │
│       横幅: "群众更选 Sony X90L (38% vs 你的 22%)"           │
│       ▼ 3 条 AI 总结的反驳理由(图标 + 一句话 + N 人提及)   │
│       ▼ 2 条 AI 总结的"也有人坚持像你一样选"理由            │
│       动作:[坚持 LG C4] / [改投 Sony X90L] / [还想看更多]   │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼ 可选:用户点 [改投 Sony X90L]
┌─────────────────────────────────────────────────────────────┐
│ 5. 改投走 UPSERT,得票率重新计算,反驳页内容刷新             │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 用户心理建模

- 这不是娱乐,是**购物决策辅助**。用户带着倾向来,需要被验证或挑战。
- "反驳"用词上必须**温和**(不羞辱选择),才能保留改投自由度。文案模式:
  - 正面:`"你和 38% 的同距离买家做出同样选择"`
  - 反驳:`"更多人(38%)选了 Sony X90L,看看为什么"`(避免 "你选错了" / "80% 的人不同意你")

### 2.3 「群众」的定义 — Cohort

按用户输入的距离分桶。v1 用 5 个桶:

**时区与"本月"语义**:`year_month` 字段统一用 **UTC** 划月。"12 月赛季"对北京时间用户 = UTC 12/01 08:00 ~ 01/01 08:00。简化运营和数据一致性;若发现 timezone 错位严重再拆 region 各自的月历。

| Bucket key | 距离范围 (m) | 描述 |
|---|---|---|
| `close` | 0 – 1.5 | 卧室 / 桌面距离 |
| `near` | 1.5 – 2.5 | 小客厅 / 单人 |
| `typical` | 2.5 – 3.5 | 典型客厅 |
| `far` | 3.5 – 5.0 | 大客厅 |
| `theater` | 5.0+ | 影音室 |

反驳页里的 `38%` 永远是「**和你同桶**的人」中选 Sony X90L 的比例。

---

## 3. Information Architecture

### 3.1 路由结构

```
/                                  Bento home
/tv                                重定向到 /tv/{推荐尺寸 from session},无 session 时默认 /tv/65"
/tv/[size]                         e.g. /tv/65" — 该尺寸的擂台 + 粘性计算器条
/tv/pk/[modelA]-vs-[modelB]        1v1 详细对比页 (e.g. /tv/pk/sony-x90l-vs-lg-c4)
/tv/archive/[year-month]           月度战报归档 (e.g. /tv/archive/2026-04)
/tv/archive                        所有月份索引
/monitor                           保留现有 PPI 推荐页(v1 不动)
/guides                            指南列表(保留)
/guides/[slug]                     单篇指南(保留)
/admin                             管理后台(skill 失败时手动补救用)
```

### 3.2 各页 SEO 着陆目标

| 路由 | 主要 SEO 关键词 |
|---|---|
| `/` | "TV size calculator" / "屏幕尺寸计算器" |
| `/tv/65"` | "best 65 inch TV 2026" / "65 寸电视推荐" |
| `/tv/pk/sony-x90l-vs-lg-c4` | "Sony X90L vs LG C4" |
| `/tv/archive/2026-04` | "best 65 inch TV April 2026" |

→ 强制 SSR(不是 `'use client'` 全页面),让 Googlebot 拿到内容。每页带 JSON-LD(`Product` / `FAQ`)。

---

## 4. 视觉语言 — Cinematic OLED

### 4.1 调色板

```
--bg-base:        #000000   (true black, 像 OLED 0 级)
--bg-card:        #0a0a0a   (subtle elevation)
--bg-card-hover:  #131313
--border:         #1f1f1f   (low contrast borders)
--border-glow:    rgba(255, 107, 53, 0.4)

--text-primary:   #ffffff
--text-secondary: #b3b3b3
--text-dim:       #666666

--accent-orange:  #ff6b35   主品牌色 (热度 / 重点)
--accent-amber:   #ffb347   次重点 (用于渐变)
--accent-cyan:    #00d4ff   状态色 (live / 在线 / 投票脉冲)

--gradient-hero:  linear-gradient(135deg, #ff6b35 0%, #ffb347 100%)
--gradient-num:   linear-gradient(90deg, #ff6b35, #ffb347)
--glow-warm:      0 0 30px rgba(255, 107, 53, 0.15)
```

### 4.2 字体

```
--font-display: Geist, ui-sans-serif (大标题 / 数字,字重 800-900)
--font-body:    Inter, ui-sans-serif (正文,字重 400-500)
--font-mono:    Geist Mono, ui-monospace (规格表 / 数字精度场合)
```

中文降级链:`Geist` → `PingFang SC` → `Noto Sans SC` → system-ui

### 4.3 关键视觉特征

- **首屏黑得彻底** — 不用 `#0b1020` 这种偏蓝的"夜色",直接纯黑。OLED 屏上像没有显示。
- **数字是英雄** — 距离 `3.0m`、得票率 `38%`、价格 `¥18,000` 全用 display 字体 + 渐变填色 + 字号 36-48px。
- **光晕作"重点"** — 单卡片可以加 `box-shadow: 0 0 30px var(--accent-orange)/15%` 提示"热"。
- **小圆点脉冲** — `live` / `voting now` 用 6px 青色圆点 + 0.6s pulse 动画。
- **卡片圆角** — 10px(比现有 24px 更紧),冷淡精确感。
- **大量留白** — Bento 卡片之间 gap 16px,内部 padding 18-24px。

### 4.4 动效原则

- 不用 spring bouncy。统一用 `cubic-bezier(0.16, 1, 0.3, 1)` ease-out,持续 300-450ms。
- 计算器数字变化:tabular-nums + 翻牌动画(120ms 单位)。
- PK 条:`width` transition 800ms。
- 卡片 hover:`y: -2px` + `box-shadow` 渐入,**不要 scale**(scale 拉粗像素)。

---

## 5. 组件清单

### 5.1 首页 Bento (`/`)

```
┌────────────────────────────────────────────────────────┐
│  WHATSCREENSIZE / V2          [EN | 中]  [theme]       │
│                                                        │
│  ┌──────────────────────┐  ┌─────────────────────┐    │
│  │  距离计算器           │  │  今日决战           │    │
│  │  3.0m → 65"           │  │  LG C4 vs Sony X90L │    │
│  │  [imp|metric] [slider]│  │  ▮▮▮▮▮▯ 52-48 4h    │    │
│  │  → 进入 65" 擂台      │  │                     │    │
│  └──────────────────────┘  └─────────────────────┘    │
│                                                        │
│  ┌──────────────────────┐  ┌─────────────────────┐    │
│  │  本月 65" #1          │  │  本月 75" #1        │    │
│  │  Sony X90L · 38%      │  │  Hisense U8 · 41%   │    │
│  └──────────────────────┘  └─────────────────────┘    │
│                                                        │
│  [OLED] [Mini-LED] [新品] [降价] [战报] [Guides]       │
└────────────────────────────────────────────────────────┘
```

**Tiles:**
1. **CalculatorTile** (大,占 1.4fr) — 距离输入 + 实时推荐尺寸 + "进入擂台" CTA
2. **TodayDuelTile** — v1 是**占位**:展示本月榜的随机一对(基于日期 seeded),无独立 24h 计时机制。真正的 Daily Duel 机制延后到 v2。
3. **MonthChampionTile × N** — 每个尺寸(65"/75"/85"/55")的本月 #1,各一块
4. **CategoryShelf** — 横向滚动条:面板类型 / 价格区间 / 新品 / 降价 / 历史归档

### 5.2 距离计算器 (CalculatorWidget)

- 输入:距离(单位切换 imp/metric)
- 输出:Best 尺寸(0.6 比) + Good 尺寸(0.5 比)
- 复用现有 `calculators.ts` 的 `calculateTVSize()` 函数,不动。
- 单位切换、+/-、长按、滑块全部保留(现有交互合理)。
- **变化点**:不再有 Best/Good "投票" 按钮。Best/Good 显示为两个尺寸选项,各带 "进入 X" 链接的胶囊按钮。

### 5.3 擂台页 (`/tv/[size]`)

```
┌──────────────────────────────────────────────────────────┐
│  ← 返回首页    65"   切到 55" |   距离 3.0m  [调整]      │ ← 粘性顶栏
├──────────────────────────────────────────────────────────┤
│                                                          │
│  2026 年 12 月 · 65" 主流 12 款                          │
│  选你想买的一台                                          │
│                                                          │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                    │
│  │ LG G4│ │X90L  │ │ C4   │ │A95L  │                    │
│  │ MLA  │ │M-LED │ │ OLED │ │QD-OL │                    │
│  │ 22k  │ │16k 38%│ │18k 22│ │ 25k │                    │
│  │ 18%  │ │       │ │ ← 你  │ │ 12% │                    │
│  └──────┘ └──────┘ └──────┘ └──────┘                    │
│  ... (12 张卡)                                           │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

- **粘性顶栏**:计算器折叠态,始终可见距离 + 尺寸切换。
- **网格**:桌面 4 列 / 平板 3 列 / 移动 2 列。每张卡:Logo + 型号 + 面板类型 + 价格 + 得票率条 + (若投了)"← 你" 标记。
- **点卡 = 投票**。投完滚到反驳面板。

### 5.4 反驳面板 (RebutPanel)

- 沿擂台页下方展开,而不是新页面(用 framer-motion `AnimatePresence` 滑入)。
- 三种状态:
  - **群众 = 你**:小庆祝条 "你和 38% 同距离买家一致"。下面照样列 3 条该型号的优点。
  - **群众 ≠ 你**:橙青光晕大横幅 → 3 条群众反驳理由 → 2 条"也有人坚持像你"理由 → 操作按钮组。
  - **数据稀疏**(本月初):平铺"投出第一票" + 显示本月已投票人数。
- 操作按钮:`[坚持 X]` / `[改投 Y]` / `[看更多型号]`(scrolls back to grid)。

### 5.5 1v1 详细对比页 (`/tv/pk/[a]-vs-[b]`)

从擂台的"对比"按钮触发,或直接 SEO 落地。

```
LG C4 65" ─── VS ─── Sony X90L 65"
[规格表对比]    [群众 22-38]    [价格走势]
[反驳理由扩展版]    [双方支持者评论摘要]
[投这一对]
```

每个 1v1 对子是独立 SEO 页面,内容长(~800 词,AI 生成)。

### 5.6 归档页 (`/tv/archive`, `/tv/archive/[year-month]`)

- 索引页:按年月时间轴罗列每月冠军(每个尺寸都列)。
- 单月页:该月每个尺寸的冠军 + 最终票数 + 当月 1v1 战报回顾。
- 归档页面是**长期 SEO 资产**,内容由 AI skill 在月底跑一次性写入。

---

## 6. 数据模型

### 6.1 新表

```sql
-- 每月每个尺寸每个地区的主流名单(skill 写入,site 只读)
CREATE TABLE arena_lineups (
  id SERIAL PRIMARY KEY,
  year_month VARCHAR(7) NOT NULL,    -- e.g. '2026-12'
  size_inches INTEGER NOT NULL,       -- 65, 75, 85, 55
  region VARCHAR(10) NOT NULL,        -- 'zh-CN' | 'en-US'
  tv_product_ids INTEGER[] NOT NULL,  -- ordered, 主流 12 款
  generated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE (year_month, size_inches, region)
);

-- 每台 TV 每月每个距离桶的反驳理由(skill 写入,site 只读)
CREATE TABLE arena_rebuttals (
  id SERIAL PRIMARY KEY,
  tv_product_id INTEGER NOT NULL REFERENCES tv_products(id),
  year_month VARCHAR(7) NOT NULL,
  region VARCHAR(10) NOT NULL,
  distance_bucket VARCHAR(20) NOT NULL,  -- 'close'|'near'|'typical'|'far'|'theater'
  reasons_for JSONB NOT NULL,    -- [{icon, headline, mention_count}, ...]
  reasons_against JSONB NOT NULL,
  generated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE (tv_product_id, year_month, region, distance_bucket)
);

-- 用户的品牌投票(每 session 一行,改投走 UPSERT)
CREATE TABLE arena_votes (
  id SERIAL PRIMARY KEY,
  session_id VARCHAR(64) NOT NULL,
  year_month VARCHAR(7) NOT NULL,
  size_inches INTEGER NOT NULL,
  region VARCHAR(10) NOT NULL,
  distance_bucket VARCHAR(20) NOT NULL,
  tv_product_id INTEGER NOT NULL REFERENCES tv_products(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE (session_id, year_month, size_inches, region)
);

CREATE INDEX idx_arena_votes_aggregate
  ON arena_votes (year_month, size_inches, region, distance_bucket, tv_product_id);
```

### 6.2 既存表 — 处理方式

| 表 | 处理 |
|---|---|
| `users` | 保留 |
| `tv_products` | 保留(skill 维护,需扩展字段?见 6.3) |
| `monitor_products` | 保留,v1 不动 |
| `guides` | 保留 |
| `page_analytics` | 保留 |
| `tv_votes` | 保留作历史,**不再写入**(代码层移除写入路径) |

### 6.3 `tv_products` 字段扩展(可能需要)

为支持 AI skill 抓取的额外信息:

```sql
ALTER TABLE tv_products
  ADD COLUMN slug VARCHAR(100) UNIQUE,         -- e.g. 'sony-x90l-65' for URLs
  ADD COLUMN review_sources JSONB,             -- [{site, url, score, date}]
  ADD COLUMN spec_summary JSONB,               -- {panel, refresh, hdr, gaming, ...}
  ADD COLUMN active_in_regions VARCHAR(10)[];  -- ['zh-CN', 'en-US']
```

### 6.4 聚合查询模式

擂台得票率每次刷新都从 `arena_votes` 实时算:

```sql
-- 65" 在 typical 距离桶,本月,中国大陆,各机型得票率
SELECT
  tv_product_id,
  COUNT(*) AS votes,
  ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct
FROM arena_votes
WHERE year_month = '2026-12'
  AND size_inches = 65
  AND region = 'zh-CN'
  AND distance_bucket = 'typical'
GROUP BY tv_product_id
ORDER BY votes DESC;
```

→ 给这个查询做 5 分钟的 runtime cache(Vercel Runtime Cache),tag 为 `arena:65:zh-CN:typical:2026-12`,投票时 `updateTag` 失效。

---

## 7. 外部依赖 — AI Research Skill

**Skill 不在 v1 范围,但 site 需要约定 schema。**

### 7.1 Skill 责任

- 每月 1 日:为每个 `(size, region)` 组合产出 `arena_lineups` 一行(12-15 款主流)。
- 每月 1 日 + 每周(可选):为每个 `(tv_product_id, region, distance_bucket)` 组合产出 `arena_rebuttals`(reasons_for + reasons_against,各 3-5 条)。
- 每月 1 日:为上月每个 `(size, region)` 生成 archive page 内容(MDX/Markdown)。**v1 archive 页内容来源**:动态从 `arena_votes` + `tv_products` + `arena_rebuttals` 即时聚合,**不引入新表**。skill 写长文 archive 的需求推到 v2。

### 7.2 Skill ↔ Site 接口约定

| Field | Type | Skill 责任 | Site 读取 |
|---|---|---|---|
| `arena_lineups.tv_product_ids` | INT[] | 按 popularity desc 排序 | 直接 SELECT 后 JOIN `tv_products` |
| `arena_rebuttals.reasons_for` | JSONB | `[{icon, headline, mention_count, sources}]` | RebutPanel 渲染 |
| `arena_rebuttals.reasons_against` | JSONB | 同上 | RebutPanel 渲染 |

**Site 的容错**:
- 没有 `arena_lineups` 行 → 显示 "本月榜单生成中...请明天再来"
- 没有 `arena_rebuttals` 行 → 投票仍可进行,反驳面板显示"理由总结中..."(用 spec 表简化版替代)

### 7.3 Skill spec 单独立项

Skill 设计另开 spec,文件名预留:`2026-XX-XX-arena-skill-design.md`。本 spec 仅锁定接口表。

---

## 8. 投票语义

### 8.1 身份

- 匿名,通过 `getOrCreateSessionId()`(已存在,localStorage)区分用户。
- 不要求登录。
- 同一 session 在同一 `(year_month, size, region)` 下只占一行(UPSERT)。

### 8.2 改投

- 用户任意时刻可点其他机型 → UPSERT,更新 `tv_product_id` 和 `updated_at`。
- 历史改投不记录(简单优先;若以后做"被反驳改投率"分析再扩列)。

### 8.3 反作弊(v1 最小)

- 单 session 单票(已天然防多投)。
- IP 限流:`POST /api/arena/vote` 每 IP 每分钟 ≤ 30 次。
- 同 session 改投 throttle:5 秒一次(防止误触或客户端 bug 刷)。
- 禁止 server-to-server 调用(Origin 检查)。
- 长期看再上 Vercel BotID(部署级)拦机器人,**不在 v1**。

### 8.4 区分自己 vs 群众

- 用户的 vote 也参与该 `(year_month, size, region, distance_bucket)` 的聚合,但**界面把自己的票从 X% 中扣除**展示("38% — your vote counted")。
- 或者更简单:展示自然聚合的 38%,在 UI 上标记 "← 你"。**采用后者**(更易实现且诚实)。

---

## 9. 错误 / 边缘情况

| 场景 | 处理 |
|---|---|
| 月初前 3 天数据稀疏 | 反驳页 fallback 文案:"12 月赛道刚开,你的票暂未被反驳"+ 仍显示该型号的优点 |
| Skill 上月失败,本月名单缺失 | Banner: "本月名单生成延迟,先看上月榜",并自动 fallback 到 `year_month - 1` |
| 用户输入距离超出推荐范围 | 计算器照常推荐边界尺寸(42" 或 115"),擂台若该尺寸无主流名单(罕见尺寸如 100"),回落到最近主流尺寸(85") |
| 网络断 | localStorage 暂存最近一票,恢复后异步 sync |
| 一个机型在某月跌出主流(下架) | 不渲染卡。归档页历史快照保留。 |
| 用户在多个尺寸都投了票 | OK,不同尺寸是不同 row(`size_inches` 在 UNIQUE 里) |
| 用户改语言(EN ↔ ZH) | region 切换 → 显示对应名单,localStorage 中的"我的票"在另一 region 重新可投(不同 region 是不同赛事) |

---

## 10. 测试策略

### 10.1 单元测试

- `calculators.ts`:Best/Good 数学(现有,保留)
- `distanceBucket(distanceMeters: number) → BucketKey`:5 个桶的边界(0.0, 1.5, 2.5, 3.5, 5.0, 100)
- `aggregateVotes()`:百分比四舍五入,空数据返回空数组

### 10.2 集成测试

- `POST /api/arena/vote` 第一次投 → INSERT 一行
- `POST /api/arena/vote` 同 session 第二次投不同机型 → UPDATE 同一行,votes 总数不变,机型分布变
- `GET /api/arena/lineup?size=65&region=zh-CN&yearMonth=2026-12` → 返回 12 个 tv_product 卡片完整数据

### 10.3 E2E (Playwright)

- 完整流:输入距离 → 看到 65" → 进擂台 → 点 LG C4 → 看到反驳 → 改投 Sony X90L → 验证 localStorage 和 DB 都更新
- 双语切换:中→英,擂台机型名单 + 文案全部切换
- 移动端 viewport(390 × 844):Bento 重排为单列,投票卡可点

### 10.4 视觉回归

- 关键页面截图:首页 / 65" 擂台 / 反驳态 / 归档页
- Chromatic 或 Playwright `toHaveScreenshot` 保底

---

## 11. 实现技术栈与现有代码

### 11.1 技术栈(沿用 + 新增)

| 层 | 技术 | 状态 |
|---|---|---|
| 框架 | Next.js 16 App Router | 沿用 |
| 渲染 | 主要用 RSC + Server Actions,client island 仅交互组件 | **改造**(现在大部分是 `'use client'`)|
| 样式 | Tailwind v4 + CSS 变量 | 沿用,但 token 重换 |
| 动效 | Framer Motion | 沿用 |
| DB | Postgres + Drizzle ORM | 沿用 |
| 缓存 | Vercel Runtime Cache(带 tag 失效)| **新增** |
| 认证 | NextAuth v5 (admin only) | 沿用 |
| 部署 | Vercel(Fluid Compute, Node.js 24)| 沿用 |
| AI | (skill 内部,site 不直接调)| skill 用 Vercel AI Gateway |

### 11.2 渲染策略

- `/`、`/tv/[size]`、`/tv/archive/*`、`/tv/pk/*`:RSC 默认,完整 metadata + JSON-LD。
- 计算器输入、投票、反驳面板:client island(`'use client'`)。
- 计算器结果可以推到 URL search params(`?d=3.0m`),便于分享 + SEO。

### 11.3 现有代码迁移

| 现有 | v2 处理 |
|---|---|
| `src/app/page.tsx`(`HeroSection` + `FeatureCards` + `GuideGrid`)| 完全替换为 Bento 首页 |
| `src/app/tv/page.tsx` | 拆为 `/tv/[size]/page.tsx`(server component) + `<ArenaClient />`(client island)|
| `src/app/monitor/page.tsx` | **不动** |
| `src/components/tv/TVResultCards.tsx`(原 Best/Good PK)| 删除 |
| `src/lib/calculators.ts` | 保留,只用 `calculateTVSize` |
| `src/lib/i18n/*` | 保留;新增擂台 / 反驳 / 归档文案 keys |
| 玻璃拟态 CSS(`--glass-surface` 等)| 全部新 token 替换;旧 token 移除 |

---

## 12. 路线图与 Out-of-Scope

### v1(本 spec 范围)

- ✅ 首页 Bento + Cinematic OLED 视觉
- ✅ `/tv/[size]` 擂台 + 投票 + 反驳
- ✅ `/tv/pk/[a]-vs-[b]` 1v1 详细页
- ✅ `/tv/archive` 归档
- ✅ `arena_*` 表 + API endpoints
- ✅ 双语(EN + ZH)
- ✅ 多区域(zh-CN + en-US)的 lineup 分离

### v2(下批)

- Monitor 用同套机制重做
- 用户登录 / 收藏
- 用户评论 + AI 评论聚合
- "Today's Duel"(目前只是首页 tile 的占位,真正机制 v2 实现)
- 邮件订阅 + 月度归档推送

### v3 及以后

- 跨尺寸"价值最优"算法
- 价格追踪(Keepa 风格)
- 用户提名机型上榜
- Vercel BotID 防刷

---

## 13. 设计依据档案

可视化讨论稿存档(brainstorm 阶段):
- `.superpowers/brainstorm/65511-1779218527/content/pk-ux.html` — 早期 3 种 PK 形态
- `.superpowers/brainstorm/65511-1779218527/content/pk-ux-v2.html` — 4 个不同方向
- `.superpowers/brainstorm/65511-1779218527/content/crowd-rebut-flow.html` — 最终采纳的 3 屏流程
- `.superpowers/brainstorm/65511-1779218527/content/ia-layout.html` — Bento IA 比选
- `.superpowers/brainstorm/65511-1779218527/content/visual-vibe.html` — Cinematic OLED 视觉锚定

---

## 14. 未尽事项 / Open Questions

1. **首页 Today's Duel tile** —— v1 是占位(显示当月任选一对 1v1),还是真做轻量版(24h 限时但无 WebSocket)?**默认占位**,实现成本最低。
2. **改投是否限频** —— 用户能否 1 分钟内改 10 次?目前 spec 无限制,但聚合查询每改一次都重算可能浪费。建议加 5 秒 client-side throttle。
3. **AI skill 的 "mention_count"** —— 是真实来自评测站抓取的统计,还是 LLM 估算?需在 skill spec 里明确。
4. **`distance_bucket` 5 桶够不够?** —— 极端情况(0.8m 桌面 vs 1.4m 桌面)都进 `close` 桶,粒度可能不够。**v1 5 桶,看数据再细化。**
5. **机型 slug 命名权威** —— 由 skill 生成 + 写入 `tv_products.slug`,site 不本地化。若两台机型撞 slug(eg 不同代号的同名),skill 加后缀 `-v2`。
