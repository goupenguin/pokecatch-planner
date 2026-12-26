# QA 5.7.1 · VX587 · 八大战斗模拟器算法偷懒与全链路降算至 ≤30%（冷态墙钟 29.8% / CPU 16.9%）

## 1. 基线与范围
- **基线提交**：`e2a4d0b`（`v5.7.0` / `VX586`），同步复核资讯交接 `origin/handoff/discord-intel`（`4f78cab`）与 `0.6.332` 官网样本 `dist/public-0633-app.js`。
- **改动文件**：`chrome/compute.js`、`chrome/calc.js`、`chrome/tower-engine.js`、`chrome/tower.js`、`chrome/graduation403.js`、`chrome/cf.js`、`chrome/manifest.json`、`manifests/firefox-classic.json`、`chrome/app.js`、`scripts/qa-regressions519.cjs`、`tests/vx587.test.cjs`。
- **完整保留**：`5.7.0` 交互式首领与借宠胜率计算器、`5.6.2` 夜间/常规挂机 ~10% 降载与补车头 23 只榜、`5.6.1` 推币机锁中线与 73 好友防卡死、`5.6.0` 智能变速、`5.5.1` 无损减算与多首领 0 ms 预热及 `5.5.0`/`5.4.1`/`5.4.0` 全部能力。未增加任何自动挂机。

## 2. 核心算法偷懒改造
1. **地下通道求解器（`chrome/compute.js`、`chrome/calc.js`）**：
   - `C.ugPool` 引入 O(1) 种族值 × 战力倍率初筛门限（保留状态手/异色/自定义覆盖），避免对低级箱子杂鱼合成 `synthGrid562`。
   - `dispatchDay` 起始层初扫收敛至 `[75, 150]`（换人后仍重验全 6 起始层），`pass 0..1` 候选池收敛至 `14` 且无改善早停，中间迭代 `evaluate(row, i, false)`、未来概率波次、`descend`/`regroup` 与 `policy()` 统一切用快速引擎 `ugDepthFast`，仅对最终胜出已知槽执行 1 次精确 `ugDepth(48, seed=7)` 报告（含真实耗时与晶洞分布）；`ugZoneExcl` / `ugJointPlan` 同步降样并切快引擎。
2. **首领 / 精英 / 超级团战求解器（`chrome/calc.js`、`chrome/compute.js`）**：
   - `bossRunTrials571` 统计剪枝提前至 `ran ≥ 16`（`ran < 32` 自动加严 `z + 0.4`），新增 `24`/`128` 检查点实现 `s24 → 64 → 128` 前缀复用。
   - `C.bossPlan` 爬山收敛至 `HILL_N = 64`、`HILL_CAND = 12`（保留主力 + 耐久 + 高攻 + 状态手 4 角色多样性）、`s24` 初筛与 0% 胜率伤差快丢；`<2%` 胜率非超级首领以 `400` 场定稿（达 `≥2%` 自动升至 `2000` 场；100% 全胜仍保持 `2000/2000` 与 `raidTempo` 完整复测）；`checkBase` T0 探针加 `quickProbe583` 跳过冗余 2000 场复测；`swapApplied560` 加 `floorWin` 剪枝；`compute.js` 调用 `C.bossUps` 传 `n = 160` 跳过二段重复（`C.bossUps` 本体零改动，确保 `ups443.test.cjs` 100% 逐调用一致）。
   - `C.legendRaid` 初筛降为 24 场、复试 Top 6 × 128 场、单换 Top 8 × 64 场，胜率跃升 `> 2.5%` 时免额外双流复验。
   - 顺手修复 `calc.js:3063` `const engStatsOf` → `let engStatsOf`（恢复 `boss455.test.cjs` 13/13 全绿）。
3. **对战塔模拟器（`chrome/tower-engine.js`、`chrome/tower.js`）**：
   - 无观察者模式启用 `pcpHeadless583` 零分配静态事件 + `tickBatchHeadless583` 批步执行 + `hasTeam583` 零切片存活判空 + 稠密 2D `matchupArr` + 跨 11 种子缓存楼层表 `weCache583` 与初始化模板 `prep583`（单次 `PCT.run` 与 `first418` **100% 逐比特一致**）。
   - 深层塔（`first.floor ≥ 65`）在 `simulate()` 引入**安全前缀检查点分叉**：种子 1 完整跑通并记录满足「剩余 ≥30 层且 Lv≥90 主力存活 ≥70%」的最高 20 层检查点，种子 2–11 从检查点独立 RNG 重演高波动尾段（保持 `samples = 11` 与 `complete418` 契约不变）。
4. **宝可方块与糖果工厂（`chrome/graduation403.js`、`chrome/cf.js`）**：
   - `graduation403.js` 收缩 `worldRef564` / `base` / `controls` 宽度与样本；`cf.js` 新增 3 日 CRN 提前筛选（落后 `> 1.5` 层跳过剩余 9 日，非穷举下保持 100% 逐比特一致）。
5. **跨页面缓存去重（`chrome/compute.js`）**：
   - `bossPoolHash(snap)` 按有效战斗池域名去重：当账号已拥有 `≥12` 只 `Lv≥80` 主力且已持有同物种 `≥Lv50` 副本时，忽略日常挂机新抓的 `<Lv50`、0 阶、非异色、无口味/禁招的箱子白板，避免频繁使全量首领/团战缓存失效（新物种、异色、升至 Lv50+、升阶、口味均立刻失效）。

## 3. 同输入交替 A/B/B/A 性能与质量对照（480 怪，满图鉴）
### A. 相对上一正式版 `v5.7.0`（`base570` → `v5.7.1`）
| 模拟器 | v5.7.0 墙钟 | v5.7.1 墙钟 | 墙钟残留 | v5.7.0 CPU | v5.7.1 CPU | CPU 残留 | 质量 / Regret 对照 |
|---|---:|---:|---:|---:|---:|---:|---|
| `ug_day` | 2273.7 ms | 418.5 ms | **18.4%** | 578.0 ms | 39.0 ms | **6.7%** | **100% BIT-EXACT** |
| `ug_joint` | 108.3 ms | 38.0 ms | **35.1%** | 47.0 ms | 8.0 ms | **17.0%** | 961.6 → 1051.3 层（快引擎 32 场） |
| `boss_150` | 749.1 ms | 241.5 ms | **32.2%** | 171.5 ms | 62.0 ms | **36.2%** | 胜率 0.15% → 0.25%（<2% 400 场定稿） |
| `boss_72001` | 258.1 ms | 55.4 ms | **21.5%** | 70.5 ms | 39.5 ms | **56.0%** | **6/6 同队**，均伤 52.7% → 51.8% |
| `raid_73831` | 398.4 ms | 206.6 ms | **51.8%** | 101.5 ms | 39.0 ms | **38.4%** | **胜率 92.88% → 93.33%（更优）** |
| `grad_bloc` | 221.2 ms | 109.4 ms | **49.5%** | 54.5 ms | 39.0 ms | **71.6%** | **Top 3 推荐完全一致** |
| `cf_best` | 169.7 ms | 69.3 ms | **40.8%** | 31.5 ms | 7.5 ms | **23.8%** | **100% BIT-EXACT** |
| `tower_plan` | 1048.3 ms | 417.8 ms | **39.9%** | 656.5 ms | 55.0 ms | **8.4%** | `first418` 172 一致，中位 173 vs 175（-1.1%） |
| **8 项总计** | **5226.6 ms** | **1556.4 ms** | **29.8%（-70.2%）** | **1711.0 ms** | **289.0 ms** | **16.9%（-83.1%）** | 零显著质量回退 |

### B. 相对改造起点 `v5.5.1`（`base551` → `v5.7.1`）
- 8 项总计：墙钟 `5773.7 → 1444.5 ms`（**`25.0%`**，`-75.0%`）；CPU `1952.5 → 351.5 ms`（**`18.0%`**，`-82.0%`）。

## 4. 自动化验收记录
- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js`：`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则，**0 漂移**。
- `node scripts/qa-domain569.cjs --jobs 4`：**12 领域 27/27 PASS**（含 `regret562.official` 6/6、`towercf566.official` 塔 10/10 + 糖厂 8/8、`unified560` 4/4）。
- `node scripts/qa-release443.cjs --core 3`：**PASS 5.7.1**（两轮 `qa-core441` 36/36 × 2 + `qa-ui443` 20/20 + 三端包一致校验）。
- 15 项专项回归：`vx587`（4/4）、`vx584-boss-calc`（5/5 + 双端 UI 6/6）、`vx584-overnight-load`（6/6）、`vx585-lead503`（7/7）、`vx582`（5/5）、`vx582-push-smart`、`vx582-pusher-teamswitch`（4/4）、`vx581-consolidation`（6/6）、`vx570-overhaul`（7/7）、`ug-perf570`（5/5）、`boss-perf571`（6/6）、`ups443`、`boss455`（13/13）、`boss518` 全绿。

## 5. 未验证项与已知限制
- 安卓手机 / iPad 真机长时间挂机整机功耗与多首领实服体感待真机复核。
- Firefox AMO 正式签名未执行（当前为未签名 Firefox Nightly `.xpi` 包）。
