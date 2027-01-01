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
