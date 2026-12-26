# 4.0.91 · VX564 全游戏终极毕业体系、四端统一口味不重洗与卡片缺项直出

基线 `f3b23fe`（`4.0.90`，含 `VX561` 死号转糖、`VX562` `0.6.332` 真引擎与求解器根治、`VX565` 地下自动换队修复与 `0.6.332` 天气超级团战），合入已就绪分支 `side/VX564-taste-deficit-guard`（`38006cd`）。开工与发版前均已核对远端 `handoff/discord-intel:DISCORD-HANDOFF.md` 最新交接（`6ec2df3`）及 `origin/main` 增量。全程离线合成存档与断网浏览器验证，存档严格只读，未操作真实账号，未新增自动挂机。

## 01、04、08、10、12、45、46、47 · 改动摘要

- **全游戏终极毕业离线求解（`scripts/precompute-endgame565.cjs` → `chrome/data/endgame565.json`，14.7 KB）**：
  - 使用真实 `PCB`/`PCF`/`guides.json`（仅限已开放形态 `open408`）三遍求解全部 18 系糖厂 6 人队、16 方块首领 10 人队、6 地下生态 3 人队；
  - 为 313 物种锁定全玩法唯一终极口味（彻底消除详情页与糖厂/方块口味互相打架），按跨玩法覆盖场次汇总 125 只终极核心（如 ✨伊裴尔塔尔 10 场、✨帝牙卢卡 9 场、✨凤王 9 场、✨原始盖欧卡 9 场、✨固拉多 8 场、✨焰白酋雷姆 7 场、✨捷克罗姆 7 场）。
- **四端统一口味 + 保护已满原口味不重洗（`chrome/core.js`、`chrome/game.js`、`chrome/evtworker.js`、`chrome/graduation403.js`、`chrome/grad-view403.js`）**：
  - `careDefault` 与 `graduation403.collect` 共享 `endgame565.tastes` 唯一口味；若个体已喂过/已满另一主攻口味（`> 9.5` / `≥ 25-1e-6`，如已满蓝·涩的 ✨骑拉帝纳·起源），双端自动保留原口味并拦截洗口味建议不入「今天练」、前十榜与自动合练，在顶部绿框明确提示 `已保原口味不重洗：...`。
  - 糖厂/方块卡片标题更新为 `练满（100 级 5 阶 + 口味 25）`，绿框与每行折叠态直接写清 `差什么`（如 `已满级满阶 · 缺吃红·辣×25`、`88级4阶 · 缺升5阶+经验糖+红·辣×25`）与 `🏆 终极·N场` / `过渡` 标记；同收益优先推荐终极核心。
- **「培养 → 🏆 终极毕业」总表（`chrome/endgame-view565.js`、`chrome/planner.html`、`chrome/app.js`）**：
  - 新增总进度条（已毕业 / 已有待练 / 待收集）、今日最值得先练的终极核心（自动对接今日糖厂/方块并附一键跳转核收益）、四切页（`🔥 待练优先` / `✅ 全部核心` / `🔍 未拥有` / `📋 各玩法最强队` 含 18 系糖厂 / 16 方块 / 6 地下，当日置顶并逐格显示 `✅ 已毕业 / 🟡 缺什么 / ⬜ 未拥有`）。
- **性能与减算对照（`chrome/bloc.js`、`chrome/calc.js`、`chrome/graduation403.js`）**：
  - `B.set` 预编译首领招式与阶段累计奖励，`B.plan` 扁平化 `Float64Array` 时钟与无数组分配单目标结算（16 首领 × 3 口味 × 2 场次 = **96/96 逐比特零差异**）；缓存 `worldRef564`；`C.tasteRoute` 新增 `firstOnly` 早停。
  - 同输入 50 宠盒 + `#71` 大食花方块交替 A/B 中位数：`PCGraduate.bloc` 热态 `1444.5 ms → 1073.6 ms`（**74.3%**，减算 **25.7%**），冷态 `1529.7 ms → 1290.5 ms`（84.4%）；`buildCost406 + tasteRoute(firstOnly)` `3.02 ms → 1.69 ms`（**55.8%**，减算 **44.2%**）；`PCEndgameView565.summarize` 静态查表单次线性扫箱 < 1 ms。

## 整包与回归验收

- `node scripts/precompute-endgame565.cjs --check`：PASS。
- `node tests/endgame565.test.cjs` & `node tests/taste-guard564.test.cjs`：PASS。
- `node tests/endgame565.ui.cjs` & `node tests/taste-guard564.ui.cjs`：Chromium & Firefox × `390×844` / `820×1180` / `1280×800` **12/12 PASS**，零溢出；`tests/line-switch441.ui.cjs`（3/3）与 `tests/dex446.ui.cjs`（20/20）PASS。
- `node scripts/qa-core441.cjs`：合入 `4.0.90` 后两轮核心回归 **`36/36` × 2** 全过。
- `node scripts/classic-build.cjs` + `node scripts/verify-release.cjs`：Chrome ZIP、Android Firefox XPI、Tampermonkey `pcplanner.user.js` 三端产物、`version.json` / `firefox-version.json` / `updates.json` 及 `python scripts/knowledge.py --check` 全量校验通过。
- 文档核对：已复核 `AFK-GUIDE.md`、`AFK-REFERENCE.md`，挂机与省电机制未变更。

## 未测项与下一步

- 安卓真机实测功耗、触控手势与线上个人真实存档（含 ✨裂空座 / ✨骑拉帝纳·起源）现场核验仍待实机确认。
- 本机另一工作树 `.git/guide403`（`release/4.1.0` 全界面 390px 瘦身）未触碰，后续可直接基于 `4.0.91` 合入。
