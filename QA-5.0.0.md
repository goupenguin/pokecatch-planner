# QA-5.0.0 · VX570（单源战斗内核提速 58.8%、官方构建零漂移自动对拍、全局动作锁与资源优化器、零隐私诊断包、12 领域高速回归与糖厂/方块排版大瘦身）

- **版本**：`5.0.0`（基线 `4.2.3` / `01d0ee3`，资讯交接 `origin/handoff/discord-intel:DISCORD-HANDOFF.md` `6ec2df3`）
- **安装包 SHA-256**：
  - `pcplanner-chrome.zip`（`4,311,273` B，105 文件）：`cb3b29bc9454671d9511374c3e70989dd9bd21699c4364888d34b1b3403791f8`
  - `pcplanner-firefox-android-nightly.xpi`（`4,311,435` B，105 文件）：`02eb20aaad844ef3461aa79d384860bda1705c4fbb449c3f8f224c3f4fa2d0f9`
  - `pcplanner.user.js`（`8,320,227` B）：`ebd910e7433e7cba5df8748f994d2d4beedf5464b7654e6e8c77b49696936d0d`

## 1. 六大架构重塑与 `5543.jpg` 界面大瘦身验收

1. **单源战斗内核 + TypedArray 查表快路径（`chrome/combat-core569.js` + `chrome/calc.js`）**：
   - 新增 `PCPCombatCore569` 单一权威来源：18×18 `Float32Array(324)` 属性克制矩阵（`DEFAULT_EFF` / `buildEffMatrix` / `rawEffMatrix` / `effByIds`）、`Float64Array(201)` 等级差系数表（`LEVEL_GAP` / `levelGap`）、共享 `0.6.332` 双打调和换人评分（`doubleSwitchScore`）与僵局分母缩放（`stallTiebreak`）以及 `0.6.332` 核心规则表（`RULES`）。
   - 接入 `chrome/calc.js`（`rawEff`、`clampEff`、`engMoveSpec`）、`chrome/manifest.json`、`manifests/firefox-classic.json`、`chrome/planner.html`、`chrome/worker.js`、`chrome/evtworker.js`。
   - 保留 19 项历史测试直接引用的 `src/` 旧入口零破坏，并通过自动对拍器持续核对 `src/engine/engine-core.js` 零漂移。
2. **官方构建结构化自动对拍器（`scripts/audit-official569.cjs`）**：
   - 无头沙盒直读最新公开线上脚本（`dist/public-0633-app.js`），100 ms 内自动核对 910 种形态种族值与属性、324/324 `TYPE_CHART` 相克表、437 条招式表（含归天之翼 150、异次元猛攻 105、达克莱伊 `#491` 28 级暗黑洞删催眠术、毒瓦斯 75% 命中）与 7 项 `0.6.332` 外围规则。
   - **实测结果**：`PASS audit-official569 species=910/910 typeChart=324/324(diffs=0) moves=437(diffs=0) rules=7(diffs=0) drift=0`。
3. **统一动作互斥状态机 `ActionGuard` & `PickerDriver`（`chrome/action-guard569.js`）**：
   - 确立严格优先级租约：`wild-shiny > manual-takeover > account-switch > page-leave > ug-batch / boss-pick / candy-feed / casino-push > idle-precalc`，提供 VGrid 滚动/筛选复位、Firefox Xray 安全读取 `readFriendListSafe` 与写后回执校验 `verifyTeamReceipt`。
4. **统一状态层 `PlannerStore` + 跨玩法全局资源优化器 + 数据驱动规则表（`chrome/planner-store569.js` + `chrome/data/event-rules569.json`）**：
   - `chrome/data/event-rules569.json`：将每日每友 3 次名额、首领规则模式、自然雨雪章节超级团战、室内夜间黑鲁加石及未来活动预告（`2027-01-01` 阿尔宙斯轮换世界首领严格标记 `status: "announced_unreleased"`）数据化声明，不再硬编码。
   - `chrome/planner-store569.js`：基于 `WeakMap` 记忆化视图投影，解码 `endgame565.json` 紧凑元组 `[id, shiny, taste, hinder, candy, bloc, ug, alt]`，遵守 `otherTaste564` 不重洗保护，输出跨玩法每日好友名额最优分配与现货立刻可执行 Top 5 升级建议，接入「培养 → 🏆 终极毕业」顶部 `.gs569-card`。
5. **零隐私一键诊断导出器（`chrome/diag569.js` + `#export-diag569`）**：
   - 80 条环形事件缓冲 + `PerformanceObserver` 慢帧统计（`>25ms`），递归 `sanitize()` 彻底脱敏种子、训练家编号、好友 UID（`f:...`）、邮箱、本机路径、Token 与存档原文；规划器工具抽屉新增「导出脱敏诊断包」一键导出 JSON。
6. **12 领域分层高速回归执行器（`scripts/qa-domain569.cjs`）**：
   - 将全库按 12 个功能域（combat / official / solver / wild / ug / raid / candy / casino / trade / ui / perf / release）并行分层，实测 **`--jobs 4` 39.0 秒完成 12 域 27/27 全绿**。
7. **`5543.jpg` 糖厂/方块排版大瘦身与平板导航对齐（`chrome/grad-view403.js` + `chrome/style.css`）**：
   - 绿色首推卡（`[data-priority444]`）由 7 行文字墙压缩为 3 行高扫读结构（首行主推＋金色「终极主力 · N 场」徽章、次行琥珀色「差什么」缺项芯片、第三行单行紧凑进度；备选合练与换人明细收进默认折叠 `<details>`）。
   - `图鉴满配与现队对照`（`[data-dex446]`）移除上方冗余重复纯文字现队清单，改为清晰双列紧凑卡片网格（带状态徽章），保留 `dex446.ui.cjs` 与 `taste-guard564.ui.cjs` 全部断言。
   - 平板端（`>620px`）修复今日 6 个子标签 `4 + 2` 参差断行，改为齐平 `3 × 2` 网格。

## 2. 性能与减算 A/B 对照（基线：`4.2.2` / `1c692d7`）

| 基准项 | 旧值（`4.2.2`） | 新值（`5.0.0`） | 比率 / 变化 | 说明 |
|---|---:|---:|---:|---|
| 战斗内核热路径（129,600 次属性克制＋等级差评估，交替 9 轮中位） | `4.57 ms` | **`1.88 ms`** | **`41.2%`（-58.8%）** | `Float32Array(324)` + `Float64Array(201)` 查表，数值 100% 逐项等价 |
| 12 领域分层回归（`qa-domain569.cjs --jobs 4`） | 全量 `425s` | **`39.0s`** | **`9.2%`（提速 10.9×）** | 日常开发秒级定位，发版前仍强制跑满全量 `--all 4` |

## 3. 全量回归门禁结果

- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js`：**PASS**（`species=910/910`, `typeChart=324/324 diffs=0`, `moves=437 diffs=0`, `rules=7 diffs=0`, `drift=0`）
- `node tests/ug-unify568.ui.cjs chromium` + `firefox`：**10/10 PASS**（保留 `4.2.3` 地下免掀窗自动四区好友预合排、手动单槽同源直通、0 额外 Worker `memo507` 命中与好友撤回守卫）
- `node scripts/qa-domain569.cjs --jobs 4`：**PASS**（12 域 `27/27` 全绿，`39.7s`）
- `node scripts/qa-release443.cjs --all 4`：**PASS（426.5s）**
  - 双轮核心回归：`36/36 × 2` + `6/6 × 2`（441–443）全绿
  - 双端 UI 回归：`20/20` 全绿
  - 三端正式包原生视图：`36/36` 全绿
  - 历史与新增专项回归：**`101/101` 任务、`400/400` 检查全绿**（含新增 `tests/vx569.test.cjs` 5/5、双端 `tests/vx569.ui.cjs` 6/6、`dex446.ui.cjs`、`taste-guard564.ui.cjs`、`ui566.ui.cjs`、`vx568.ui.cjs`）

## 4. 明确未完成项与合规边界披露

1. **真实设备与线上实服待测**：安卓/iPad 真机触控与长挂功耗、推币机长局物理回币、Firefox Android Nightly 实机 Worker 代理与实服回执仍需真机验收。
2. **合规边界不变**：未新增任何未授权自动挂机（不做自动进退普通首领/游走/自动提交交换）；存档严格只读；诊断导出强制零隐私脱敏。
3. **未开放排期与签名**：`2027-01-01` 阿尔宙斯轮换世界首领仅作 `announced_unreleased` 配置预告，绝不提前算入收益；Firefox AMO 正式签名（`#54`）需个人 AMO 凭据，继续提供未签名 Nightly `.xpi` 与油猴 `pcplanner.user.js`。
