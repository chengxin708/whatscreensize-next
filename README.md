# My Screen Size Calculator

按观看距离推荐电视尺寸，再推荐这个尺寸值得买的具体型号；按眼睛到屏幕的距离和用途推荐显示器。
价格每天从 Best Buy / Amazon / Walmart 更新。另有中英文选购指南。英文在 `/`，中文在 `/zh`。

导航：电视尺寸（首页计算器 + `/tv-size/*` 距离页）/ 电视推荐（`/tv/[尺寸]`）/ 显示器（`/monitor`、`/monitor/[型号]`）/ 指南。

## 结构

- **纯静态网站**（Next.js `output: 'export'`），没有数据库、没有服务器端接口。
- **数据都在 `data/`**：
  - `data/catalog/tvs.json`：电视系列和型号、规格（手动维护）
  - `data/catalog/monitors.json`：显示器型号和规格（手动维护）
  - `data/prices/offers.json`：每个型号在各商店的最新价格（NAS 每天写）
  - `data/prices/history.json`：每个型号每天的最低价（NAS 每天写）
- **每日价格**：`scraper/` 是跑在 NAS 上的 Docker 程序，见 [scraper/README.md](scraper/README.md)。

## 推荐逻辑

- **尺寸**（`src/lib/calculators.ts`）：按视场角计算，30° 为舒适（SMPTE），36° 为沉浸（THX），取整到常见尺寸并向上取。
- **评分**（`src/lib/reco/scoring.ts`）：从规格算五项分数（对比度、亮度、流畅度与游戏、HDR 格式、画面处理），按用途加权。
- **三台推荐**：画质最好 = 预算内分数最高；最划算 = 分数与前者差 1 分以内、比它便宜的电视里最便宜的；省钱之选 = 价格不超过“最划算”60% 的电视里分数最高的。
- **显示器**（`src/lib/reco/monitorScoring.ts`）：清晰度按“你的距离需要多少 PPI”算（1 角分），另有流畅度、对比度、HDR、色彩、接口（USB-C 供电/KVM）、屏幕空间，按用途加权；挑三台的规则和电视相同。
- **价格判断**（`src/lib/pricing/stats.ts`）：和过去 90 天比较，标出“90 天最低”“低于平时”“高于平时”。
- **指南**：英文在 `src/content/guides/`，中文译文在 `src/content/guides/zh/`，没有译文时中文页显示英文并把 canonical 指向英文页。

## 给 AI 搜索看的内容（GEO）

- `/llms.txt`：网站地图加关键事实（尺寸公式、评分方法、价格来源、各尺寸推荐），`/llms-full.txt` 再加上所有对照表、评分方法和全部指南全文。两者都由 `src/lib/llms.ts` 用和页面相同的计算和数据生成。
- `robots.txt` 对所有爬虫开放，并点名允许 ChatGPT、Claude、Perplexity、Gemini、Copilot、Apple 等 AI 爬虫。
- 每页都有 Organization 和 WebSite 结构化数据（固定 `@id`），产品页的 Product 带规格，指南页的 Article 带发布和更新日期。
- 指南的日期来自 `src/content/guides/dates.json`（git 历史），改完指南跑 `node scripts/guide-dates.mjs` 更新。计算器页的文字改了，把 `src/lib/i18n/info.ts` 里的 `PAGES_UPDATED` 改成当天，sitemap 用它作为更新时间。
- `npm run build` 结束后，`scripts/set-zh-lang.mjs` 把导出的中文页 `<html lang>` 改成 `zh-CN`，不跑 JavaScript 的爬虫也能认出是中文。

## 开发

```
npm install
npm run dev          # http://localhost:3000
npm run test:run     # 单元测试（含抓价程序）
npm run test:e2e     # 端到端测试
npm run build        # 生成静态站点到 out/
```

环境变量（都可选）：
- `NEXT_PUBLIC_SITE_URL`：正式域名，用于 canonical 和 sitemap
- `NEXT_PUBLIC_GA_ID`：Google Analytics 测量 ID
- `NEXT_PUBLIC_ADSENSE_CLIENT`：Google AdSense 发布商 ID（已默认内置 `ca-pub-3507796638578704`，设为空字符串可关闭）
- `NEXT_PUBLIC_ADSENSE_SLOT`：默认展示广告单元 Slot ID（可选按位置单独指定 `NEXT_PUBLIC_ADSENSE_SLOT_GUIDE` / `NEXT_PUBLIC_ADSENSE_SLOT_DISTANCE`）
