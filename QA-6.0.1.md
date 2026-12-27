# QA-6.0.1 · VX601 · 每日闪光团体战「可 +1 多拿一只 vs 拿不了变糖」精准提示

- **版本**：`6.0.1`（`VX601`，基于 `origin/main` `8c7d629` = `6.0.0` + `0.6.34–0.6.342` 资讯）
- **资讯核对**：`origin/handoff/discord-intel` `4f78cab`（官方构建 `0.6.332` / `app.c66a5bfb29.js`，`0.6.34–0.6.342` 无每日闪光团体战留存规则变更）
- **安装包校验**：见 `version.json` / `firefox-version.json` / `updates.json` 固定提交 SHA 与三端 SHA-256

## 1. 改动摘要

1. **官方 `Game.isDup` / `fitsFamily` / `unplaced` 100% 对齐引擎（`chrome/core.js`：`PCP.shinyKeep601`）**：
   - 按官方每日团体战捕获路径（`room = false`，仅 `isDup` 拦截实体入箱）完整计算每只闪光首领能否入箱 `+1`：
     - 计入箱子/队伍/培育屋/地下及在途交换挂单（`capture505.trades`）；
     - 严格按开放地区（`capture505.open` / `travelTo`）判断 `reached` 与卡洛斯超级位 `megaOpen`；
     - 严格隔离联结地区（`link89` / `capture505.to`）与 `ONE_ONLY`（`489`/`17201`）。
   - 精准区分 5 类结果：`可+1·留超级`（下游超级进化留有空位，如卡咪龟 → 超级水箭龟、沼跃鱼 → 超级巨沼怪）、`可+1·箱0只`（图鉴已点亮但箱内目前 0 只本体）、`可+1·可进化`（下游进化形态尚有空位）、`可+1·余位`（家族根形态 `fn=1` 额外余位）以及 `拿不了·变糖`（会直接转为重复糖果）。
2. **重抽建议升级（`chrome/core.js`：`PCP.raids8`）**：
   - 原有图鉴补缺优先级不变（补空白家族 > 补缺失本体 > 家族未齐）；当家族已齐时自动区分「可 +1」与「会变糖」，直接给出 `建议保留 · 本次可+1（重抽会变糖）` / `建议重抽 · 可+1多拿一只（本次会变糖）` / `两侧均可+1` / `两侧均已满会变糖`。
3. **双端界面一致与缓存精确失效（`chrome/game.js`、`chrome/app.js`、`chrome/raid417.js`）**：
   - 游戏内活动页卡片（直接复用启动已缓存的 `wild` 表，0 额外请求）与规划面板六区卡片同步高亮 `可+1·…`（青绿）或 `拿不了·变糖`（浅橘），并在折叠区底部给出 1 行 `可+1（X/6）：…` 汇总；
   - `PCMega417.daily` 缓存键补齐实体异色、在途交换与开放地区字段，抓宠/进化/挂单/撤单即时刷新。

## 2. 自动化验收结果

- `node tests/vx601-raid-keep.test.cjs`：**`5/5 PASS`**（截图 6 水御三家场景 + 根余位/双 Mega/挂单交易/联结隔离/ONE_ONLY/多边兽 + `PCMega417.daily` 缓存失效 + 官方 `0.6.332` `isDup` 5 场景 × 721 物种 **`3605/3605` 0 差异** + Chromium/Firefox × 390/820/1280px UI 零溢出零报错）
- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js --check`：**`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则，0 漂移**
- `node scripts/qa-core441.cjs 6`（两轮连续复跑）：**第 1 轮 `36/36 PASS`、第 2 轮 `36/36 PASS`**
- `node scripts/qa-domain569.cjs --jobs 4`：**`27/27 PASS`**
- `node scripts/qa-ui443.cjs --jobs 3`：**`20/20 PASS`**
- 关联专项回归：`vx600-slot-registry`、`vx600-tab-switch-perf`、`vx600-soak-cdp`、`vx590-panel-coldstart`、`raid440.ui`：**全部 PASS**
- `node scripts/classic-build.cjs --pin`、`node scripts/verify-release.cjs --require-pin`、`python scripts/knowledge.py --check`、`python scripts/check-downloads.py`：**PASS**

## 3. 明确未验证项（如实披露）

- 尚未在真实游戏账号的安卓/iPad 活动页实际捕获验证每日闪光团体战入箱/变糖回执；
- Firefox `.xpi` 仍为未签名 Nightly 包（未执行 AMO 官方签名）；
- 全程严格只读 `gachamon-save-v1`，未新增任何自动挂机。
