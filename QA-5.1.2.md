# QA-5.1.2 · VX574（重计算规划页 5 分钟后台重算节流、宝可方块/糖厂免打断稳定保护与非基本面存档零重绘跳过）

- **版本**：`5.1.2`（基线 `5.1.1` / `e9f7528`，资讯交接 `origin/handoff/discord-intel:DISCORD-HANDOFF.md` `6ec2df3`）
- **安装包 SHA-256**：
  - `pcplanner-chrome.zip`（`3,944,654` B，108 文件）：`e36f6e1d6640be4358b4f528f476ca44203a9cd16a7a5f038f169110d67fe7e8`
  - `pcplanner-firefox-android-nightly.xpi`（`3,944,817` B，108 文件）：`96a2d21e99fadec6b3dcceb8a1cbd3492b9b9ba9419f7d533eacf37477619ec8`
  - `pcplanner.user.js`（`7,884,438` B）：`d250b85211e1fbae9e579661f759b12019e3c4d72de364aaa77bbc68069ef19f`

## 1. 根因定位与改动验收（截图 `5555.jpg`：看 `今日 → 宝可方块` 反复卡顿与几秒一重算）

1. **宝可方块与糖厂统一免打断稳定保护（`chrome/grad-view403.js`）**：
   - 修复原 `mount()` 仅对 `candy` 启用无损保活/冻结、漏掉 `bloc` 导致后台巨人洞窟乘客每升 1 级或抓 1 只普通怪就清空整页 DOM 并重启 `evtworker.js` 的严重卡顿根因。
   - `reserveOnly450()` 同步支持 `bloc` 与 `candy`，并对非出战后备（含 0–5 阶未满 100 级的巨人洞窟乘客）升级与低级重复野怪入盒保持界面 100% 不中断、不重算、勾选框可点；主队成员变动或后备升满 100 级时改为顶部粘性条 `阵容有变化 · 以下是上次结果 [按新阵容重算]`，绝不阅读中途清屏；打完场次、换日、换号或点击「全部重算」/「按新阵容重算」立即重算。
2. **重计算规划页统一 5 分钟后台自动重算冷却 + `!calcChanged` 零重绘快跳（`chrome/app.js` + `chrome/glue.js`）**：
   - `glue.js` 区分后台自动存盘广播（`live572`）与手动刷新（`manual`）。
   - 在 9 个重计算规划页（`bloc`、`candy`、`tower`、`bosses`、`raids`、`league`、`ug`、`lv`、`story`）上：
     - **非基本面存档（`!calcChanged`，仅金币/经验/战斗数/道具/蛋/游戏城变化）**：直接刷新顶栏时间戳与基础数值，跳过 `C.ensureTiers(900 怪)`、`render()` 与 `trainingPage140()`（零重排零哈希）。
     - **后台非基本面阵容微调（`live572`）**：默认 5 分钟（`300,000 ms`）合并冷却，期间只更新时间与轻提示，5 分钟到期自动同步；凡遇**基本面变化**（切号、换日/活动切换、锁闪 `lockOnly`、本玩法打完/开始一场或改队）以及**切页、点右上角刷新 `↻`、点「全部重算」**均立即穿透刷新，零延迟。

## 2. 性能与减算 A/B 对照（基线：`5.1.1` / `e9f7528`）

| 基准项（Chromium 768×1024，600 怪 `今日 → 宝可方块`，交替 7 轮中位） | 旧值（`5.1.1`） | 新值（`5.1.2`） | 比率 / 变化 | 说明 |
|---|---:|---:|---:|---|
| 18 秒内 6 次巨人洞窟乘客升级后台存盘触发额外 `evtworker.js` 重算次数 | `7` 次 | **`0` 次** | **`0%`（-100%）** | 彻底消除看页期间反复清屏与后台重算卡顿 |
| 30 笔连续后台存盘流（含 20 笔 `!calcChanged` + 10 笔后备升级）主线程同步耗时 | `6.0 ms` | **`< 1.0 ms`** | **`< 17%`（>83% 减算）** | 跳过 900 怪 `ensureTiers` 与整页 `render()` |

## 3. 回归验证结果

- `node tests/vx572.test.cjs`：**3/3 PASS**（宝可方块 0–3 阶后备升级与抓怪 0 Worker 重启、主队变动无损冻结、打完场次立即重算）
- `node tests/vx572.ui.cjs chromium` + `firefox`：**双端 PASS**（15 笔连续后台存盘 0 额外 Worker、DOM 零重绘、5 分钟自动刷新、基本面穿透与手动刷新立生效）
- `node tests/candy493.test.cjs`（4/4）、`node tests/raid440.ui.cjs 390 chromium`：全绿
- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js`：**PASS（drift=0）**
- `node scripts/qa-domain569.cjs --jobs 4`：**PASS（12 域 27/27）**
- `node scripts/qa-core441.cjs` 两轮核心回归：**Round 1 36/36 PASS · Round 2 36/36 PASS**
- `node scripts/qa-ui443.cjs` 双端 20 路 UI：**20/20 PASS**
- `node scripts/verify-release.cjs` + `python scripts/knowledge.py --check` + `python tests/archive/check-requests.py`：全绿

## 4. 明确未完成项与合规边界披露

1. **真机与实服待测**：iPad / 安卓真机挂机期间打开宝可方块/糖厂/首领页的长期滑动流畅度与整机功耗待真机实测。
2. **合规边界不变**：未新增自动挂机，存档只读；野闪、推币、交换、巨人洞窟实况等实时页保持即时刷新不受 5 分钟节流影响。
3. **Firefox AMO 官方签名（`#54`）**：仍需开发者个人 AMO 凭据，继续提供未签名 Nightly `.xpi` 与油猴 `pcplanner.user.js`。
