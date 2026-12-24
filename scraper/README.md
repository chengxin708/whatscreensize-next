# 自动抓价程序（NAS 和办公室两台机器一起跑）

每天 3 次（纽约时间 06:15 / 12:15 / 18:15，各随机延后 0–40 分钟）检查目录里每台电视、显示器、支架在
Amazon、Best Buy、厂商官网、Walmart、P.C. Richard 的价格（网站上五处都列出来，Amazon 排最前，大字显示其中最低的），写进仓库的 `data/prices/`，提交并推送到 GitHub 的 `main`。
Vercel 发现新提交后自动重新部署，网站价格就更新了。

```
NAS（Docker 容器）  ─┐
                     ├─ git push ─▶ GitHub (main) ─ 自动部署 ─▶ Vercel 静态网站
办公室（计划任务）  ─┘
   ▲
   └── 每次读 data/catalog/{tvs,monitors,accessories}.json 决定查哪些商品
```

## 两台机器怎么分工

两台机器的出口 IP 不同。每一轮，全部商品按型号分成两半，一台抓一半；下一轮两半对调。
所以每家商店从每个 IP 只收到一半的请求，而每个商品每轮都有人抓。

- 一台关机或某家商店当轮把它拦了：它那一半这轮没抓到，下一轮自动轮到另一台。
- 配置：两台的 `.env` 里 `SHARD` 分别是 `0/2` 和 `1/2`，`RUN_AT`、`RUN_TZ` 必须一样。只有一台时 `SHARD` 留空。
- 两台几乎同时推送也没关系：后推的那台会先取回对方的结果，再把自己的合并进去重推。
- 提交说明里带机器名，例如 `chore(prices): 2026-12-02 — 97 prices (nas)`，在 GitHub 提交记录里能看到哪台在干活。

## 各商店怎么拿价格

| 商店 | 方式 | 说明 |
|---|---|---|
| Best Buy | 无头浏览器搜型号；有 `BESTBUY_API_KEY` 时改用官方 API | 搜索页的标题常常不写型号（海信只写“U8 Series (2025)”），所以按“品牌 + 尺寸 + 系列 + 年份”认。官方 API 按型号精确查，免费，用公司邮箱在 developer.bestbuy.com 申请，拿到后填进两台机器的 `.env` |
| Amazon | 有商品编号（ASIN）的直接读商品页；没有的先搜型号 | 搜索页对普通请求只返回一个“先运行脚本”的验证页，所以搜索走无头浏览器；搜到一次后记住 ASIN，以后只读商品页 |
| 厂商官网 | 普通请求读目录里的官网页面（`officialUrl`） | LG、三星、索尼、TCL 的页面结构化数据里带每个尺寸的价格；其他尺寸的页面从页面里的链接找，或按型号换出地址，页面上的型号对得上才采用。海信、Vizio 官网不卖货，没有价格 |
| Walmart | 普通请求读搜索结果 | 商品页有人机验证，搜索页通常能用；被拦就当轮跳过 |
| P.C. Richard | 普通请求读搜索结果 | 每个商品一块，带它自己的型号代码、价格和原价；主要卖电视 |

只收单台新机的价格：标题写明套装（2 Pack 等）或翻新、二手（Restored、Renewed、Refurbished、Open Box、Pre-owned、Used）的一律跳过，
规则在 `src/match.ts` 的 `isOneNewUnit`，五家共用。Walmart 的翻新机只写 “Restored”，而且同一个商品编号会在新机和翻新机之间切换。
如果翻新价已经写进了价格文件，在仓库根目录运行 `node scripts/clean-used-prices.mjs --write` 清掉，可以重复运行。

任何一家出现验证码，程序会在当轮停用这家，其它照常。抓失败不会覆盖旧价格；
网站上超过 3 天没成功更新的价格不会当作“今日价格”显示。

## 推送用的密钥

每台机器有一把自己生成的部署密钥（deploy key），私钥只在那台机器上，只能读写这一个仓库。
在 GitHub 仓库的 Settings → Deploy keys 里能看到两把，删掉哪一把，哪台机器就不能再推送。

也可以改用令牌：`GIT_REMOTE=https://x-access-token:<令牌>@github.com/<用户>/<仓库>.git`
（fine-grained token，只选这个仓库，权限只给 Contents: Read and write），此时不需要 `GIT_SSH_KEY`。

## 安装

配置都在各自机器的 `.env`（照 `.env.example` 填），它和密钥都不进仓库。

**有 Docker 的机器（NAS）**

1. 把 `scraper` 文件夹放到机器上，建 `key` 子文件夹，在里面生成密钥：
   `ssh-keygen -t ed25519 -N "" -f key\id_ed25519`
2. 把 `key\id_ed25519.pub` 的内容加到 GitHub 仓库的 Deploy keys，勾选 Allow write access。
3. `copy .env.example .env`，填 `MACHINE`、`SHARD`、`GIT_REMOTE`。
4. `docker compose up -d --build`，看日志：`docker logs -f wss-price-scraper`

**没有 Docker 的 Windows 机器（办公室，需要 Node 22+ 和 Git）**

1. 把 `scraper` 文件夹放到 `C:\wss-scraper\app`，照 `.env.example` 写 `.env`
   （`REPO_DIR=C:/wss-scraper/repo`，`GIT_SSH_KEY=C:/wss-scraper/key/id_ed25519`）。
2. 管理员 PowerShell 里运行 `powershell -ExecutionPolicy Bypass -File windows\install.ps1`。
   它会装依赖和浏览器、生成密钥、注册开机自启的计划任务“WSS price scraper”，最后打印公钥。
3. 把公钥加到 GitHub 的 Deploy keys（Allow write access），然后启动任务：
   `Start-ScheduledTask -TaskName 'WSS price scraper'`。日志在 `C:\wss-scraper\logs\scraper.log`。

## 改了代码以后更新到机器上

在自己电脑上（能 ssh 到那台机器）：

```
scraper/deploy.sh <ssh 主机名> docker 'C:\Users\<用户>\wss-scraper'    # NAS：重建镜像并重启容器
scraper/deploy.sh <ssh 主机名> task   'C:\wss-scraper\app'              # 办公室：重装依赖并重启计划任务
```

## 监控：两台机器有没有在抓

每台机器跑完一整轮，会把自己那一条写进 `data/prices/status.json`（和价格一起提交）。给监控工具看这两个地址：

- 仓库里的原件：`https://raw.githubusercontent.com/chengxin708/whatscreensize-next/main/data/prices/status.json`
- 网站上的副本：`https://www.myscreensizecalculator.com/status.json`（多一个 `builtAt`，是这次部署的构建时间）

```json
{
  "machines": {
    "nas": {
      "startedAt": "…", "finishedAt": "…",
      "nextRunBy": "…",
      "skus": 120, "ok": 265, "failed": 277,
      "blocked": [],
      "stores": { "amazon": { "ok": 70, "failed": 50 }, "…": {} }
    },
    "office": { "…": "…" }
  }
}
```

怎么判断：

- **机器停了**：现在的时间已经过了它的 `nextRunBy`（下一轮的排定时间 + 最长随机延后 + 4 小时）。
- **被商店拦了**：`blocked` 里有商店名。
- **某个商店抓不到了**：`stores` 里它的 `ok` 是 0。`failed` 多是正常的，大部分是那家店不卖这个型号。
- **网站没跟着更新**：原件里的 `finishedAt` 比网站副本的新，而且已经过去半小时以上。

只抓一部分的手动运行（`--only`、`--limit`、`--slug`、`--kind`）不会改这个文件。

办公室那台只靠 Wi-Fi 上网，网卡驱动崩过（2026-12-07，机器开着却断网 16 小时）。上面另装了计划任务"WSS network watchdog"（`windows/netwatch.ps1`，每 5 分钟、以 SYSTEM 身份运行）：路由器连不上 10 分钟就重启 Wi-Fi 网卡，再过 30 分钟还不通就重启电脑（6 小时内最多一次）；只是外网断、路由器还通时什么都不做。日志在 `C:\wss-scraper\logs\netwatch.log`，只在出事时才写。换了机器重装用 `windows/install-netwatch.ps1`。

## 手动跑、本机测试

```
# NAS 上立刻跑一轮自己那一半（不等到整点）
docker compose run --rm price-scraper npx tsx src/main.ts --once
# 立刻把全部商品跑一遍，不分工
docker compose run --rm price-scraper npx tsx src/main.ts --once --shard=0/1

# 办公室（Windows）上立刻跑一轮：常驻任务占着 scraper.log，所以输出要写到别的文件，不要用 run.cmd
cd /d C:\wss-scraper\app && set PLAYWRIGHT_BROWSERS_PATH=C:\wss-scraper\browsers
node --env-file=.env --import tsx src/main.ts --once < nul > C:\Temp\wss-once.log 2>&1

# 自己电脑上
cd scraper && npm install
npx tsx src/main.ts --once --no-git --only=amazon --limit=3   # 只改本地 ../data，不提交
npx tsx src/main.ts --once --dry-run --limit=3                # 只打印，不写文件
npx tsx src/main.ts --once --dry-run --slug=lg-c6-65          # 只看某一个商品
```

## 加新电视

编辑仓库根目录的 `data/catalog/tvs.json`，在对应系列的 `skus` 里加一行
`{ "size": 65, "model": "OLED65C6PUA", "msrp": 2699 }`，提交即可。下一轮会自动开始抓它的价格。
