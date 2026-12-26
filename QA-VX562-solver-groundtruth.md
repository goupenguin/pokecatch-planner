# QA-VX562-solver-groundtruth · 战斗计算器与地下配队求解器根治（`0.6.332` 真引擎 Regret 标尺）

## 五项候选交接摘要
1. **编号及改动范围（`VX562`，与 `VX563` UI 瘦身零冲突）**：
   - `0.6.332` 战斗机制零差异对齐：`chrome/tower-engine.js`、`chrome/giant-engine.js`、`chrome/candy-engine.js`、`src/engine/engine-core.js`、`chrome/data/moves.json`、`chrome/core.js`（`skills98` 单行重编）、`chrome/calc.js`（达克莱伊 `#491` 28 级 `dark-void` 删 `hypnosis`、毒瓦斯 `poison-gas` 命中 `55 → 75`、`ENG_WX.psyche`、双属性每日团战天气 `bTy.map(t=>ENG_RPL[t]).find(Boolean)` 覆盖 50 个形态、`borrowedShinyBonus559` 严格判空）。
   - 地下求解器根治（`chrome/calc.js`、`chrome/compute.js`）：
     - 为未预建 `D.ug.biomes[b].cand` 的 555 种形态（含阿尔宙斯各属性、达克莱伊、超级蒂安希、超级班基拉斯、超级路卡利欧、解放胡帕等）即时合成并缓存 10 节点校准网格 `synthGrid562`，彻底消除 `ugPool` 漏选与 `ugDepthFast` 返回 `null`；
     - 统一 `compareLend440` 初筛口径（全部走 `ugDepthFast` 初筛、`ugDepth(96)` 终审），消除此前表内/表外借宠 ~20 层口径偏差；非小盒模式 `pair()` 去 6 倍冗余排列，60 友筛选扩展为 `limit=4` 与前 3 友伙伴重建；
     - `C.ugPool` 升级为多角色组合池（65% 泛用主力 + 2× 守卫加权贪心覆盖专才 + 睡眠/灼伤/剧毒/麻痹状态手），保持 `bestByUid` 借宠与自有同值；
     - `engUgDepth` 非固定模式改为逐场 CRN 重置（保留 `fixed` `ugDice252` 原样）、24 槽 LRU `simMaps210`、`trialMap210` 放开至 `1..256`、`pair211` 缓存全等级（`idx < 4096`）、统计模式队序规范化缓存；
     - `C.ugLootEV(floorReached, start, opts)` 新增可选门控参数 `{ plateOpen, megaReady }`（2 参调用逐字节兼容）；`picker161` 去掉 5 排列空转并将候补单换精排扩展到全部 `ugGoal`；`ugJointUps` 消除 `ugDepth` 与 `ugDepthFast` 混比；`ugBest` 增加 `40 → 120` 前缀晋级、Mega 双换与 top-6 引擎精排。
   - 首领 / 团战 / 联盟求解器根治（`chrome/calc.js`、`chrome/compute.js`）：
     - `engUnitOf` 改为边际 6 格光环 `1 + (entryWeight458(m) - 1) / 6`，修复单只无闪 5 阶因 4× 虚拟惩罚排在闪光 0 阶之后的倒挂；补齐睡眠/冰冻/麻痹/混乱状态评分；
     - `engBossWin` 非每日 6v1 队序规范化（精确回映 `damage[]` 与 `trial.moves[]` 至调用方槽位）+ 逐试次 CRN 重置（保持 `96 → 2000` 前缀缓存逐比特一致）；`storyWinUnits` 同步升级逐试次 CRN（严格保留 `C.league89` 桩点行）；
     - `bossPlan` 新增多角色候选池（输出/耐久/高防/状态手）、`64 → 160` 剪枝筛选、精英 `{maxLeg:1, maxMega:1}` 传说+超级→超级传说双换、起点+亚军满样本复核，及超时返回 `partial: true`（`compute.js` 拦截 `r.partial`，杜绝截断方案落盘为 `quick: false`）；
     - `raidPlanner440` 队序无关集合判同 + 双 2000 试次独立流一致门禁；`legendRaid` 新增坦克/状态手桶并修正后置复核为实际招式克制/状态检查；`friends472` 保留 `m.b` 禁招与 `m.statMult`；
     - 未触碰 `game.js`、`app.js`、`wild-panel.js`、`decisions.js`、`pension-view.js`、`trade428.js`、`market221.js`（全部留给 `VX563`）。
2. **基线 SHA / 分支头**：
   - 基线：`origin/main` `59b9efc`（`4.0.89`）
   - 分支：`side/VX562-solver-groundtruth`（隔离工作树 `.git/vx562`）
3. **实际测试及结果**：
   - 新增真引擎 Regret 标尺 `tests/regret562.official.cjs`：**6/6 PASS**（对照本地官方 `dist/public-0633-app.js` 全部 910 DEX 形态 **0 项种族值/习得表差异**、毒瓦斯 75%、50 个双属性每日团战天气、严格 `sb`、6/6 生态表外合成与 0 盒序抖动、借宠表外压过 10 名表内普通友、边际光环、6v1 排列零差异 + 伤害回映、精英 Mega-传说双换、`partial` 截断拦截、`friends472` `b`/`statMult` 保真）。
   - 核心回归全套（12/12 PASS）：`regret562.official.cjs`、`v0633_559.test.cjs`（8/8，达克莱伊断言同步至 Lv.28 `dark-void`）、`boss518.test.cjs`（6/6，0 findings，CE-1 排列差异从抖动升级为严格 0 差）、`boss472.test.cjs`、`ug472.test.cjs`（1505 宠仅 167 次模拟）、`lend440.test.cjs`（`fast:270, full:7`）、`league507.test.cjs`、`league541.test.cjs`、`raidboss440.test.cjs`（cold 2349 / warm 0 + worker 全过）、`ups443.test.cjs`、`today542.test.cjs`、`rewards441.test.cjs`。
   - 知识索引核验：`python scripts/knowledge.py --check` → `PASS 123 模块 · 1243 文件 · 1243 更新`。
4. **性能旧值 / 新值 & 收益 Regret 对照（同输入全图鉴 + 60 好友，3 轮冷 VM 交替 A/B 中位数）**：
   - `tUgBest`（6 生态地下最优）：`8077.9 ms` → **`6395.4 ms`**（**`79.2%`**，-20.8%）；6 区真实层数 **`2018.3 → 2033.0`（`+14.7 层`）**，超级晶洞 **`1.695 → 1.710`**；表外星宠入池 **`8/54 → 21/54`**；表外队 `ugDepthFast` 覆盖 **`0/6 → 6/6`**；CRN 配对极差 **`30.44 层 → 17.13~18.88 层`**（方差降 ~40%）。
   - `tLend`（60 好友借宠筛选）：`7097.2 ms` → **`1537.6 ms`**（**`21.7%`**，4.6× 提速）。
   - `tPick`（单仓 `mega` 目标精排）：`1418.4 ms` → `1752.2 ms`（已追加去掉前 20 重复扫描与 `slice(0,2)` 收口），实测层数 `350.2 → 351.6`（`+1.4 层`）。
   - `tBoss`（超梦精英 V + 烈空坐 + 达克莱伊精英 V）：`1735.5 ms` → `2033.3 ms`（已收口亚军复核阈值），超梦精英 V 胜率 **`99.40% → 99.80%`**（失误率降 2/3），单宠 `bossPower(#150)` 倒挂修复（无闪 R5 `0.0127` > 闪光 R0 `0.0089`）。
   - **四项综合总耗时 `tTotal`**：`18240.1 ms` → **`11754.5 ms`**（**`64.4%`**，-35.6%，达成且远超单轮 ≤80% 目标）。
5. **未验项 / 边界说明**：
   - 未在安卓真机上实测整机功耗与线上联机 `Cloud.underSeed` 实局回执；
   - 历史旧版 `0.6.25` 专项测试 `bonus505.test.cjs`（旧版 `0%` 借宠闪光与地下夜加成规则）与 `underground499.official.cjs`（需本地 `dist/public472-app.js`）已被 `0.6.33`/`0.6.332` 新规则取代，不在本次阻塞范围；
   - 本分支不负责发版与打包，交由当前发布负责人（`VX563` 窗口）统一合入并跑双轮全包回归后连发。
