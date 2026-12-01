# My Screen Size Calculator

按观看距离推荐电视尺寸，再推荐这个尺寸值得买的具体型号，附每天更新的 Best Buy / Amazon / Walmart 价格。
也有显示器尺寸与分辨率计算器和选购指南。英文在 `/`，中文在 `/zh`。

## 结构

- **纯静态网站**（Next.js `output: 'export'`），没有数据库、没有服务器端接口。
- **数据都在 `data/`**：
  - `data/catalog/tvs.json`：电视系列和型号、规格（手动维护）
  - `data/prices/offers.json`：每个型号在各商店的最新价格（NAS 每天写）
  - `data/prices/history.json`：每个型号每天的最低价（NAS 每天写）
- **每日价格**：`scraper/` 是跑在 NAS 上的 Docker 程序，见 [scraper/README.md](scraper/README.md)。

## 推荐逻辑

- **尺寸**（`src/lib/calculators.ts`）：按视场角计算，30° 为舒适（SMPTE），36° 为沉浸（THX），取整到常见尺寸并向上取。
- **评分**（`src/lib/reco/scoring.ts`）：从规格算五项分数（对比度、亮度、流畅度与游戏、HDR 格式、画面处理），按用途加权。
- **三台推荐**：画质最好 = 预算内分数最高；最划算 = 分数与前者差 1 分以内、比它便宜的电视里最便宜的；省钱之选 = 价格不超过“最划算”60% 的电视里分数最高的。
- **价格判断**（`src/lib/pricing/stats.ts`）：和过去 90 天比较，标出“90 天最低”“低于平时”“高于平时”。

## 开发

```
npm install
npm run dev          # http://localhost:3000
npm run test:run     # 单元测试（含抓价程序）
npm run test:e2e     # 端到端测试
npm run build        # 生成静态站点到 out/
```

环境变量（都可选）：`NEXT_PUBLIC_SITE_URL`（正式域名，用于 canonical 和 sitemap）、`NEXT_PUBLIC_GA_ID`。
