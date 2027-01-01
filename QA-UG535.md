# UG535 · 2027-01-01 北京时间 · 双队重排和路线详情

基线 6.5.90（084f6479），资讯 9b14770c。上一轮已取消星标优先。本轮复核到双队重排仍会按候选里的借宠数设下限，展开详情也能列出另一套队伍。

- 8595e101 删除最低借用数和两套备用队的生成。三组 8 人样本各自遍历 40,320 种合法搭配，目标最高值分别为传说折算 6.27936、至尊 2、传说折算 10.21558。仅给一名替补加借宠标记，6.5.90 分别降到 5.18738、1、9.22278。修复后均保留最高值。额外覆盖借出标记和旧编号前缀。
- d90028be 合并当前批次的页面展示。预览、分区、逐层和出发顺序采用同一批成员。后续地图单独估算，已保存但未出发的队伍不沿用旧预测。切换名单、换号和刷新不写游戏存档。已验证空名单回到自有队。
- 数值及公开客户端离线回放 27 项通过。ug689-order 的 360 组、254,880 种组合与独立遍历一致。0.6.41 下 ug762-pairs.official 三档共 18 趟，核对楼层、晶洞及 1,935 层血量和耗时。ug689-official 另核对 192 趟、36,062 层。
- Chromium 和 Firefox 验证手动采用、四队出发回执、跨队调人、撤回、余量变化、换号、取消，以及无收益时零借用。390×844、820×1180、1280×800 检查单一结果、顺序和逐层翻页。244a34f5 让离线测试在点击配队时提供指定的合成队伍，避免异步回放期间页面重绘清空测试输入。正式逻辑仍会重新核对名单。
- 同输入的三组本地和一组联机估算分别比较 1,120、1,120、1,120、560 种搭配，复核次数 4、5、4、3 均未减少。备用队整理从 6、7、6、5 次降为 0。搜索记录从 1,152、1,099、1,159、1,158 字节降到 683、641、690、580 字节。7 轮热算中位毫秒分别为 4.07 → 3.59、3.68 → 3.29、2.42 → 3.83、1.51 → 2.13，未达到整轮用时减少两成的目标。
- 与 SAFE848 的 cfbdd801 做临时合并，保留批次状态检查。两浏览器的 ug689-support、Chromium 的 ug-unify568 和 ug-batch848 等 5 项数值检查通过。单独和合并后的三端构建、版本校验及隐私检查通过。模拟只用合成档和公开客户端，不代表实体安卓、真人账号或线上派遣。大箱子仍先筛选，未证明所有存档全箱穷举最优。

# UG535 · 2027-01-01 北京时间 · 地下只给一套推荐

基线 f6c94dba，资讯 9b14770c，代码 41837721。以下新规则取代 6.5.86 的地下好友优先例外。原生好友页和其他模式不变。

- 旧版按星标人数优先，能让 90 层击败 100 层。旧设置、已借、未借、单队与本批实测，ug535-output 原有 19 处断言失败。修复后 90、100 层均选自有，110 层选借入。
- 目标收益、少借、层数、其他掉落、少换人、耗时依次比较。自有与可借成员共用一次搜索，借用上限和成员冲突仍生效。组合限于初筛后已复核的候选，不承诺全箱穷举或联机随机掉落实值。
- ug-global-gate、ug689-conflicts、order、plates、transfer、joint、reserves、yield、route、path、switch、grid、reader、members、first、cold、lineups、ug745-target、ug762-pairs、depth 通过。独立枚举 360 组、254880 种组合一致。bonus505 旧版 8/8。构建和三端一致性通过。
- ug-unify568 在 Chromium 和 Firefox 离线加载 0.6.41，四队顺序、借宠撤回、额度变化、换号、手动选一队、派出十二个位置与原生回执通过。已有预览再次配队新增模拟为零。未测私人存档、实体安卓和线上派出。
- 同输入 ug689-conflicts --perf 七轮中位，四个样本 0.39 → 0.30、0.86 → 0.53、0.58 → 0.22、5.23 → 3.95 毫秒。只计候选合排，未证明整页提速两成。

# QA-UG535 - Underground all-owned baseline gate (6.5.86)

## Goal
The underground planner solves the same batch twice. It first solves the all-owned candidate, then the candidate that may use friends. A friend is used only when the mixed candidate is strictly better in the objective order `gain -> floors -> loot`. A tie keeps the all-owned teams. Explicit friend-priority mode keeps the user choice.

## Offline checks
- `node tests/ug-global-gate.test.cjs`
  - Full-batch comparison, not one-bay comparison.
  - Synthetic two-bay case: owned total 22, mixed total 40, so 2 friend cards are used.
  - Synthetic tie keeps 0 friend cards.
  - Explicit friend priority bypasses the maximize-output gate.
- `node tests/ug689-conflicts.test.cjs`
- `node tests/ug689-order.test.cjs`
- `node tests/bonus505.test.cjs` (with the built `dist` tree)
- `node --check chrome/joint-loans.js`
- `node --check chrome/game.js`
- `node scripts/build.cjs`
- `node scripts/verify-release.cjs`

## Rule check
`ugLendPayout440` applies the friend multiplier only to money, shards, and item goals. Geodes, plates, fossils, and depth stay unmultiplied. Underground battle scoring still includes the player's regional shiny-dex bonus and owned Arceus bonus. A borrowed shiny uses the bonus recorded on the friend's card.

## Not tested
No latest private save, real friend list, Android handset, or live dispatch was used. The native game receipt remains authoritative.
