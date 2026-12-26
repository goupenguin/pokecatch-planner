# QA-5.5.1 · VX582 · 战斗模拟器全链路 100% 逐比特无损减算、后台多首领闲时 0 ms 预热与 Worker 热驻留

- **版本**：`5.5.1`（`VX582`，基于 `origin/main` `5.5.0` `84eb844`，完整保留 `5.5.0` 架构大收敛 `-475 KB`、`5.4.1` 14 处防闪烁/16 项审计修复与 `5.4.0` 游戏原生渲染提帧降载引擎）
- **资讯核对**：`origin/handoff/discord-intel` `4f78cab`（官方构建 `0.6.332` / `app.c66a5bfb29.js` / `BUILD e2057e16bb`，无新游戏版本）
- **安装包 SHA-256**：
  - `pcplanner-chrome.zip`：`e83e643fc092d605b1531f287eb6b72db02931f3b789dc6860136ba0892457c7`
  - `pcplanner-firefox-android-nightly.xpi`：`cdf91cf73597b70e6465a336e0e2d2f2fa443ad7167e14d359bcbf3f1651379e`
  - `pcplanner.user.js`：`6d4d1e903acc61c203003bb71c07eae6d28893405ea7fecfb2c72d8fcb19b084`

## 1. 核心改动与逐比特无损原理
1. **地下通道战斗与排班求解器（`chrome/calc.js`、`chrome/compute.js`）**：
   - `C.ugDepthFast` 新增精确单刷检查点跳过 `checkCpSolo579`（基于 IEEE-754 单调性，任一队员满血独吃 `[fi0, fi1)` 后仍 `h > 0` 则三人队必全员满血抵达营地，O(1) 跳过整段战斗）与单整数键 `P.depth579` 缓存（取代 3 个字符串键 `Map`）；
   - `costMon579` 按 `(i, l, r, s, taste)` 直连个体缓存花费表，`costMemo` 扩容 `1024 → 8192`、`sharedCosts176` 扩容 `512 → 2048`；
   - `intern176` / `pair211` / `fightStat3` 以零颠簸密集数组 `al.pairsArr579` 替换原上限 2048 易抖动的 `Map`，收拢单入口紧凑 `fightStat3`（去除 97.5% 命中旁路的 27 参中转并内联高频 `doSm` 随机抽取，冷路径 `ugRollMulti579` / `ugTrySm579` / `ugTrySec579` 保持外置以控字节码体积）；
   - `ugMoveInfo` / `ugSpec` 预计算 `accU32` 与 `base579`，`engUgDepth` 外提 `ensureAllyCap570` 至每层一次并增加无状态满员 1 击秒杀快路径；`compute.js` `ugJointPlan` 去 `JSON.stringify`、`dispatchDay` 缓存 `row._odds579`。
2. **首领 / 精英 / 超级团战求解器（`chrome/calc.js`）**：
   - `bossModeCfg` 缓存含光环队伍（将 `auraVal` 纳入缓存键）并预拼 `ckPrefix579` / `ctxMid579`，`compileAlly` 去除热路径 `toFixed()`；
   - `engBossWin` 放开全默认种子首领的通用 `raidPrefix440` 前缀续算（`bossPlan` `64 → 160 → 2000` 及 `bossPlan → bossUps` `160 → 800` 完整复用截断与筛查前缀），`bossDoBurst571` 使用整数截断。
3. **对战塔模拟器（`chrome/tower-engine.js`、`chrome/tower.js`）**：
   - 完整保留 `5.5.0` `__pcpE*581` 工厂去重的同时，新增整数属性相克矩阵 `effMat579` / `dexTiOf579` / `eff579`、预编译招式缓存 `learn579`、楼层节点非枚举 `_nw579`（`noWx579`，消除每步 `WEATHER.current` 查询）、`No()` 零分配插入排序、`ha566` 单敌直返、`Ut()` 稳定性快跳（`po()` 直接复用存活攻守引用）与单段 `So()` 扁平快路径；
   - `tower.js` 跨 `sessionC05` 共享按昼夜阶段隔离的 `sharedTower575.caches579`（上限 2048），`game.curHp` 在 `r.max != null && hp <= r.max` 时免 12 字段行扫描。
4. **后台静默多首领预热（0 ms 命中）与 Worker 热驻留（`chrome/idle416.js`、`chrome/cache.js`、`chrome/game.js`、`chrome/app.js`）**：
   - `idle416.js` 新增 `bossTargets579` / `bossIdleKey579` / `matchBossCache579`，将闲时预热扩展至前 3 位未捕传说/精英首领并写入上限 8 条的 `pcpBossCache579`（按 `ver/day/owner/tag/stage/mode575/roster91/weather/night` 严格隔离，同时镜像主目标至 `pcpBossIdle575`）；
   - `cache.js` `schedule0()` 与 `game.js` `#evt-pick` `recOf()` 直接消费 `pcpBossCache579` 实现 **0 ms、0 Worker 命中**；
   - 活跃页签 Worker 空闲驻留 `IDLE_TTL` 与 `blocArmIdle` 由 `60s` 延至 `180s`（切入后台 `document.hidden` 仍立即释放，零后台耗电）。
5. **顺手修复两项过期历史 UI 测试断言**：`tests/panel543.ui.cjs` 兼容 `5.4.0` 默认开启的加速开关、`tests/forecast558.ui.cjs` 对齐 `5.2.2` 对战塔精简文案。

## 2. 同输入性能与 100% 逐比特一致性实测（480 怪满图鉴）
- **逐比特等价校验**：8/8 全部模拟器输出经 `assert.deepStrictEqual` 逐字段比对 **`100.00% BIT-EXACT`**（胜率、队伍、层数、晶洞、伤害、回合与升级序列零偏差）。
- **冷启动综合对照（同输入 480 怪，优化前 vs 本版）**：

| 模拟器场景 | 优化前基线 | 本版耗时 | 比率 / 降幅 | 一致性 |
| --- | ---: | ---: | ---: | --- |
| `ug_day`（地下全天 4 槽） | 2594.9 ms | 2070.8 ms | **79.8%**（-20.2%） | BIT-EXACT |
| `ug_joint`（地下 4 生态联合） | 190.9 ms | 101.5 ms | **53.2%**（-46.8%） | BIT-EXACT |
| `boss_150`（超梦精英 + 升级） | 842.1 ms | 651.2 ms | **77.3%**（-22.7%） | BIT-EXACT |
| `boss_72001`（超级胡帕精英） | 273.1 ms | 253.8 ms | **92.9%**（-7.1%） | BIT-EXACT |
| `raid_73831`（超级团战） | 434.5 ms | 392.5 ms | **90.3%**（-9.7%） | BIT-EXACT |
| `tower_plan`（对战塔 11 种子） | 1260.7 ms | 917.6 ms | **72.8%**（-27.2%） | BIT-EXACT |
| `grad_bloc`（对照组，未改） | 210.7 ms | 201.8 ms | 95.7% | BIT-EXACT |
| `cf_best`（对照组，未改） | 174.1 ms | 170.5 ms | 97.9% | BIT-EXACT |
| **本次优化 6 项小计** | **5596.1 ms** | **4387.3 ms** | **78.4%（-21.6%）** | **6/6 BIT-EXACT** |
| **8 项全冷态总计** | **5980.9 ms** | **4759.6 ms** | **79.6%（-20.4%）** | **8/8 BIT-EXACT** |

- **闲时预热与热态场景**：
  - 闲时预热命中首领/精英（`pcpBossCache579`，前 3 名目标）：规划器 `cache.js` 与原生 `#evt-pick` **0 ms 命中、0 次 Worker 启动**（较冷算 `-100%`）；
  - 活跃页签 3 分钟内切回页面：Worker 保持热驻留免重初始化（切后台立即释放）。

## 3. 自动化验收清单
- `tests/vx582.test.cjs`：**5/5 PASS**（`ugDepthFast` 前缀/变更隔离、`fightStat3`/`pairsArr579` 一致性、`raidPrefix440` 截断续算与光环隔离、对战塔昼夜隔离、多首领 `pcpBossCache579` 0 ms 命中与 180s 热驻留）
- `tests/vx581-consolidation.test.cjs`（6/6，三引擎 `2,053,524 B` 去重完整保留）+ `tests/vx581-consolidation.ui.cjs`（Chromium + Firefox）：**PASS**
- `scripts/audit-official569.cjs --bundle dist/public-0633-app.js`：**0 漂移**（910/910 物种、324/324 相克、437 招式、7 规则）
- `scripts/qa-domain569.cjs --jobs 4`：**12 领域 27/27 PASS**
- `scripts/qa-core441.cjs`（两轮）：**36/36 × 2 PASS**
- `scripts/qa-ui443.cjs`：**20/20 PASS**
- `tests/picker441.ui.cjs`（双端扩展/用户脚本 × 390/820/1280）：**36/36 PASS**
- `scripts/qa-regressions519.cjs`：**108/108 PASS（428 项全绿）**
- 专项回归：`tests/boss455.test.cjs`（13/13）、`tests/ug-perf570.test.cjs`（5/5）、`tests/boss-perf571.test.cjs`（6/6）、`tests/regret562.official.cjs`（6/6）、`tests/towercf566.official.cjs`（3/3）、`tests/vx578-audit-flicker.test.cjs`（10/10）、`tests/vx578-flicker.ui.cjs`（8/8）、`tests/vx579-game-fps.test.cjs`（5/5）、`tests/vx579-game-fps.ui.cjs`（Chromium `-88.4%` / Firefox `-69.6%`）全绿。

## 4. 明确未验证项（如实披露）
- 未在安卓手机 / iPad 真机实服连续挂机测量整机真实电池功耗与多小时 `pcpBossCache579` 命中体验；
- Firefox 扩展包仍为 Nightly 未签名包（AMO 官方正式签名未验证）；
- 未新增任何自动挂机或自动点击操作，存档保持严格只读。
