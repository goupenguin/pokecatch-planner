# QA-4.1.1（VX566 地下自动换队极速版）

## 1. 基线与范围
- **基线**：`origin/main` `4cca4c1`（`4.1.0`），资讯交接 `origin/handoff/discord-intel` `6ec2df3`。
- **改动文件**：`chrome/game.js`、`chrome/compute.js`、`chrome/worker.js`、`chrome/app.js`、`chrome/manifest.json`、`manifests/firefox-classic.json`、`tests/batch514.ui.cjs`、`tests/ug-turbo566.ui.cjs`。
- **安全与权限边界**：保持游戏存档完全只读（绝不直写 `gachamon-save-v1` 或 `Game.S.eventTeams`）；`Cloud.friends` 仅作只读查询；所有队员调整均走原生 `#evt-pick` 拖放并逐格核对实际存盘回执；匿名化 `anon507` 确保真实好友 UID/昵称零泄漏至 Worker；未新增自动挂机。

## 2. 同输入性能对照（`0.6.332`，600 怪盒子 + 4 槽地下 + 12 强好友卡，390×844）

| 场景 | 旧版 `4.1.0` | 新版 `4.1.1`（VX566） | 新/旧比率 | 提速 | 弹窗次数 | Worker 次数 |
|---|---:|---:|---:|---:|---:|---:|
| MEM clean（脚本/Firefox 4 空槽＋12 好友） | 2472 ms | **883 ms** | **35.7%** | **2.80×** | 8 → **4** | 4 → **2**（并行） |
| MEM +priorLoan（替换弱旧借宠） | 2452 ms | **997 ms** | **40.7%** | **2.46×** | 9 → **4** | 4 → **2**（并行） |
| MEM empty（0 好友） | 1117 ms | **645 ms** | **57.7%** | **1.73×** | 8 → **4** | 0 → **0** |
| MEM retain（4 队已就位复核） | 1649 ms | **450 ms** | **27.3%** | **3.66×** | 8 → **1** | 4 → **2** |
| ISO clean（Chrome 隔离环境 4 空槽） | 2415 ms | **1087 ms** | **45.0%** | **2.22×** | 8 → **4** | 4 → **2**（并行） |
| ISO +priorLoan（Chrome 替换弱旧借宠） | 2451 ms | **1023 ms** | **41.7%** | **2.40×** | 9 → **4** | 4 → **2**（并行） |
| ISO empty（Chrome 0 好友） | 2748 ms | **836 ms** | **30.4%** | **3.29×** | 8 → **4** | 0 → **0** |
| ISO retain（Chrome 4 队已就位复核） | 1817 ms | **515 ms** | **28.3%** | **3.53×** | 9 → **3** | 4 → **2** |

- 另：`batch514.ui.cjs` 2 队 `normal` 准备耗时由 `925 ms` 降至 **`419 ms`**（45.3%），`empty` 降至 **`239 ms`**；Pass 1/Pass 2 重复掀窗全面清零，用户脚本/Firefox 派出前复核亦为 **0 次开窗**。
- 剩余耗时主要为原生游戏 `0.6.332` 对 4 个空槽执行 12 次拖放后自身重绘 `#evt-pc` 与写盘的硬件下限（不可绕过原生 UI 直改存档）。

## 3. 自动化回归验收
1. **核心回归两轮**（`node scripts/qa-core441.cjs`）：
   - Round 1：**36/36 PASS**（13.6 s）
   - Round 2：**36/36 PASS**（14.0 s）
2. **地下极速专项**（`node tests/ug-turbo566.ui.cjs`，Chromium + Firefox）：
   - Chromium **11/11 PASS**（MEM 4 队＋0 开窗派出、MEM +priorLoan、MEM 派出前撤回 0 开窗拦截、MEM 撤回/原借宠消失/切号/野闪 0 改动中止、ISO clean/+priorLoan/empty/priorGone）
   - Firefox **11/11 PASS**
3. **批量地下全场景**（`node tests/batch514.ui.cjs`）：
   - Chromium **27/27 PASS**（含 `normal/quota/empty/default/used/cancel/changed/four/slow/failed/stop/withdraw/limit/switch/manual/wild/level/retain/retired/gone/prior0-2/priorGone/priorChanged/partial/reorder`，并断言 `trace.opened.length === n` 与零泄漏）
   - Firefox 增量 `reorder/priorGone/priorChanged/partial` **4/4 PASS**
4. **现有地下与活动自动换队回归**（`0.6.332` 真实公开构建）：
   - `tests/autoswitch565.ui.cjs`：Chromium **3/3 PASS**、Firefox **3/3 PASS**
   - `tests/autoswitch560.ui.cjs`：Chromium **5/5 PASS**、Firefox **5/5 PASS**（含 800 怪 VGrid + 82 好友 + 传说/团战/联盟）

## 4. 未验项与后续
- 安卓真机与 iPad Firefox Nightly 实机整机耗电、真实在线好友跨端实时撤回与实服回执尚未现场验证（上述均为本地离线 Playwright 合成/公开构建验收）。
- 下一轮可评估规划面板页签合并精简方案（见用户反馈）并结合真机反馈继续推进。
