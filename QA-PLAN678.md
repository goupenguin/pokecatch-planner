# PLAN678 · 糖果工厂自动配队与毕业表修正、在忙提示与培育屋一键放入

北京时间 2026-12-29。基线为 6.5.30（`17926727`）及远端资讯交接 `436f718a`。本次覆盖糖果工厂对双属性/克制专精队员的自动纳入、全 18 系毕业表多日实机引擎复核、在忙（地下/培育屋）主力提示与授权取出，以及原生培育屋页「一键放百变怪」「一键放升级怪」按钮。离线验收均使用合成箱子、官方引擎副本与本地浏览器，不把私人存档或个人数据写入仓库，不直接改写 `gachamon-save-v1`，不自动开战。

## 发现及处理

- **糖果工厂初筛与候选扩展（`chrome/cf.js`、`chrome/graduation403.js`）**：旧版 `search176` 只按单只高权重截断前 12 名，导致如钢系当日的格斗特攻非超级专精（如凯路迪欧 `#647`）因前排已有火/地及超级位而被剪掉。新增 `F.specialists678` 按克制招式属性（遇超级位占榜时保留同系非超级第一）及高频双属性敌人补入少量专精候选，并在 `shortlist314` 中保留非超级专精换位、对毕业表未满练/缺员空位做可用补位，以及在主队含普通个体时追加全闪光升级候选。
- **毕业表多日实机复核（`scripts/precompute-endgame565.cjs`、`chrome/data/endgame565.json`）**：将 `solveCandy` 改为注入 `F.specialists678`、跨 6 天快速初筛后再用真实 `candy-engine.js` 跑 4 天 × 4 趟复核，重新生成全 18 系糖果工厂毕业队（133 只已开放核心，132 只含全传说 Mega 核心，313 条规范口味）。同步修复 `tests/endgame565.test.cjs`、`tests/cf654.test.cjs`、`tests/cf654-hub.ui.cjs`、`tests/cf654-picker.ui.cjs` 中旧固件对岩石系第 1/4/6 格及骑拉帝纳起源默认口味的硬编码假设。
- **在忙队员提示与授权取出（`chrome/graduation403.js`、`chrome/grad-view403.js`、`chrome/bg.js`、`chrome/game.js`）**：培育屋与地下中的已有宝可梦保留在培养推荐行中并标注 `🏠 在培育屋` / `⛏️ 在地下`，同时严禁渗入可用对照组 `before`；单独评估 `busy678` 并在实机复核胜出时输出 `busyAdvice678` 与 `full`。原生选队弹窗（含手机窄屏与「已核对出战队伍」折叠态）及培养页分别展示地下等待提示（含预计北京时间）和培育屋授权按钮「允许取出并换上」/「先不取」；仅在用户真实点击允许后通过原生页面点选取出并经只读存档回执核对，随后返回糖果工厂选队，绝不自动开战。
- **培育屋一键放百变怪与升级怪（`chrome/core.js`、`chrome/game.js`）**：新增 `PCP.pickPensionDitto678`（优先选空闲闪光百变怪，兼顾已放/满员/无空闲状态）与 `PCP.pickPensionLevelers678`（筛选盒子内 `<100` 级非百变怪，按终极核心、高阶、已喂口味、闪光、传说/超级与家族去重排序）。在原生 `#screen-pension`（含空培育屋状态）展示「🧬 一键放百变怪」「⬆️ 一键放升级怪」按钮、放入预览行与「停止」取消键，通过原生搜索栏（按图鉴号检索）和格子点击完成放入，并逐只核对只读存档回执。用户脚本端复用 `runtime.sendMessage` 同源消息通道。

## 离线验收

- **专项单测与现有单测**：`tests/plan678-candy-pension.test.cjs`、`tests/endgame565.test.cjs`、`tests/cf654.test.cjs`、`tests/grad440.test.cjs`、`tests/vx641-camp-proof.test.cjs`、`tests/vx588-game-hygiene.test.cjs`、`tests/vx588-userscript-parity.test.cjs` 全部通过。
- **双浏览器三尺寸 UI 验收**：`tests/plan678-pension.ui.cjs` 在 Chromium 与 Firefox 的 `390×844`、`820×1180`、`1280×800` 六组规格全过，核对一键放闪光百变怪、预览并一键放 3 只升级怪、地下等待提示、培育屋授权取出并返回糖厂选队，期间零水平溢出、零报错、零自动开战、零直接写入 `gachamon-save-v1`。回归 `tests/pension529.ui.cjs`、`tests/cf654-hub.ui.cjs`、`tests/cf654-picker.ui.cjs` 全过。
- **两轮核心回归**：`node scripts/qa-core441.cjs` 连续两轮 36/36 通过；`python scripts/knowledge.py --check` 通过。

## 性能和限制

- 糖厂 `F.best` 耗时约 75～86 ms，`PCGraduate.candy` 约 81～102 ms，未引入全箱穷举；相比 6.5.30 因增加少量专精候选（短名单约 35～40 队），未声称整体负载下降 20%。
- 安卓实体机（Firefox Nightly）实机点击与长时挂机尚未实测。
