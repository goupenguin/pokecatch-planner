# 4.1.0 · VX563 补齐 0.6.332 外围规则、招式审计防噪、全界面文案大瘦身与 390px 手机排版及知识库固化

基线 `473483a`（已正式上线的 `4.0.91` `VX564` 终极毕业总表与统一口味保护，及 `4.0.90` `VX565` 地下自动换队修复与 `0.6.332` 自然雨雪章节超级团战、`VX561` 死号转糖、`VX562` `0.6.332` 910 图鉴零差异与地下/首领求解器根治），发布分支 `release/4.1.0`（合入 `origin/side/VX563-ui-slim-06332` `ee1bbfb`、全界面文案与 390px 样式瘦身及最新 `origin/main` `473483a`）。开工与发版前均已读取远端 `handoff/discord-intel:DISCORD-HANDOFF.md` 最新提交 `6ec2df3`，并与 `origin/main` 逐项去重合并。全程使用本地公开 `0.6.332`（`app.c66a5bfb29.js` / `e2057e16bb`）与 `0.6.32` 客户端资源、合成存档及断网拦截双浏览器测试，存档严格只读，未操作真实账号，未新增自动挂机。

## 29、56、65、77、89 · `0.6.332` 外围规则收口与招式审计防噪

- **黑鲁加石（`houndoominite`）室内夜间掉落（`chrome/data/live.json`、`chrome/data/mega.json`、`chrome/data/route.json`、`chrome/core.js`）**：
  - 按官方 `0.6.331` / `0.6.332` 补齐城都第 9 章广播塔/地下室（`ci:22`，`loopB:17`）室内数据并标记 `"inside": true`，`routeYield175` / `routes7` 放行夜间室内黑鲁加石，同时继续拦截白天及其他室内限时段超级石。
- **世界/NPC 异色交换 `0.6.332` 同步与弹窗减法（`chrome/core.js`、`chrome/trade428.js`）**：
  - `tradeState107` 补 `concurrentMax: 3 / concurrentUsed / concurrentLeft`（对齐 `SHINY_OFFERS = 3`）；`tradeNotes221` 对 `0.6.33+` 切换为 `2 小时内成交`（兼容旧夹具 30 分钟用例）。
  - `trade428.js` 升级为 `0.6.332` 721 物种 `WORLD_SHINY` 热度表 + 卡洛斯 `2026-12-07` 半衰期 18 天热度衰减 + `[0.45, 0.8, 2.5]` 档位与 `tick=[0,20,8,12]` / `slow=min=[0,3,3,12]` / `target=[0,180,90,120]`，删去弹窗第二行冗余提示语。
- **已通关精英 V 重战禁用借宠与构建审计（`chrome/core.js`、`chrome/game.js`）**：
  - `PCP.slim` 透传 `cur.again`，`zoneTeam218` 与 `lendOffers472` 在已通关精英 V 重战（`zone.again`）场景严格排除好友借宠；`AUDITED_BUNDLES558` 将 `6c8ff59690` / `e2057e16bb` 纳入 `0.6.332` 已审计列表。
- **自然雨雪章节超级团战合流（保留 `VX565` `naturalRaidSlot565` + `raidSpanStart565` + 12h 连贯合并）**：
  - 呆壳兽石（`4|Route 12-13` 雨天）、巨牙鲨石（`39|Route 124` 雨天）、冰鬼护石（`38|Sommet du Mont Mémoria` 雪天）同时通过 `v06332_563.test.cjs`（2,000 小时零偏差与雾莲果 2h 延续）与 `v06332_565.test.cjs`（400 小时暴雨/暴雪排除与最长 12h 连贯合并）。
- **好友列表加载超时防误覆盖（`chrome/game.js`）**：
  - 修复 `waitList()` 3.6 秒超时后仅置 `s.cancelled = true` 未锁定 `s.friend472`，导致重刷误清「好友列表未就绪 · 保留原队」并额外触发 `solveDailyLend555` 比较的竞态问题（`tests/raid530.ui.cjs` 双端 `stuck` 用例回归通过，且保留超时后「继续换队」恢复入口）。
- **招式审计（`skillAudit`）额外开关防噪门禁（`chrome/calc.js`）**：
  - `runSkillAudit496` 复用 768 场复核结果并新增额外招式开关 ≥1% 胜率收益门禁，避免在 `VX562` CRN 引擎下因 +0.25% 极微小波动向玩家多推荐一条无意义手动关招（`moves440.test.cjs` 恢复严格精确匹配 `[[0,'bolt-strike',true]]` 且 347ms 通过）。

## 67 · 全界面「2 秒看懂」文案大瘦身与 390px 手机端重排

- **原生注入卡瘦身（`chrome/game.js`、`chrome/core.js`、`chrome/pichu.js`、`chrome/pension-view.js`）**：
  - 统一贯彻「1 短标题 + ≤2 行结论 + 1～2 按钮」原则：精简 `#evt-pick` `.pm-chip`、`bosstip`、地下批处理/预览/行程说明、原生培育屋/游戏城/交换/对战塔多行免责声明 `<small>`，严格保留 `tests/mega510.official.cjs` 全部函数切片锚点。
- **规划器面板卡与 390px 移动端样式（`chrome/app.js`、`chrome/wild-panel.js`、`chrome/outcomes.js`、`chrome/view140.js`、`chrome/style.css`）**：
  - 精简野闪 `wildView`、首领详情 `bossDetail`、方块 `blocCard`、地下 `ugView`、糖果与对战塔说明，次要机制说明收进默认折叠 `<details class="why">`。
  - 优化 `chrome/style.css` `@media (max-width:480px)` 卡片内边距、主结论字重层级、短标签间距与按钮横排对齐；新增 `tests/slim563.test.cjs` 自动门禁防止冗长文字墙回流。

## 项目上下文文件化与 SQLite 知识库固化

- 新增 [docs/v06332-architecture.md](docs/v06332-architecture.md) 统一固化 `0.6.33`/`0.6.332` 全量已核实机制（含 `Cloud.underSeed` 服务端加盐、910 图鉴与达克莱伊 28 级暗黑洞、三场自然雨雪章节超级团战、黑鲁加石室内夜间、WORLD_SHINY 721 物种衰减、精英 V 重战不借宠）、地下/首领求解器架构契约、UI 瘦身红线、`mega510` 切片边界与回归入口，并更新 `docs/memory/index.md` 后经 `python scripts/knowledge.py --check` 同步写入本地 SQLite FTS5 知识库。

## 性能对照与整包回归验证

- **性能与减算对照（与 `4.0.89` 及 `4.0.90` 基线）**：
  - 沿用 `VX562` 求解器根治与 `VX561` 野闪求解减算成果（综合求解耗时 `18240.1 → 11754.5 ms`，旧值的 **`64.4%`**，减算 **`35.6%`**；60 友借宠筛选 `7097.2 → 1537.6 ms`，`21.7%`；野闪救援热态 `20.83 → 8.31 ms`，`39.9%`）。
  - `runSkillAudit496` 复用 `top768` 省去重复 768 场评估，`moves440` 最长单次招式审计 `347 ms`；全界面删去 14 处冗长 DOM 节点减少首屏排版开销。安卓真机整机耗电仍待实机验证，不以离线基准冒充真机功耗。
- **整包回归实测（`node scripts/qa-release443.cjs --all 4`，耗时 `433.7 s` 全绿）**：
  - 两轮核心回归 **`36/36` × 2 PASS**、`441–443` 专项 **`6/6` × 2 PASS**、双端三视口界面 **`20/20` PASS**、三端解包原生视图 **`36/36` PASS**、历史故障回归 **`92/92` 任务共 `370` 项检查 PASS**（含 `v06332_563` 4/4、`slim563`、`v06332_565`、`autoswitch565.ui` 6/6、`raid530.ui` 双端、`regret562.official` 6/6、`wild561`、`endgame565` 6/6、`taste-guard564` 6/6）。
  - `node scripts/verify-release.cjs`、`python scripts/knowledge.py --check`（`126` 模块 · `1262` 文件）与 `python tests/archive/check-requests.py --previous dist/base563`（`180` 项零丢漏）全部通过。
- **三端正式包 SHA-256**：
  - `pcplanner-chrome.zip`：`4c2f621d7d1414b10e20ce3ce0bf8e72b76786d60e040c464f0217f2f260b52b`
  - `pcplanner-firefox-android-nightly.xpi`：`c561282500747d80e17c49a3f04d14e9b6e3a1c12f94ee52d5b53625ed04876d`
  - `pcplanner.user.js`：`baebd9885cb466296d15b036075078d407cd3f5766b559ec218115f2c32a2ef7`
- **未测项与后续**：
  - 安卓手机/平板真机耗电、390px 真机触屏手势，以及线上 `0.6.332` 服务端真实黑鲁加石夜间掉落、世界异色交换 3 槽成交与精英 V 重战回执仍待实机验证。
