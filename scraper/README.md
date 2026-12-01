# 每日抓价程序（跑在家里 NAS 上）

每天 3 次（纽约时间 06:15 / 12:15 / 18:15，各随机延后 0–40 分钟，可用 `RUN_AT` 修改）检查目录里每台电视、显示器、支架在 Best Buy、Amazon、Walmart 的价格，
写进仓库的 `data/prices/`，提交并推送到 GitHub。Vercel 发现新提交后自动重新部署，网站价格就更新了。

```
NAS 容器 ──git push──▶ GitHub (main) ──自动部署──▶ Vercel 静态网站
   ▲                                           
   └── 每次读 data/catalog/{tvs,monitors,accessories}.json 决定查哪些商品
```

## 各商店怎么拿价格

| 商店 | 方式 | 说明 |
|---|---|---|
| Best Buy | 无头浏览器搜型号；有 `BESTBUY_API_KEY` 时改用官方 API | 官方 API 免费，用公司邮箱在 developer.bestbuy.com 申请 |
| Amazon | 普通请求读商品页 | 第一次按型号搜索拿到 ASIN，之后每天直接查商品页 |
| Walmart | 普通请求读搜索结果 | 商品页有人机验证，搜索页通常能用；被拦就当天跳过 |

任何一家出现验证码，程序会在当天停用这家，其它照常。价格失败不会覆盖旧价格；
网站上超过 3 天没成功更新的价格不会当作“今日价格”显示。

## 第一次部署

1. **GitHub 令牌**：GitHub → Settings → Developer settings → Fine-grained tokens → 新建，
   只选这个仓库，权限只给 **Contents: Read and write**，有效期按需。
2. 把 `scraper` 文件夹放到 NAS 上（或在 NAS 上 clone 整个仓库）。
3. 在 `scraper` 目录复制配置：`copy .env.example .env`，填 `GIT_REMOTE`：
   `https://x-access-token:<令牌>@github.com/<用户>/<仓库>.git`
4. 启动：`docker compose up -d --build`
5. 看日志：`docker logs -f wss-price-scraper`

想立刻跑一遍（不等到早上）：

```
docker compose run --rm price-scraper npx tsx src/main.ts --once
```

## 本机测试

```
cd scraper && npm install
npx tsx src/main.ts --once --no-git --only=amazon --limit=3   # 只改本地 ../data，不提交
npx tsx src/main.ts --once --dry-run --limit=3                # 只打印，不写文件
```

## 加新电视

编辑仓库根目录的 `data/catalog/tvs.json`，在对应系列的 `skus` 里加一行
`{ "size": 65, "model": "OLED65C6PUA", "msrp": 2699 }`，提交即可。第二天早上会自动开始抓它的价格。
