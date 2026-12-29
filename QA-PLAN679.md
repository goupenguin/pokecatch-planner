# PLAN679 · 糖果工厂死因定向破关、14日32趟毕业表精算、库存临界点算糖与培育屋闭环联动

北京时间 2026-12-29。基线为 6.5.31（`1757e503`）及远端资讯交接 `436f718a`。本次围绕糖果工厂高层拦路死因反推候选、全 18 系毕业表 14 日 + 2-swap + 32 趟实机复核与首发调优、5 阶未满级成员按背包实际经验糖计算阶梯临界点、培育屋借出打完提醒放回 + 日程/缺闪蛋亲本一键配对，以及闲置 32 趟预热与选队点击保护完成开发与离线验收。

## 发现及处理

- **高层死因诊断与定向破关（`chrome/cf.js`、`chrome/graduation403.js`、`chrome/grad-view403.js`、`chrome/bg.js`、`chrome/evtworker.js`）**：新增 `F.wallbreakers679`，对基准队 12 趟止步层及同营地前序层的敌人计算全队最省血解仍需承受的战损压力，定位前 5 只高层拦路怪与队内薄弱位，再从候选池中定向挑出能秒杀或低损压制这些拦路怪的破关手（保留至少 2 只非超级位以免与主队超级位冲突），接入 `search176`、`shortlist314`、`evtworker.js` 及 `graduation403.js` 复核，并在培养页展示拦路区间与主要拦路对手。
- **全 18 系毕业表深度离线精算（`scripts/precompute-endgame565.cjs`、`chrome/data/endgame565.json`）**：将快速评估窗口扩展至 14 天并加入 `F.wallbreakers679`、前 10 替补双人互换（2-swap）与首发位调优；实机阶段使用官方 `candy-engine.js` 跨 8 天 × 4 趟（共 32 趟）逐位换人并对胜出六人轮换首发位择优，静态落盘（129 只已开放核心，129 只含全传说 Mega 核心，313 条规范口味），手机端运行零额外开销。
- **现有库存阶梯临界点评估（`chrome/graduation403.js`、`chrome/grad-view403.js`）**：针对已达 5 阶但未满 100 级的自有候选（含培育屋与盒子内个体），读取当前背包特大糖与 XL 糖库存（不动神奇糖预留），二分算出当前库存可喂到的最高等级及跨越现队收益的最低临界等级，并将最具操作价值的阶段形态送入 `compare405` 跑实机 `candy-engine.js` 对照，在培养行直接写出「喂到 X 级（占库存 Y%）即可上场涨层」或「现有糖最多到 X 级尚不涨奖励，建议先放培育屋白嫖经验」。
- **培育屋借出放回闭环、日程优先级与缺闪亲本一键配对（`chrome/core.js`、`chrome/game.js`、`chrome/bg.js`）**：
  - 授权从培育屋取出打糖厂时记录当日借出名单（`pcpPenLoan679`）；今日糖果工厂次数打完后，在团体战糖厂页与培育屋页自动提示是否将刚借出的未满级主力一键放回培育屋继续升级，点击后经原生页面搜索点选并核对只读存档回执。
  - `PCP.pickPensionLevelers678` 接入当日已开放糖厂属性、当日方块首领、已同步近期糖厂排期、当日地下主题及缺闪蛋加成（不虚构未公布排期）。
  - 新增 `PCP.pickPensionShinyParents679` 与培育屋「🥚 一键配缺闪亲本」按钮，依据 `nursery.json` 官方配对（含玛纳霏产霏欧纳、排除 `#90225` 异色锁与百变怪自身），优先挑选闪光亲本（官方 `1/16` 闪蛋率）及未满 100 级可顺带升级的缺闪家族亲本；若培育屋尚未放百变怪且盒子有空闲百变怪，一次点击按序配齐百变怪与亲本。
  - 修复选队浮层 `takeOverPicker` 在 `pointerdown` 阶段误刷新 `.pm-chip` 导致 Firefox 桌面宽屏点击「允许取出并换上」偶发丢点击的问题。
- **闲置零等待预热升级（`chrome/grad-view403.js`、`chrome/core.js`、`chrome/game.js`）**：`proof416` 与 `PCP.checkedTeam403` 同步保留闲置预热算出的在忙更优队 `full` 与 `wall679`；在 `idleQueue416` 末尾新增充电/桌面可用的 `'candy-deep'` 任务，复用 12 趟前缀缓存静默补齐至 32 趟实机证明，次日打开选队直接零等待生效。

## 离线验收

- **专项与核心单测**：`tests/plan679-deep-candy-pension.test.cjs`、`tests/plan678-candy-pension.test.cjs`、`tests/endgame565.test.cjs`、`tests/cf654.test.cjs`、`tests/grad440.test.cjs`、`tests/vx641-camp-proof.test.cjs`、`tests/vx588-game-hygiene.test.cjs`、`tests/vx588-userscript-parity.test.cjs` 全部通过。
- **双浏览器三尺寸 UI 验收**：`tests/plan679-pension-loop.ui.cjs` 与 `tests/plan678-pension.ui.cjs` 在 Chromium 和 Firefox 的 `390×844`、`820×1180`、`1280×800` 全部通过，完整覆盖借出→打完糖厂→一键放回培育屋、一键配百变怪+缺闪闪光亲本，核实零水平溢出、零报错、零自动开战、零直接改写 `gachamon-save-v1`。回归 `tests/pension529.ui.cjs`、`tests/cf654-hub.ui.cjs`、`tests/cf654-picker.ui.cjs` 全过。
- **两轮核心回归**：`node scripts/qa-core441.cjs` 连续两轮 36/36 通过；`python scripts/knowledge.py --check` 通过。

## 性能和限制

- 18 系毕业表 14 日 + 2-swap + 32 趟实机精算全部在离线构建阶段完成（静态 JSON 约 35 KB），客户端零额外负担；前台 `F.best` 约 92 ms，`PCGraduate.candy` 约 123 ms（含破关手与前 4 只 5 阶候选的阶梯临界点初筛）；未达到整页降耗 20% 指标。
- 安卓实体机（Firefox Nightly）尚未实机点击与长时充电闲置实测。
