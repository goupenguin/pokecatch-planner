# QA-6.1.1 · VX611 · 官方 0.6.34–0.6.342 核心机制全同步与 `--stale-replacement` 重载零泄漏根治

- **版本**：`6.1.1`（`VX611`，基于 `origin/main` `812d2a5` = `6.1.0`）
- **官方核对**：直读官网线上 `0.6.342` 公开包（`app.9cd34683c1.js`）+ `news-zh.json`（`0.6.34`/`0.6.341`/`0.6.342`）+ 资讯分支 `4f78cab`；严格只读 `gachamon-save-v1`、未新增自动挂机
- **安装包校验**：见 `version.json` / `firefox-version.json` / `updates.json` 固定提交 SHA 与三端 SHA-256

## 1. 三路零冲突核心改动

1. **0.6.341/0.6.342 传说超级团体战「异色捕获战」重调同步（`VX611A`：`chrome/calc.js`、`scripts/audit-official569.cjs`、`tests/vx611-mega-shiny-06342.test.cjs`）**：
   - 更新 `LZT` 中 8 只传说超级首领的异色档（`c` = Chroma）血量与威力倍率以精确对齐官方 `Le` 表（精英 I–V 保持 100% 不变）：
     - `71501` 超级超梦 X：`×[0.8, 0.965]` → `[2.4, 0.892625]`
     - `71502` 超级超梦 Y：`×[0.8, 0.97]` → `[2.88, 0.8439]`
     - `73801` 超级拉帝亚斯：`×[0.8, 0.97]` → `[3.12, 0.8633]`
     - `73811` 超级拉帝欧斯：`×[0.8, 0.98]` → `[3.36, 0.8575]`
     - `73821` 原始盖欧卡：`×[0.8, 0.96]` → `[3.12, 0.6144]`（异色战血量 `30,054 → 24,043`）
     - `73831` 原始固拉多（12 月 29 日登场）：`×[0.8, 0.96]` → `[2.88, 0.528]`（异色战血量 `27,742 → 22,194`）
     - `73841` 超级烈空坐：`×[0.8, 0.96]` → `[2.88, 0.5904]`
     - `77191` 超级蒂安希：`×[0.8, 0.96]` → `[3.6, 1.176]`
   - `C.bossWin` 与胜率计算器 `PCBCalc584.simulateTeam` 自动生效；`audit-official569.cjs` 新增 8 条自动对拍规则（`0.6.342` `rules=15`、`0.6.332` `rules=7` 双版本 `drift=0`）。
2. **0.6.34–0.6.342 地下历史最高层迁移、玛纳霏第二颗任务蛋与异色交换规则适配（`VX611B`：`chrome/core.js`、`chrome/compute.js`、`chrome/strategy.js`、`chrome/trade428.js`、`chrome/vx570-ui.js`、`chrome/app.js`、`chrome/game.js`、`tests/vx611-official-06342.test.cjs`）**：
   - **地下 `under.top` 实时 Bug 修复**：`PCP.slim` 透传 `S.under.top`，新增 `PCP.ugPeak611(under) = Math.max(best, top)` 对齐官方 `ra()`；全链路（`ugStart`、`ugRoster`、`dispatchDay`、`strategy.js`、`app.js` 与 `game.js` 起点选择器）统一识别 `best=0, top=150` 已解锁 25/50/75/100/150 起点。
   - **玛纳霏第二颗任务蛋（`egg:490:shiny`）**：补齐 `oneTimeLoot555` 与 `itemResetRules555`，独立核对神奥冠军 → 已登记玛纳霏（`after: 490`）→ 独立 `questFrom['egg:490:shiny']` 后再孵 100 蛋 → 玛纳霏在出战队伍（`team: [490]`）→ 神奥 220/223/226 水道必得（并注明无需消耗异色树果）。
   - **异色交换与实付撤单损失**：`market72()` 与 `game.js` 同步移除异色心愿的普通图鉴前置限制（保留百变怪与任务种锁），`tradeLedger107` 与 `trade428.js` 按挂单实付字段展示撤单损失，缺失时明示未知（绝不拿当前报价替代）。
3. **根治 `--stale-replacement` 强制重载元素级监听与 DOM 节点泄漏（`VX611C`：`chrome/game.js`、`chrome/hud-health.js`、`tests/vx611-stale-replacement.test.cjs`）**：
   - `teardownGame588` 与重注入清理完整卸载规划器自建的 HUD/悬浮条/工具栏/样式根节点并经 `AbortSignal` 解绑元素级监听，`vx600-soak-cdp --stale-replacement` 监听器由 `360 → 411 → 462 → 513` 压平至 **`360 → 360 → 360 → 360`**，DOM 节点由 `586 → 1895` 压平至 **`586 → 588`**，堆内存由 `19.71 MB` 降至 `9.96 MB`；5 次连续强制替换每轮稳定 `361` 监听 / `285` 节点，空 `catch` 保持 4 个。

## 2. 全量自动化验收结果

- `node tests/vx611-mega-shiny-06342.test.cjs`：**PASS**（8/8 官方 `0.6.342` `Le` 零差异 + `bossWin`/`simulateTeam` 一致）
- `node tests/vx611-official-06342.test.cjs`：**PASS**（`under.top` 迁移 + 玛纳霏第二颗蛋 + 异色心愿放宽 + 撤单实付损失双端三尺寸）
- `node tests/vx611-stale-replacement.test.cjs`：**PASS**（5 次连续强制替换每轮 361 监听 / 285 节点零漂移 + `under.top=150`）
- `node tests/vx600-soak-cdp.test.cjs` & `node tests/vx600-soak-cdp.test.cjs --stale-replacement`：**双模式 PASS**（监听 `360 → 360` 零漂移）
- `node scripts/audit-official569.cjs --bundle dist/public-06342-app.js --check`：**`910/910` 物种、`324/324` 相克、`437` 招式、`15` 规则，0 漂移**
- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js --check`：**`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则，0 漂移**
- `node scripts/qa-core441.cjs 6`（两轮连续复跑）：**第 1 轮 `36/36 PASS`、第 2 轮 `36/36 PASS`**
- `node scripts/qa-domain569.cjs --jobs 4`：**`27/27 PASS`**
- `node scripts/qa-ui443.cjs --jobs 3`：**`20/20 PASS`**
- `node scripts/classic-build.cjs --pin`、`node scripts/verify-release.cjs --require-pin`、`python scripts/knowledge.py --check`、`python scripts/check-downloads.py`：**PASS**

## 3. 明确未验证项（如实披露）

- 尚未在安卓手机 / iPad 真机实服上验证 `0.6.342` 实机存档迁移回执、12 月 29 日原始固拉多异色战实场及真机扩展热更新重载；
- Firefox `.xpi` 仍为未签名 Nightly 包（未执行 AMO 官方签名）；
- 全程严格只读 `gachamon-save-v1`，未新增任何自动挂机。
