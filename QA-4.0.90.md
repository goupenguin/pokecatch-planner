# 4.0.90 · VX565 修复地下自动换队、同步 0.6.332 天气章节超级团战并合入 VX561 死号转糖与 VX562 求解器根治

基线 `58cc595`（含 `4.0.89` 与 `0.6.332` 章节超级团战天气资讯更新），开发分支 `side/VX565-ug-autoswitch-06332`（同时合入已就绪的远端候选 `origin/side/VX561-dead-shiny-candy` `6a2ddf1` 与 `origin/side/VX562-solver-groundtruth` `db50d81`）。开工与发版前均已读取远端 `handoff/discord-intel:DISCORD-HANDOFF.md` 最新提交 `6ec2df3`，并核对远端/本地并行分支（`side/VX564-taste-deficit-guard` 尚为未提交草稿，按第 0/4 节明确延期至后续版本，不阻塞本轮急救发版）。全程使用本地公开 `0.6.332`（`app.c66a5bfb29.js` / `e2057e16bb`）客户端资源、合成存档及断网拦截双浏览器测试，存档严格只读，未操作真实账号，未新增自动挂机。

## 27、28、30、31、32 · 修复地下通道自动换队全链路中断（`VX565`）

- **修复自有地下选队中途存盘误停（`chrome/game.js`）**：
  - `preparePicker` 原 `valid()` 在拖放中途逐格调用 `snapshot20()` 并强校验 `saveApplied === saveSequence`；游戏在放入第 1 格后同步 `F.save()` 或巨人洞窟每 3 秒自动存盘会导致短暂 `saveApplied !== saveSequence`，直接触发「换队暂停 · 已停止自动选队」。改为仅在启动前做 `snapshot20()` 严格核对，拖放进行中（`session.running`）放宽为 `saveSnapshot`，最终仍由 `settle214` 与落盘后逐格回执核对实际保存队序。
- **修复后台巨人洞窟升级/抓宠打断地下自动换队与循环重算（`chrome/game.js`）**：
  - 新增 `ugBayStable565` 与 `core565` 稳态核对，接入 `friendLane472`、`batchFriends514`、`batch8` 及 `solve161` 双键活缓存，忽略地下选队无关的巨人洞窟野生抓宠与冒险乘客升级造成的 `save.raw` 变动，不再误报「战斗条件已变化 · 保留原队」「等待好友时队伍有变化」「规划已更新」或死循环重跑 `solve161`。
- **修复 Chrome 扩展隔离环境地下换出在用借宠与单槽批量阻断（`chrome/game.js`）**：
  - Chrome 扩展内容脚本运行在隔离世界（`window.Cloud === undefined`），此前在地下打开含原借宠的选队窗准备换成全自有强队或新借宠时，被通用核实门禁误判为不可替换而停住。现针对 `friend472.ug && !keep`（换出旧借宠且目标 `uids` 不保留该旧借宠）新增 `ugReplacingLoan565` 放行路径，并移除 `batchFriends514` 单槽 `!canVerifySingle560` 误拦，同时保留首领/传说等非地下场景的「借宠待核实」保护。
- **修复 `0.6.332` `VGrid` 虚拟列表外层滚动/同物种多行与非中文/在途槽位兼容（`chrome/game.js`、`chrome/core.js`、`chrome/joint-loans.js`）**：
  - `setTeamFindCell` 在重置 `#evt-pc.scrollTop = 0` 时同步重置外层 `.evt-pick.scrollTop = 0`，新增 `scanVGrid565` 按 `scrollHeight` 步进扫描解决同物种超过一屏的虚拟列表漏找；`findGuest` 在查找借宠前先调用 `clearPickerFilters560(picker)` 并将视口外卡片 `scrollIntoView`。
  - `chrome/core.js` 导出 `PCP.ugResolveSlots`；`check8` 与 `doSetEventTeam` 忽略已派出的在途 `under:X` 槽位；`ugThemeOk565` 兼容简体中文/法语/英语主题文案；`heldCards535` 兼容法语 `Nv.` 等级与 `Éq. 1..4` 锁定徽章；超时横幅后仍可点「继续换队」恢复。

## 56、59、77、89 · 同步 `0.6.332` 天气章节超级团体战与全表战斗机制（`VX565` + `VX562`）

- **章节超级团体战自然天气开放与连贯时段合并（`chrome/core.js`、`chrome/game.js`）**：
  - 逐行对齐官方 `0.6.332` `MegaChapters`（`Ot=["rain","snow"]`，`WEATHER.roll(zone, hr) === when`，连续开放最多向后合并 12 小时）：为呆壳兽石（`4|Route 12-13` 雨天）、巨牙鲨石（`39|Route 124` 雨天）、冰鬼护石（`38|Sommet du Mont Mémoria` 雪天）新增 `naturalRaidSlot565`，严格排除暴雨/暴雪（仅自然 `rain`/`snow` 触发）。
  - `PCP.raidEnd445` 改为向后合并连续开放小时（自然天气 + 随机抽取 + 雾莲果，上限 +12h），新增 `PCP.raidSpanStart565`，`bossWindow445` 同步支持多小时合并窗口。
- **`0.6.332` 战斗引擎 910 形态零差异与地下/首领求解器根治（合入 `VX562`，详见 [QA-VX562-solver-groundtruth.md](QA-VX562-solver-groundtruth.md)）**：
  - 同步达克莱伊 `#491` 28 级习得 `dark-void`（移除 `hypnosis`）、毒瓦斯 `poison-gas` 命中 `55 → 75`、`ENG_WX.psyche`、50 个双属性每日团战天气及借宠异色 `borrowedShinyBonus559` 严格判空，对照本地 `0.6.332` 官方包 910 形态种族值与习得表 **0 差异**。
  - 地下为 555 种未预建生态表形态即时合成校准网格 `synthGrid562`，升级多角色覆盖/状态手候选池、逐场 CRN、统一借宠初筛口径与门控 `ugLootEV`；首领改为边际 6 格光环、6v1 队序无关与伤害回映、逐试次 CRN、`bossPlan` 精英 Mega-传说双换及超时 `partial` 截断护栏。

## 57、67、79 · 死号野生异色（≥90%）自动转「抓糖止损」（合入 `VX561`，详见 [QA-VX561-dead-candy.md](QA-VX561-dead-candy.md)）

- 新增 `PCP.wildDeadCandy561` 按 `0.6.33`/`0.6.332` 真实重复异色规则（1 份同族经验糖 / 0 阶同名异色直升等级，修正旧文案 30 糖偏差）自动筛选并排序死序号可转糖路线；双端支持一键「预约转糖」与 `candy561` 预检/结算保护，并精简原生冒险页指引卡片。

## 13、15、93 · 性能对照与整包回归验证

- **性能与减算对照**：
  - **地下 + 首领求解器综合基准（`VX562` 同输入全图鉴 + 60 好友 3 轮交替 A/B 中位数）**：总耗时 `18240.1 ms → 11754.5 ms`（旧值的 **`64.4%`**，减算 **`35.6%`**），其中 60 好友借宠筛选 `7097.2 ms → 1537.6 ms`（`21.7%`，4.6× 提速），6 生态地下最优 `8077.9 ms → 6395.4 ms`（`79.2%`），6 区真实层数 `2018.3 → 2033.0`（`+14.7 层`），超梦精英 V 胜率 `99.40% → 99.80%`。
  - **野生异色预测与救援（`VX561` 同输入 600 只盒宠 7 轮交替中位数）**：高门槛冷态 `29.35 ms → 21.21 ms`（`72.3%`），热态 `20.83 ms → 8.31 ms`（`39.9%`，减算 `60.1%`），总和 `high + dead` 为 `23.27 ms → 11.08 ms`（`47.6%`）。
  - **糖果固定路线对照（`tests/candy442.compare.cjs` 9 轮交替中位数）**：`79.05 ms → 69.55 ms`（`88.0%`）。
- **整包回归实测**：
  - 新增 `tests/autoswitch565.ui.cjs`（Chromium 3/3 + Firefox 3/3 共 **6/6 PASS**：Chrome 隔离环境 `Cloud === undefined` 地下换出在用借宠 + 巨人洞窟升级/抓宠干扰；纯自有地下 180ms 持续存盘 + `.evt-pick` 已滚动 + 24 只同物种 `VGrid` 步进扫描；法语界面 `Nv.`/`Éq.` 多槽位批量换队 + 预点前巨人洞窟抓宠）与 `tests/v06332_565.test.cjs`（**PASS**：400 小时自然雨/雪超级团战、暴雨/暴雪排除、3 小时连贯合并、雾莲果重叠与 `0.6.332` 源码校验）。
  - 合入专项验证：`tests/autoswitch560.ui.cjs`（Chromium 5/5 + Firefox 5/5，**10/10 PASS**）、`tests/regret562.official.cjs`（**6/6 PASS**）、`tests/v0633_559.test.cjs`（**8/8 PASS**）、`tests/wild561.test.cjs`（**4/4 PASS**）、`tests/wild561.ui.cjs`（双端 **2/2 PASS**）、`tests/unified560.test.cjs`（**4/4 PASS**）、`tests/friendcache507.ui.cjs`（双端 **6/6 PASS**）、`tests/weather445.test.cjs`（**PASS**）、`tests/moves440.test.cjs`（**PASS**）。
  - 全量核心回归两轮：`scripts/qa-core441.cjs`（**36/36 × 2 PASS**）、`441–443` 专项（**6/6 × 2 PASS**）、`scripts/qa-ui443.cjs --jobs 4` 双端三视口（**20/20 PASS**）、`candy442.compare` / `qa-parallel` / `qa-ui443` / `qa-release443` / `qa-regressions519`（340 项历史校验）及 `scripts/verify-release.cjs` 与 `python scripts/knowledge.py --check` 全部通过。
- **未测项与后续**：
  - 安卓手机/平板真机耗电、触控手势与线上服务端 `0.6.332` 真实借宠/派遣/雨雪团战/重复异色转糖回执仍待实机验证。
  - `side/VX564-taste-deficit-guard` 未提交草稿及全界面文案/390px 排版瘦身延后至下一版处理。
