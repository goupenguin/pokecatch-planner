# Poke'Catch `0.6.33` / `0.6.332` 机制与 `4.1.0` 工程架构记忆（持久化文档）

> 本文档自动纳入 `scripts/knowledge.py` 的 SQLite FTS5 知识库索引，所有关键底层规则、求解器契约、界面红线与本地回归环境全部固化在此，不依赖对话上下文。

## 1. 官方 `0.6.331` / `0.6.332` 核实机制（对照公开构建 `c66a5bfb29` / `6c8ff59690`）
1. **地下联机种子（`Cloud.underSeed`）**：
   - `0.6.27+` 至 `0.6.332` 开启 `eggServer` 时，点击「出发」调用服务端 RPC `under_seed({ n: seq, t: "theme|start|sorted_3_UIDs" })` 返回 32 位服务端私盐 `gn.s` 拼接种子 `As = n + "." + s.slice(0,32)`。
   - **推论**：更换任意 1 只队员或改起始层都会改变服务端种子，出发前客户端拿不到 `gn.s`；因此线上正式服最优解必须走 **CRN 固定敌方流 + 多角色覆盖/状态池 + 门控收益目标 + 确定性预算**，`ugPath252(seq)` 仅保留给单机 `0.6.252-solo` 分支。
2. **战斗表与招式（910 形态 0 差异）**：
   - 达克莱伊 `#491`：`0.6.331/0.6.332` 在 `De` 中改为 **28 级习得 `dark-void`（60% 睡眠）**，并在 `Fe` 中删除 `hypnosis`；同步覆盖 `tower-engine.js`、`giant-engine.js`、`candy-engine.js`、`src/engine/engine-core.js`、`chrome/data/moves.json`、`chrome/calc.js`（`ENG_SM["491"]=[28,15]`）与 `chrome/core.js`（`skills98`）。
   - `poison-gas` 命中上限按 `Math.min(90, 75) = 75`（修复旧表 `55`）；`ENG_WX` 补齐 `psyche: { psychic: 1.1 }`。
   - 每日团战双属性天气：按 `bTy.map(t => ENG_RPL[t]).find(Boolean) || null` 取主/副属性天气（修复 50 个双属性首领漏天气与 `1.2×` 加成）。
   - 好友借宠异色加成：`mon.sb / 100`，`borrowedShinyBonus559` 严格判空（`null`/`""`/`undefined` 回退 `0.1`，`0` 保留 `0`）。
3. **野生异色死号转糖规则（`VX561`）**：
   - 官方 `he() → sr() → uo()/lo()`：当野生序号 `#n` 固定 4 摇门槛 `≥ 90%`（超过金色蔓莓果 `90%` 单球上限），同序号必挣脱。
   - 若目标异色**整个进化家族已全部收集异色**：跳过摇球必成；已有同形态 0 阶且等级低于当前野生等级的异色 → 直升至该野生等级；否则发放 1 份同族经验糖（`expShare` 分配给同族未满级成员，并非旧版误写的「固定 30 颗糖」）。
4. **超级石、团战与交换外围规则（`VX563`）**：
   - **三场章节超级团体战自然雨雪连场**：`slowbronite`（关都第 5 章 `rain`）、`glalitite`（丰缘第 8 章 `snow`）、`sharpedonite`（丰缘第 9 章 `rain`）除固定团战时段外，自然雨/雪直接触发（雷暴/暴风雪不算），并与 `rowap-berry` 雾莲果 2h 延续合并连续时段。
   - **黑鲁加石室内夜间掉落**：`live.json`/`mega.json` 标记 `"inside": true`，`route.json` 补城都第 9 章广播塔 `ci:22`（`loopB:17`），仅放行夜间室内。
   - **NPC / 世界异色交换**：`SHINY_OFFERS = 3`（同时挂单上限 3 槽），`0.6.33+` 高需求倒计时 120 分钟（`2 小时内成交`），`trade428.js` 同步 721 物种 `WORLD_SHINY` 热度表与卡洛斯 `2026-12-07` 18 天半衰期衰减，最新脚本 `c66a5bfb29` 单步缺图保留参数为 `15%`。
   - **已通关精英 V 重战**：`cur.again === true` 时禁用好友借宠（`zoneTeam218` 与 `lendOffers472` 自动排除）。
   - **已审计构建号**：`AUDITED_BUNDLES558` 已登记 `109dfe8b29` / `c66a5bfb29` / `6c8ff59690`（`0.6.33`–`0.6.332`）。

## 2. 战斗与地下求解器硬契约（`VX562`）
- **地下**：
  - `synthGrid562(b, id)` 为未预建 `D.ug.biomes[b].cand` 的 555 种形态实时合成 10 节点校准网格并缓存；
  - `C.ugPool` 采用 65% 主力 + 2× 守卫加权覆盖专才 + 状态手多角色池，并保持 `bestByUid` 借宠与自有同值；
  - `engUgDepth` 非固定模式使用逐场 CRN + 24 槽 LRU `simMaps210` + `trialMap210` 放开至 `1..256` + `pair211` 缓存全等级（`idx < 4096`）+ 统计模式队序规范化；
  - `compareLend440` 表内/表外统一 `ugDepthFast` 初筛、`ugDepth(96)` 终审，非小盒模式 `pair()` 去 6× 排列冗余并支持前 3 友伙伴重建；
  - `C.ugLootEV(floor, start, opts)` 2 参保持逐字节兼容，3 参支持 `{ plateOpen, megaReady }` 门控。
- **首领 / 团战 / 联盟**：
  - `engUnitOf` 使用边际 6 格光环 `1 + (entryWeight458(m) - 1) / 6` 与全 6 种异常状态评分；
  - `engBossWin` 对非每日 6v1 队序规范化（精确回映 `damage[]` 与 `trial.moves[]`）+ 逐试次 CRN（保持 `96 → 2000` 前缀缓存逐比特一致）；`storyWinUnits` 同步逐试次 CRN（严禁修改 `C.league89` 中 `const z=storyWinUnits(units,r.enemies,n,-1,r.cache,r.opt)` 桩点行）；
  - `bossPlan` 含多角色池、Elite `{maxLeg:1, maxMega:1}` Mega-传说双换、超时返回 `partial: true` 阻断半成品落盘；`raidPlanner440` 要求双 2000 试次独立流一致。

## 3. UI / 文案瘦身红线与关键测试锚点（`VX563`）
- **原生卡红线**：`1 短标题 + ≤2 行结论 + 1~2 按钮`，长原理与免责声明全部折叠进 `<details class="why">` 或删除冗余套话；`@media (max-width:480px)` 保证 390px 手机端零横向溢出与清晰字重对比。
- **`tests/mega510.official.cjs` 切片锚点（切勿改动签名行）**：`game.js` 中的 `dexMegaRows` / `installDexMega` / `syncLeg201` / `legSimAsk` / `catchOdds305` / `legLines` / `lines` / `chapterLine441` / `clearBoss201` / `bossWindow445` / `drop306` / `preview312` / `show306` / `bossLive201`，以及 `app.js` 中 `megaNextOf` 至 `megaFarmLine` 边界。

## 4. 本地发版与 QA 校验入口
- 离线回归一键命令：`node scripts/qa-release443.cjs --all 4`（双轮核心 + 20 路 UI + 36 路三端解包原生视图 + `qa-regressions519.cjs` 全量回归）。
- 版本递增：`node scripts/qa-release443.cjs --next <版本> "<摘要>"`（已同时支持补丁位 `X.Y.Z+1` 与次版本 `X.Y+1.0`）。
- 知识库索引校验：`python scripts/knowledge.py --check`（校验 94 项需求台账并刷新本地 SQLite FTS5 数据库）。

## 5. `4.2.0`–`4.2.1`（`VX567` + `VX566`）新增持久契约
1. **Firefox Android 原生 Worker 代理与三组精简导航（`4.2.0` `VX567`）**：
   - `chrome/bg.js` 提供白名单＋同扩展 ID 校验的 `pcp-worker567` 后台端口代理，使 Firefox Android Nightly（`moz-extension://`）绕开 Gecko `blob:https://` 跨源阻断；三端均改为 15s 延迟 `URL.revokeObjectURL`。
   - 导航合并为今日 6 键、培养 3 主栏（默认直达「🏆 终极毕业」，「进阶明细」子栏保留 `scores`/`plan`/`feed`/`types`/`boss` 兼容旧深链与 `line-switch441`）、冒险 2 键。
2. **对战塔（`C05`）与糖果工厂（`#09`）双打/僵局公式（`4.2.1` `VX566`）**：
   - 2+ 非群战对手时，自动换人评分走调和公式 `Math.log2(max(1/out) / sum(1/in)) - weaknessPenalty`（`Aa566 = {4: 1.5, 2: 0.5}`），并在 `candy-engine.js` 慢路径、`pcpFast415` 快路径与 `tower-engine.js` 同步生效；僵局判胜分母在塔/糖厂模式按 `TEAM_SIZE` 缩放。
   - `tower-engine.js` 内置 `ABOVE: 10` 超等后备排序与 `unique` 过滤；`cf.js` 联盟图鉴上限章节阈值为 `[96, 77, 60, 43, 25]`，缓存版本号 `c06-tower566` / `candy-replay566.ff1`。
3. **3 槽并发交换提醒（`TRADE027-REM` / `TRADE271`）**：
   - 普通+异色世界挂单共用 `OFFERS = 3` 上限（`trade107.totalOffers` 仅在非空时写入，保证空挂单下与 `worker547` 基线逐字节一致）；`tradeDeadlines214` 过滤已结/发送中/撤销单并取整排序；HUD/面板动态显示 `winTxt`（`0.6.332` `2 小时内成交` vs 旧档 `30 分钟`）。
4. **野生异色偏差全维诊断（`#81`）**：
   - `wildObserved505` / `wildLockNormalize` / `wildLockReconcile` 在错物种与切图错路异色目击时均保留 `seenCh`、`seenNodeName`、`seenPhase`、`seenBuffs`，由 `outcomes.js` 与 `app.js` 明确标示「切图不符」「路段不符」。
5. **常驻性能与 390px 布局红线**：
   - `slim()` 必须保持 `mon` 字段插入顺序（`u, i, link89, noEgg, eggK165, eggParent165, l, x, s, r, c, w, td, taste, fav, ...`）以确保 `worker547` 哈希兼容；游戏页热路径禁用跨子树 `:has()`；手机端浮动 HUD 维持 `≤40vh` 避免遮挡原生编队按钮；规划器首页 `.home105` 置顶，次级抽屉统一 `.drawer-stack` 手风琴且 `[data-fold=todo164]`/`[data-fold=goals164]` 直达 `#main`。

## 6. `4.2.2`（`VX568`）新增持久契约
1. **推币机「算回币」净花额度与投光续投（`chrome/push425.js`）**：
   - `[data-budget474]` 保留原 4 档百分比按钮并在同格尾端新增 `[data-recycle568]` 开关（默认关，零影响旧单测）；开启后锁定起手余额与保底线 `keepCoins = pct===100 ? 0 : startCoins - floor(startCoins*pct/100)`，推回代币自动续投至 `amount - keepCoins < 10` 并带 2.2s 落袋缓冲窗，完整保留胡地进化石停投/手动接管/异常扣款守卫。
2. **地下推荐与四区自动配队同源对齐（`chrome/game.js` / `chrome/app.js`）**：
   - `ugUnified568` 按 `(owner, day, goal)` 缓存四区好友合排终稿，原生 `[data-ug-teams]` 优先展示合排终稿并在未合排时明确标示「纯自有底稿」；单槽回退 `solve161` 通过 `dayReserved568` 预留 `ugday` 其余待派槽位主力。
3. **更新检查失败分级与 1 分钟 CDN 同步恢复（`chrome/bg.js` / `chrome/app.js`）**：
   - 保持 `pcpPubError: true` 布尔兼容，新增独立键 `pcpPubErrorReason`（`sync`/`offline`/`timeout`/`network`/`stale`/`http xxx`）；`sync` 退避缩至 55s，请求超时 20s，横幅内置 `#retry-pub431` 立即重试按钮。

## 7. `5.0.0`（`VX569`）新增持久契约
1. **单源战斗内核 + TypedArray 查表快路径（`chrome/combat-core569.js` + `chrome/calc.js`）**：
   - 18×18 `Float32Array(324)` 克制矩阵与 `Float64Array(201)` 等级差查找表由 `PCPCombatCore569` 统一导出，同步接入 `calc.js`、主面板与双 Worker，同时保留 `src/` 旧入口供 19 项历史单测零破坏使用。
2. **官方构建结构化自动对拍器（`scripts/audit-official569.cjs`）**：
   - 匹配 `,(\w+)\.Sfx=new Proxy` 在无头沙盒加载任意混淆版官方公开包，自动化核验 910 物种、324 相克表、437 招式与 7 项外围规则零漂移。
3. **统一动作互斥锁 `ActionGuard`（`chrome/action-guard569.js`）**：
   - 严格优先级租约 `wild-shiny > manual-takeover > account-switch > page-leave > ug-batch / boss-pick / candy-feed / casino-push > idle-precalc`，提供 VGrid/Firefox Xray 工具与回执核验。
4. **全局资源优化器 + 数据驱动规则表（`chrome/planner-store569.js` + `chrome/data/event-rules569.json`）**：
   - `PlannerStore.globalPlan()` 兼容 `endgame565.json` 元组格式 `[id, shiny, taste, hinder, candy, bloc, ug, alt]` 并遵守 `otherTaste564` 不重洗护栏；`event-rules569.json` 将 `2027-01-01` 阿尔宙斯轮换世界首领标为 `announced_unreleased`。
5. **零隐私诊断导出器与 12 领域高速回归（`chrome/diag569.js`、`scripts/qa-domain569.cjs`）**：
   - `diag569.sanitize()` 强制剥离种子、UID、好友 ID、路径与存档；`qa-domain569.cjs --jobs 4` 按 12 域并行 39s 完成 27 项核心抽检；`qa-release443.cjs` 支持主版本递增 `--next X+1.0.0`。
6. **糖厂/方块视觉与平板导航红线（`chrome/grad-view403.js` + `chrome/style.css`）**：
   - 绿色首推卡维持 3 行主扫读结构（主推+徽章 / 缺项芯片 / 单行进度，备选与换人收进折叠）；图鉴满配对照采用双列紧凑卡片网格；平板 `>620px` 今日 6 子标签固定 `3×2` 对齐网格。

## 8. `5.1.0`（`VX572`）新增持久契约
1. **三引擎公共数据工厂（`chrome/engine-data570.js`）**：
   - `__pcpEngineData570()`、`__pcpEngineHabitats570()`、`__pcpEngineScenes570(a)`、`__pcpEngineChapters570(a, Il, Bu, Cl)` 每次调用均返回全新对象副本，严禁跨引擎共享可变引用。
   - `giant-engine.js`、`candy-engine.js`、`tower-engine.js` 均依赖先行加载 `engine-data570.js`（已同步接入 `bg.js`、`game.js`、`classic-user.template.js` 及所有裸 VM 引擎测试）。
2. **推币机币钱统一标准与地下精简（`chrome/core.js`、`chrome/push425.js`、`chrome/game.js`、`chrome/app.js`）**：
   - `PCP.COIN_MONEY_EV570 = 2500 / 2.310625`（官方老虎机数学期望 `≈ 1,081.96 ₽/币`），`PCP.SELL_PRICE570` 对齐官方 `SELL.RATE = 0.25`，`PCP.pushItemEconomy570` 仅将 `gem:*.3`（橙色）、`gem:*.4`（超级）与 `alakazite` 标为 `mustKeep: true`。
   - `PCP.ugVisibleGoals570` 锁定为 `legend` / `mega` / `value` / `money` / `plate` / `depth` 六项，禁止重新暴露 `geode0`/`geode1`/`geode2`/`direct`。
3. **Chrome MV3 只读 MAIN-world 好友桥（`chrome/bg.js`、`chrome/game.js`）**：
   - `readFriends570` 仅经 `chrome.scripting.executeScript({ world: 'MAIN' })` 读取内存 `Cloud.friends` 已接受好友的借宠与友谊档，严禁透传玩家姓名、UID、邮箱或登录令牌，严禁落盘，客户端 `bridgeFriends570` 固定 4s TTL，失败自动静默回退单窗复用。
4. **模块化 UI 与隐私安全诊断（`chrome/vx570-ui.js`、`chrome/vx570-diag.js`、`chrome/endgame-view565.js`）**：
   - `PCEndgameView565.summarize` 使用 `WeakMap` 按 `(snap, options)` 记忆化缓存，不可在调用方原地修改返回数组/对象。
   - 偏好导入/导出 `pcp-prefs-v1` 严格按静态白名单过滤键名，绝不导出存档、备份令牌或账号标识；`PCP-DIAG-570` 诊断码仅含版本、设备视口、采样耗时、报错计数与纯中文暂停原因。
