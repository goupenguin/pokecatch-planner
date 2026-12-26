# QA-VX564-taste-deficit-guard · 糖厂/方块「保护已满原口味不重洗」与卡片缺项直出（关联 45、46、47、04、08）

## 五项候选交接摘要

1. **编号及改动范围（`VX564`，与 `VX561` / `VX562` / `VX563` 零冲突）**：
   - **根因**：详情页/彩虹推荐（`chrome/core.js:careDefault`）按中性 1× 威力最高招式给双刀传说定口味（例如 骑拉帝纳·起源、裂空座 均因 130 威力「流星群」推荐喂满 **蓝·涩/特攻 25**，并显示「主攻已满 · 保留口味」）；而糖厂/方块 `shortlist403` 按当天克制属性选招（幽灵/超能力糖厂骑拉帝纳用「暗影潜袭」、大食花方块裂空座用「画龙点睛」），将目标定为 **红·辣/物攻 25**。旧版 `graduation403.js` / `grad-view403.js` 未识别已有另一项已喂口味，直接将已满蓝·涩个体推上「今天练」并建议花彩虹洗掉原口味；同时折叠行与顶部绿框仅写「练到 100 级 5 阶 / 换下 XX」，不区分是差等级、差升阶还是只差吃口味方块（糖）。
   - `chrome/graduation403.js`：
     - 新增 `otherTaste564(m, plus)`（以 `TASTE_FED = 9.5` 区分玩家实际喂过的口味与初始免费 `9.0377` 口味，避免误判未喂宠；`qualified` 使用 `25 - 1e-6` 消除浮点边界误差）；`brief(x)` 附带 `otherTaste` 与 `rewash` 标记；
     - `trainingSet453` 与 `compare405 -> refine448` 跳过 `rewash` 项，避免为洗口味方案浪费自动合练与 6 位单换模拟；
     - 性能减算：缓存与存档无关的 `worldRef564` 图鉴满配基准、`blocArena.evaluate` 去数组分配并传 `skipLegal=true`、`buildCost406` 调用 `C.tasteRoute(..., firstOnly=true)`。
   - `chrome/grad-view403.js`：
     - 升级缓存签名（`moves564` / `g564`），升级后自动刷新旧缓存；
     - 在 `ranked419`、`today453`、`best406`、`priority444`、`tradeoff450`、`road441` 全部拦截 `rewash` 项不入默认「今天练」和前十推荐榜，保留在「比较其他候选」抽屉可手动核看；`today453` 额外返回 `skippedRewash`，在顶部绿框以一行提示 `已保原口味不重洗：✨骑拉帝纳 (起源形态)（蓝·涩已满）`；
     - 新增 `deficit564(x)` 与 `rewashNote564(x)`：标题改为 `练满（100 级 5 阶 + 口味 25）`，绿框新增 `差什么：...`，每条已拥有折叠行直出紧凑缺项标签（如 `已满级满阶 · 缺吃红·辣×25`、`已满级满阶 · 缺吃彩虹×3+红·辣×25`、`88级4阶 · 缺升5阶+经验糖+红·辣×25`、`已有蓝·涩满 · 改红·辣会洗原口味（不建议）`），展开详情增加洗口味警示说明。
   - `chrome/bloc.js`：
     - `B.set` 预编译首领招式属性/AOE/STAB 与阶段累计奖励表 `_got564`/`_rb564`；`B.plan` 改为扁平 `Float64Array` 时钟、内联线性同余与无数组分配单目标结算，支持可选第 6 参 `skipLegal`，96 组对照与 `origin/main` 逐比特零差异。
   - `chrome/calc.js`：
     - `C.tasteRoute` 新增可选第 8 参 `firstOnly = false`，仅需首次达标路线时立即早停（`h === minus` 时零哈希抽取）。
   - `tests/taste-guard564.test.cjs`、`tests/taste-guard564.ui.cjs`：新增逻辑单测与 Chromium / Firefox 双端三视口（390×844 / 820×1180 / 1280×800）UI 联测。

2. **基线 SHA / 分支头**：
   - 基线：`origin/main` `59b9efc`（已核对最新 `origin/main` `58cc595` 仅含 `news-zh.json` 资讯补充，及远端 `origin/handoff/discord-intel` 最新交接）
   - 分支：`side/VX564-taste-deficit-guard`（独立工作树 `.git/vx564`，已核对与 `side/VX563-ui-slim-06332` `7a3bb98` 无代码行冲突）

3. **实际测试及结果**：
   - `node tests/taste-guard564.test.cjs`：PASS（覆盖初始 `9.0377` 不误判、已满蓝·涩骑拉帝纳起源与裂空座自动标 `rewash` 拦截、未喂满级满阶裂空座直出 `已满级满阶 · 缺吃红·辣×N`、`firstOnly` 零差异、`ranked419`/`today453`/`best406`/`priority444`/`bloc`/`candy` 联测）。
   - `node tests/taste-guard564.ui.cjs`：Chromium & Firefox × `390×844` / `820×1180` / `1280×800` 全部 **6/6 PASS**，零横向溢出，已人工目视核验 `390×844` 与 `1280×800` 渲染截图。
   - `B.plan` 逐比特等价对照（16 首领 × 3 口味 × 2 场次 = **96/96 PASS**，JSON 逐字符一致）。
   - 既有专项回归：`graduate403`、`today453`、`list419`、`reward406`、`road441`、`grad440`、`bloc451`、`taste430`、`taste440`、`dex446.ui`（20/20）全部通过。
   - 全量核心回归 `node scripts/qa-core441.cjs`（Playwright 1.65.1）：连续两轮 **`36/36` × 2** 全部通过。

4. **性能旧值 / 新值（同输入 50 宠盒 + #71 大食花方块，预热后同进程交替 A/B 中位数）**：
   - `PCGraduate.bloc` 热态（6 轮交替）：`1444.5 ms → 1073.6 ms`（**`74.3%`**，减算 **`25.7%`**，达成单轮 ≤ 80% 目标）。
   - `PCGraduate.bloc` 冷态（3 轮独立 VM 交替）：`1529.7 ms → 1290.5 ms`（**`84.4%`**，减算 `15.6%`）。
   - `buildCost406` + `C.tasteRoute(firstOnly)`（2000 次，6 轮交替）：`3.02 ms → 1.69 ms`（**`55.8%`**，减算 **`44.2%`**）。

5. **未验项 / 阻塞与交接**：
   - 安卓真机实测与线上最新个人存档现场核对（用户当前 ✨裂空座 是「已满蓝·涩」还是「满级满阶未吃红·辣方块」或「未满级/未满阶」，升级后展开或看列表行即可直接确认）仍待真机验证。
   - 核实当前存在活跃发布负责人窗口 `side/VX563-ui-slim-06332`（`.git/guide403`，13:42:55 已合并 `VX561` 与 `VX562` 正在统筹 `4.0.90` 发布），按 `AGENTS.md` 第 0 节提交并推送 `[ready]` 候选分支 `origin/side/VX564-taste-deficit-guard` 交其统一合入发布，不抢发、不覆盖。
