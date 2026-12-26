# QA-5.6.2 · VX585 · 夜间/常规挂机运算负载降至 ~10% + 补车头 23 只榜任意阶数/等级/异色择优与 `giant.js` 流式减算

- **版本**：`5.6.2`（`VX585`，基于 `origin/main` `5.6.1` `a9f4851`，完整保留 `5.6.1` 推币机零偏边锁中线保橙超+实帧拦截与全场景换队提速/73好友防卡死、`5.6.0` 智能变速、`5.5.1` 战斗模拟器无损减算与多首领 0 ms 预热、`5.5.0` 架构大收敛、`5.4.1` 14 处防闪烁及 `5.4.0` 原生提帧降载；合入 `side/VX584-overnight-load` `3e4179c` 与 `side/VX585-lead503-any-rank` `5d5807f`）
- **资讯核对**：`origin/handoff/discord-intel` `4f78cab`（官方线上构建 `0.6.332` / `app.c66a5bfb29.js`；严格只读玩家存档、不新增自动挂机、不预读未揭晓随机数）
- **安装包 SHA-256**：
  - `pcplanner-chrome.zip`：`86ba8070df9002e8cdfdb79f459b8f0434596960c08858c21978d4171c02d14b`（`3,822,806` bytes，104 文件）
  - `pcplanner-firefox-android-nightly.xpi`：`dd67e2305073bd1102a6c4dacdd3a58a09fd60bf2249773eb2e4c0680991360b`（`3,823,000` bytes，104 文件）
  - `pcplanner.user.js`：`a46208726325976fa6a490d2db736d99fe0fea08f954257c546e61710abbb3df`（`7,784,049` bytes）

## 1. 核心改动总览
### A. 夜间与常规挂机运算负载 ~90% 降载引擎（`side/VX584-overnight-load`）
1. **单调时钟深休眠轮询 + 12 项实时安全护栏（`chrome/game.js`）**：
   - 使用 `performance.now()`（`monoNow583`）追踪最后触控/按键时间，避免时钟跳变误判；连续无人操作 ≥90 秒（省电/纯挂机模式 ≥30 秒）进入深休眠：白天 `15s`、夜间（23:00–08:00）或省电模式远距锁闪 `35s`、无锁闪 `40s`（纯挂机无锁闪 30 秒宽限后 `40s`，首领区 `5s`）。
   - 12 项实时安全护栏（`urgentRealtime583`）任一触发即强制维持 `1000ms`：`AUTO.who` 执行中、野闪导航/切图/漫游任务、野生异色战斗与 DOM 守卫、自动重置/刷石/归巢（`idle105`）、赌场/推币/喂糖占用、剧情弹窗/首领/超级团战/漫游战、活跃狩猎、锁闪临近（`status !== 'free'` 或 `wait ≤ WL_MARGIN + 60` 或 `left ≤ maxEntry + WL_MARGIN + 60` 或预计 `≤ 4 分钟`）、管家临近换班（`≤ 60s` 并钳制单次唤醒上限）、原生弹窗/选队窗开启、规划器面板展开、以及任意可信用户输入（立即清零深休眠并补发过期存盘）。
2. **`save-worker` 按需零野生预演 + 1 步滑动窗口 + 零分配指纹（`chrome/save-worker.js`）**：
   - 折叠/隐藏/极简/省电/深休眠态传入 `needWildUp=false`，跳过每帧 24 场 `upcomingWildNodes` 模拟（`34,416 → 0 步/时`，仍完整计算 `next` 与 `cur` 保零漏闪）；展开野生网格（`wgrid-unfold`）或触控唤醒时无缝升级补全。
   - 展开态新增逐比特精确 1 步滑动窗口缓存 `wildUpMemo583`（推进 1 场仅算尾部 1 场而非 24 场，模拟步 `-71.3%`）；`fingerprints110` 仅涨 XP 时通过 `sameMonNoXp583` / `sameTaste583` 直接复用 `calc` 并以 `restMemo583` 跳过冗余 `JSON.stringify`。
3. **闲时预热单轮止抖（`chrome/game.js` `idleQueue416`）**：
   - 连续挂机跑完一轮全部闲时任务后标记 `idlePassDoneAt583` / `idlePassDay583`，不再被后台升级或整点心跳反复拉起重型 Worker，直到用户恢复操作或跨游戏日自动重置；8 小时整夜重型 Worker 启动 `256 → 8 次`（`3.1%`），`prepare` 扫描 `760 → 8 次`（`1.1%`）。
4. **全链路协同降频（`chrome/core.js`、`chrome/hud-health.js`、`chrome/render-mode.js`、`chrome/app.js`）**：
   - `panelGate123` 夜间/深休眠自动切至 5 分钟合批（安全事件仍毫秒级直通）；`hud-health.js` 深休眠/极简态降频至 30 秒并停掉 `2s` `perfRow` 计时与 `#battle-log` 观察器；`render-mode.js` 桌面端 `auto` 模式在 `deepIdle` 自动挂起 `data-pcp-lite` 并在唤醒时复原（尊重手动 `full`）；`app.js` 面板闲置 ≥3 分钟对全部页签启用 5 分钟冷却、触屏即刻冲刷。

### B. 补车头 23 只车头榜任意阶数/等级/异色择优与 `giant.js` 流式减算（`side/VX585-lead503-any-rank`）
1. **23 只车头榜任意阶数/等级/异色实战择优（`chrome/giant.js`、`chrome/game.js`、`chrome/app.js`）**：
   - 放开补车头对 5 阶与异色的硬限制，支持从 23 只车头榜中按真实战力与养成状态择优（满配优先，无满配时支持非 5 阶/非异色车头无缝顶上并保留忙碌/重复 UID/Mega/联动安全守卫，兼容无 `D.species` 冷启动）。
2. **`giant.js` 流式减算（`-37.9%`，100% 逐比特一致）**：
   - `carry503`：`460.82 → 138.12 ms`（`30.0%`）；`PCGIANT.fingerprint`：`2583.11 → 1752.48 ms`（`67.8%`，`100% BIT-EXACT`）；综合：`3043.94 → 1890.59 ms`（`62.1%`，`-37.9%`）。

## 2. 同输入交替 A/B 性能实测（vs `5.6.1` `a9f4851`）
1. **夜间与常规挂机负载基准（`node tests/vx584-overnight.bench.cjs a9f4851`，800 怪存档、1,440 场/时、5 轮交替取中位）**：
   | 场景 | 轮询周期 | 读档轮询/时 | JSON 解析/时 | 野生 24 格模拟/时 | 快照写入/时 | `save-worker` CPU/时 | 占比 |
   |---|---:|---:|---:|---:|---:|---:|---:|
   | `night301`（夜间远距锁闪） | `1s → 35s` | `3588 → 108`（`3.0%`） | `1440 → 108`（`7.5%`） | `34416 → 0`（`0.0%`） | `72 → 24` | `725.79 → 92.10 ms` | **`12.7%`** |
   | `economy110`（省电远距锁闪） | `1s → 35s` | `3588 → 108`（`3.0%`） | `1440 → 108`（`7.5%`） | `34416 → 0`（`0.0%`） | `72 → 24` | `707.92 → 86.97 ms` | **`12.3%`** |
   | `pureAFK`（纯挂机+远距锁闪） | `1s → 35s` | `3588 → 108`（`3.0%`） | `1440 → 108`（`7.5%`） | `0 → 0` | `0 → 0` | `279.88 → 31.63 ms` | **`11.3%`** |
   | `plain`（轻量无锁闪夜间） | `2.5s → 40s` | `1440 → 90`（`6.3%`） | `1440 → 90`（`6.3%`） | `34416 → 0`（`0.0%`） | `72 → 24` | `1292.54 → 86.24 ms` | **`6.7%`** |
   | `idleQueue416`（8 小时整夜） | — | Worker 启动 `256 → 8`（**`3.1%`**） | `prepare` 扫描 `760 → 8`（**`1.1%`**） | — | — | — | **`3.1%`** |
   | 白天 60 场展开野生网格 | — | — | — | `1440 → 414`（`-71.3%`） | — | `BIT-EXACT PASS` | 逐比特一致 |
2. **`giant.js` 补车头与指纹减算（`tests/vx585-lead503.test.cjs`）**：
   - `carry503` `460.82 → 138.12 ms`（`30.0%`），`fingerprint` `2583.11 → 1752.48 ms`（`67.8%`），综合 `3043.94 → 1890.59 ms`（`62.1%`，`-37.9%`）。

## 3. 全量自动化回归验收
- `node tests/vx584-overnight-load.test.cjs`：**`6/6` PASS**
- `node tests/vx585-lead503.test.cjs`：**`7/7` PASS**
- `node tests/vx585-lead503.ui.cjs`（Chromium + Firefox 390px）：**`2/2` PASS**
- `node tests/vx582-pusher-teamswitch.test.cjs`：**`4/4` PASS**
- 两轮核心回归 `node scripts/qa-core441.cjs`：**`36/36 × 2` PASS**
- 双端三视口界面套件 `node scripts/qa-ui443.cjs --jobs 3`：**`20/20` PASS**（含 `forecast441` 与 `hunt441-return`）
- 12 领域分层回归 `node scripts/qa-domain569.cjs`：**`27/27` PASS**
- `node scripts/classic-build.cjs --check --require-pin` 与 `python scripts/knowledge.py --check`：PASS

## 4. 明确未测项与延期项
- **未测项**：安卓手机 / iPad 真机整夜实挂 8 小时整机耗电/发热曲线、真实实服补车头与千枚推币回执、Firefox Nightly 真机安装与 AMO 正式签名。
- **未合入的并行本地草稿（留待后续版本）**：`side/VX584-boss-win-calc` 与 `side/VX583-algo-laziness-30pct` 在发版时仍处于未提交编辑态，未强行并入，待其就绪验完后再合入后续版本。
