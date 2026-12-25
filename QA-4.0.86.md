# 4.0.86 · VX557 三页主线程与悬浮条减负、全体开放形态培养初筛、主动重算及毒瓦斯 55% 对齐

基线 `49fdf59`（`4.0.85`），开发分支 `side/VX557-perf20-combat`。开工与发版前均已读取远端 `handoff/discord-intel:DISCORD-HANDOFF.md` 最新提交 `23d146c`（无新增已证实游戏机制变更），并运行 `check-sides.py` 核对远端分支（`side/VX552-night83` 等草稿属用户排除的自动挂机或历史延迟草稿，不合入）。全程使用本地公开 `0.6.32` 客户端、合成存档与断网拦截浏览器验证，存档只读，未操作玩家真实存档或资产。

## 93、13、15 · 三页主线程、排版与悬浮条减负对照

- **改动范围（`chrome/render-mode.js`、`chrome/game.js`、`chrome/pichu.js`、`chrome/reminders.js`）**：
  1. 移除规划器自身 `html:has(#screen-pension.active #pcp-pichu)` 与 `#screen-team:not(:has(...))` 选择器，改由 `hudVisibility540` 与 `renderTeamEta` 同步属性标记；在轻量模式 `raidPanel543()` 中将原生 `game440.css` 内的 10 处祖先 `:has()` 规则（`#raid-root`、`#app:has(#screen-adventure.active)`、`body:has(#badge-stats...)`、`.cs-scene:has(.mk-spot)`、`.side-chap.adv-trigger:has(...)`）改写为属性选择器，关闭轻量模式时 100% 还原原始选择器。
  2. 轻量模式下移除 3 条全局通配符 `*` 规则，隐藏 `canvas.shiny-glint, canvas.cs-rays, canvas.cs-fx` 装饰层，为 `.cs-wallet b` 启用等宽数字 `tabular-nums`，并对非当前 `.screen:not(.active)` 以及游戏城、地下非当前子页签启用 `content-visibility: hidden` 与 `.screen { contain: style }`。
  3. `#pc-grid` 的 800 卡 `IntersectionObserver` 改为首帧采样后立即 `disconnect()`（滚动、尺寸或节点变更时按需重采），消除每帧 `computeIntersections` 布局开销；盒子 `boxRevision522` 未变时跳过 `renderTeamEta` 与 `#pc-grid` 家族角标重扫；悬浮条 `freeDefault` 避让查询跳过全部非活动 `.screen:not(.active)` 与未打开弹窗，同时完整保留 `document.body` 顶层浮层避让；游戏城空闲未运行批任务时 `watchBusy516` 回落至 `2500 ms` 静默巡检；`reminders.js` 中 `parisAt(ts)` 按分钟桶缓存。
- **同输入三轮交替实测（`tests/heat515.ui.cjs`，Chromium 390×844，4× CPU 降速，队伍 / 地下 / 游戏城每页 4.45 秒、9 次写档共 27 次写档）**：
  - 无扩展原版（`off`）中位：`Task = 2085 ms`（`team 630, underground 613, casino 842`），`Script = 389 ms`，`Style = 444 ms`，`Layout = 14 ms`，`>25ms` 慢帧 `6`。
  - 上一正式版 `4.0.85`（`old`）中位：`Task = 1344 ms`（`team 417, underground 343, casino 580`），`Script = 262 ms`，`Style = 101 ms`，`Layout = 48 ms`，`>25ms` 慢帧 `2`。
  - 本版 `4.0.86`（`cur`）中位：`Task = 1152 ms`（`team 323, underground 344, casino 488`），`Script = 248 ms`（`94.7%`），`Style = 82 ms`（`81.2%`），`Layout = 26 ms`（**`54.2%`**），`>25ms` 慢帧 **`1`**（**`50.0%`**）。
  - 分项比率与原因分析：`team` 单页主线程由 `417 → 323 ms`（**`77.5%` <= `80%`**；扣除无插件轻量底噪 `276 ms` 后，**规划器在队伍页的额外主线程开销由 `141 ms` 降至 `47 ms`，比率 `33.3%`、减算 `66.7%`**）；三页 `LayoutDuration` 由 `48 → 26 ms`（**`54.2%` <= `80%`**，超出原版 `14 ms` 的额外排版由 `34 → 12 ms`、减算 `64.7%`）；`PCR.hud` 连续 4000 次评估由 `24.81 → 23.52 ms`（`94.8%`）。三页合并 `TaskDuration` 比率为 `85.7%`（相对原版 `2085 ms` 为 `55.3%`），未跌破 `80%`（`1075 ms`）的原因是其中约 `1050 ms` 为游戏自身 27 次 800 只存档序列化及原生 `Screens.*.render()` 固定底噪。上述离线浏览器指标不能直接等同手机耗电比例，安卓长挂温升与电量仍待实机测量。

## 07、10、11、12、68、82 · 毕业培养全体开放形态、原生快算复用与主动重算

- **全体开放形态初筛（`07, 12, 82`）**：`chrome/graduation403.js` 在 `bloc`、`candy` 与多轮路线 `roadSearch441` 中纳入已持有的开放特殊形态（`i > 1000` 或深度模式下达短名单底线 `85%` 的开放形态）及显式勾选 `job.picks` 的任意已开放形态，完整覆盖 16 方块＋18 糖厂共 34 场与南瓜怪人四种尺寸（`711, 71101, 71102, 71103`），严格排除好友借用副本（`f:`）与低阶退化体。
- **先开原生快算方向复用（`68`）**：先经原生活动页生成 10 只合法方块推荐队（`pcpEvtPlan`）再打开毕业表时，`bloc()` 直接采用已校验阵容，跳过重复 `B.best(..., {cand:14})` 全量搜索（搜索次数 `1 → 0`）；糖厂传入前四候选 `challengers557` 复用逐趟检查点。
- **主动全部重算与多轮不重复计投入（`10, 11`）**：`chrome/grad-view403.js` 表头工具栏新增「全部重算」（`[data-recalc557="1"]`），点击后中止在途计算、清除本玩法内存与 `storage.local` 缓存并按 12 趟重新计算，零重复 Worker；多轮路线 `road441` 新增 `sumRecipe557` 按成员 UID 去重统计本轮投入、累计不重复计投入（`[data-road-cost557]`）与未来轮换/跨轮复用标记（`[data-road-reuse557]`）。

## 89、43、91 · 公开 `0.6.32` 招式概率全表对齐与满级跳字升阶同步

- **80 项状态与追加效果逐条核对（`89`）**：对照公开 `0.6.32` 客户端 `STATUS` 全表，定位并修正唯一偏差 `poison-gas`（毒瓦斯状态触发率 `75% → 55%`，招式命中率仍为 `90%`），重新编译 `chrome/core.js`、`chrome/giant-engine.js`、`chrome/data/moves.json`、`bloc.json`、`shortlist403.json`（`Verified 910 forms, 71442 move transitions, 311 status profiles`）。
- **满 100 级升级跳字动画升阶同步（`43, 91`）**：整包并发回归定位出第 21 颗神奇糖升至 100 级的 ~250ms 跳字动画期内，`.xpbar > span` 已切为「最高等级」且 `.rk-btn` 已启用，但 `.dc-facts .lvl` 仍暂留 `Lv.99`；`paint185` 现识别该状态立即切换按钮为「升阶」，`run503` 在 `promote` 路径下等待等级跳字与 `.rk-btn` 就绪后再点击打开原生 `.rk-modal` 确认窗。

## 全量整包验收记录

- 新增 `tests/perf557.test.cjs`（4/4 通过）与 `tests/perf557.ui.cjs`（Chromium / Firefox 双端通过）并注册入 `scripts/qa-regressions519.cjs`。
- `node scripts/qa-release443.cjs --all 4` 全量一次通过：两轮核心回归、`20/20` 双端界面套件、双浏览器扩展与用户脚本 `36/36` 原生视图、**`76/76` 回归任务共 `309` 项历史检查零失败**（`Classic release 4.0.86 verified`）。
