# 架构审计 · 2027-01-02
﻿# 架构审计 · 2027-01-02

本次只读检查覆盖 `chrome/`、`scripts/`、`tests/` 的运行入口和静态引用。没有删除生产文件。

## 结论

- `chrome/action-guard569.js` 没有被 manifest、worker 或页面入口加载。`scripts/classic-build.cjs`、`scripts/classic-pack.py` 明确把它排除，现有 `tests/vx569.test.cjs` 仍直接测试它。它是测试保留的动作锁旧模块，不能直接删除。若要清理，应先把测试迁到 `game-control.js` 的现行互斥实现，再删文件。
- `chrome/drive.js` 没有被内容脚本加载，但由 `chrome/backup.html` 私有备份页使用。它不是死代码，不能删除。
- 未发现其它可从运行包安全删除的 JS。入口闭包 62/64，两个例外正是上面两项。

## 已确认的拼接式计算

### 地下

- 首次全天计划在 `chrome/compute.js:496` 的 `ugJointPlan`，输入是 `PCP.ugRoster(snap)`。
- 好友卡片读取和二次比较在 `chrome/game.js:111?` 的 `previewUnified568`，以及 `chrome/game.js:16272` 的 `loanTurns689`、`chrome/game.js:16282` 的 `jointDepartures689`。手动编辑器再走 `chrome/compute.js:2769` 的 `compareLend440`。
- 这形成了“先算自有队，再异步补好友，再在编辑器重算”的三段路径。应保留一个候选快照和一个联合求解入口，手动编辑器只读取同一结果并在出发前做回执核验。
- 当前工作树已经出现 `chrome/compute.js:3798` 的 `ugPlanningSnap`、`ugFriendGroup`、`ugTeamFriendLegal`，但只有 `compute.js` 引用了它们。生产页面和 `app.js` 没有写入 `snap.ugFriends`，因此这套合并目前是死接线，不能当成已完成的好友合排。
- `roster212` 的缓存键目前没有好友卡片签名。好友列表在同一存档对象上刷新时可能沿用旧 roster。统一入口时必须把已核验好友的 UID、等级、阶位、异色、亲密度、借用组和当日配额加入输入指纹。

### 首领和每日团战

- 普通首领当前队与推荐队对比由 `chrome/game.js:15255` 的 `compareRow91` 和 `startDuel91` 触发，默认是用户点“对比当前队”后才算，不会改推荐队。
- 每日团战借宠另有 `solveDailyLend555`，使用 `friends472` worker。这两个入口目标不同，但好友卡片读取、亲密度解析和状态核验应抽成只读 `friendCandidateSnapshot`，避免再出现地下的两套读取逻辑。

### 其它模式

- 糖果工厂已是较好的单源结构。`chrome/cf.js:1314` 明确说明原生预览、培养和编辑器共用一个有序输入。暂不建议重写。
- 闲置预读集中在 `chrome/idle416.js:272` 的 `route418`、`:313` 的 `prepareRoute418`，当前主要覆盖 `ugday`。`chrome/cache.js:244-279` 又有页面热缓存和 worker warm 路径。地下统一后应让闲置任务调用同一个联合求解入口，避免预读自有队、前台再补好友。

## 清理建议（按风险）

1. P0 先完成地下单源候选快照，删掉 `previewUnified568` 对“自有方案已先展示”的依赖。编辑器只展示联合结果，出发前刷新卡片回执。
2. P1 抽出 `friendCandidateSnapshot`，供地下、首领和每日团战共用。保留现有页面 Xray/登录/换号校验。
3. P1 给 `roster212`、`friendKey507`、`ugday` 缓存加好友状态指纹，状态变化只重算受影响的地下和首领工作。
4. P2 合并 `idle416` 与 `cache.js` 的地下预读存取协议。当前两者职责不同，不能直接删除其中一层。
5. P2 归档 `action-guard569.js` 的测试后再考虑删除。现在它仍被独立测试引用。
6. 不要删除 `drive.js`，它是备份页入口。

## 验证命令

```powershell
# 运行包入口闭包
@'...静态引用脚本...'@ | python -

# 生产语法和当前核心回归
node --check chrome/compute.js
node --check chrome/game.js
node tests/ug-unify568.ui.cjs
node tests/qa-scope848.test.cjs
```

上述审计不宣称地下重构完成，尤其没有把 `ugPlanningSnap` 当成已接线功能。

## 入口对照表（阶段 0）

| 范围 | 正式包入口 | `src/` 对照入口 | 当前用途 | 结论 |
| --- | --- | --- | --- | --- |
| 扩展启动 | `chrome/manifest.json`、`chrome/bg.js`、`chrome/app.js` | 无对应启动入口 | Chrome、Firefox 和用户脚本的构建源 | 生产 |
| 游戏页 | manifest 的 `chrome/*.js` 内容脚本，核心为 `chrome/game.js` | 无对应页面注入 | 原生游戏页操作、回执和页面状态 | 生产 |
| 计算与缓存 | `chrome/compute.js`、`chrome/worker.js`、`chrome/calc.js`、`chrome/cache.js` | `src/workers/sim-worker.js`、`src/core/result-cache.js` | 生产包与离线求解协议并存 | `chrome` 生产，`src` 对照 |
| 战斗和模式求解 | `chrome/combat-core569.js`、`chrome/cf.js`、`chrome/bloc.js`、`chrome/tower.js` | `src/core/engine-core.js`、`src/core/solvers/*.js` | 生产逻辑与离线/预计算逻辑尚未完成同输入对拍 | 不能互相冒充 |
| 静态预计算 | `scripts/classic-build.cjs` 只读取 `chrome/` | `scripts/precompute-static.cjs` 显式读取 `src/` | 生成静态表和离线审计 | `src` 仅工具链 |

阶段 0 起，测试名称中引用 `src/` 只表示离线对照或预计算证据。涉及用户页面、安装包、好友、地下派遣和发布的验收，必须至少再覆盖一次 `chrome/` 入口。没有同输入对拍记录前，不把 `src` 的通过结果写成生产功能已通过。

## 追加发现：两套计算栈并存（高风险拼接）

- 当前正式扩展的 `chrome/manifest.json` 只加载 `chrome/*.js`，`scripts/classic-build.cjs` 也只读取并打包 `chrome/`。正式运行的地下入口是 `chrome/compute.js` + `chrome/worker.js`。
- 根目录 `src/` 仍保留另一套 v4 模块栈，入口是 `src/workers/sim-worker.js`，它会加载 `src/core/solvers/*`，并提供 `solveUndergroundOptimal`、`solveBossTeam` 等统一动作协议。仓库内没有 manifest 或构建步骤把这个 worker 接到当前 Chrome/Firefox 包。
- 这不是可直接删除的死代码，因为 `tests/`、`scripts/precompute-static.cjs`、`src/` 自测仍依赖它。但它和正式 `chrome/` 逻辑已经分叉，容易出现“测试通过的是 src，用户运行的是 chrome”的假绿灯。
- 处理建议：先在数据库/需求账本登记正式运行路径，给 `src/` 标注“离线求解/预计算工具”或迁移到 `chrome` 的单一协议。禁止继续给两套栈各自加功能。任何地下、好友、团战改动必须先证明正式包入口覆盖，至少跑一次 `scripts/classic-build.cjs` 后检查包内没有只存在于 `src` 的关键行为。

## 追加发现：好友读取有四种来源，校验重复

`chrome/game.js` 同时维护 `friendOffers677`（Cloud list）、`localFriends662`（好友页 DOM）、`cloudRead566`（全量卡片快照）、`friendRows472`（借宠页 DOM），地下、每日团战、首领编辑器各自拼接。建议抽成只读 `friendCandidateSnapshot`，统一 owner/day/status/tier/bonus/UID 指纹，页面只提供来源适配器，求解器只接标准快照。

## 追加发现：计算 worker 仍是多套临时实例

- `chrome/game.js` 的 `createPCPWorker('worker.js')` 在地下路线、借宠、每日团战、首领比较、队伍配队等多个入口重复创建并在完成后终止。`chrome/cache.js` 另维护自己的 worker pool，`chrome/app.js` 还有独立 worker，`chrome/bg.js` 也会单独 bind worker。
- 这些入口都加载 `chrome/worker.js` → `combat-core569.js`、`core.js`、`calc.js`、`compute.js`，所以同一页面可能同时复制静态数据和模拟缓存。`WORKER_SRC566` 只缓存脚本文本，不缓存 worker 实例或 solver 状态。
- 这与 AGENTS 中“单一常驻 `src/workers/sim-worker.js`”的目标不一致，也与实际包的 `chrome/worker.js` 不是同一文件。高频切换地下/好友/首领时会反复初始化，影响启动耗时、内存和串行竞态。
- 建议先统一一个正式包内的 resident compute host，按 owner/day/input 指纹复用，前台请求只排队和取消，不再各入口自行创建/终止 worker。改动必须保持取消、换号和页面隐藏时立即让出 CPU，并用同输入冷/热测试确认结果位级一致。

## 追加发现：地下结果存在多个缓存权威

- `chrome/app.js` 通过 `PCP_CACHE` 管理 `ugday`，页面原生地下又在 `chrome/game.js` 维护 `ugCalc`（`pcpCalcCache026`）、`localDayPlan`、`ugShared8`、`ugMorning689`、`lastUgDay560` 等本地/内存副本。
- `game.js` 的 `paint()` 会在这些副本之间按优先顺序择一，编辑器和派遣代码又各自从 `ugShared8 || localDayPlan || byTag('ugday') || lastUgDay560` 取方案。好友联合结果、闲置预读和页面热缓存会分别写入不同副本。
- 这会造成同一输入在首页、原生地下页和编辑器看到不同版本，且每个副本都要维护独立失效条件。这里应保留一个带 owner/day/input/friend 指纹的 `ugday` 结果存储，页面只读投影，联合好友求解和闲置预读都写同一入口。
上述审计不宣称地下重构完成，尤其没有把 `ugPlanningSnap` 当成已接线功能。
