# 5.3.0 验证记录（VX578）

- 日期：2026-12-26
- 基线：`01f22a8`（`5.2.2`，并完整保留 `5.2.0` 推币机一键投完与三引擎减算、`5.2.1` 一键喂糖 7–13× 提速及 `5.2.2` NPC 0.6.332 推算与对战塔目标路线）
- 资讯核对：`origin/handoff/discord-intel` = `6ec2df3`（无未适配新增确认项）
- 包校验：
  - `pcplanner-chrome.zip`：`3,947,712` bytes（107 文件），SHA-256 `4b4556a3fd8e7923ab57ee90d00aa8214ed437c5e82744779a2b09d3fda15240`
  - `pcplanner-firefox-android-nightly.xpi`：`3,947,868` bytes（107 文件），SHA-256 `007c3061915ac7681e6fe827ede3a82ecf6f7889469dc3995d7ea4e7b8c47ab0`
  - `pcplanner.user.js`：`7,920,182` bytes，SHA-256 `a2e89edcc6e351d82bcdf426591ce3b4dd3c6f11b4b81d37471a8f0906936c57`

## 1. 根治「精英✦ / 精英 V」难度错配（截图 `5559.jpg` 99.675% vs `5560.jpg` 9 胜 4 负）与科学展示升级
1. **根因确认（100% 实测对照线上 `0.6.332` `app.c66a5bfb29.js`）**：
   - 对照线上真实构建验证 `calc.js` 战斗内核在 `72001` 解放胡帕精英✦ 6 组场景与官方 `APP.Adventure` 误差 `≤ ±0.7%`，全部 56 传说区参数、异色加成表、口味倍率与 `DRAIN:{}` 零差异。
   - 截图原队打解放胡帕 `tier=5, chroma=false`（精英 V，HP 36,652）估胜 **`99.7%`**，打 `tier=5, chroma=true`（精英✦，HP 40,297，Boss 全属性 +10%）真实胜率仅 **`60.6%–70.3%`**（与 `5560.jpg` 9 胜 4 负 = `69%` 吻合）。原 `fightOf(pk)` 仅传布尔 `elite` 且未解析 `#evt-pick-head h2` 的 `精英✦` 标记，`worker.js` 依赖可能滞后的 `s.elite[id].t` 导致把精英✦误按精英 V 算。
2. **改动清单（`chrome/core.js`、`chrome/game.js`、`chrome/worker.js`、`chrome/compute.js`、`chrome/bg.js`）**：
   - 新增 `PCP.parsePickerMode575(h2, marked, elite)` 精确识别 `精英✦ / Élite ✨` vs `精英 I–V` 并透传 `mode575` 至 `worker.js` / `compute.js` / `bg.js` 及缓存键 `PCJ.keyOf`，选队横幅同步回显当前难度标签。
   - 新增 `PCP.simPct575(x, n)` 杜绝 `99.675%` 假高精度噪声，改为诚实 `99.7%` / `>99.9%` / `<0.1%`。
   - 新增 `PCP.winAudit575(w, n, sim)`（精确 Wilson 95% 置信区间 + 对数空间单侧二项精确检验 `p < 0.005` + 经验贝叶斯抓捕率平滑）：战斗浮条为精英/异色精英同步启用 `legSimAsk`，去重重复「本队胜率」，直出 `本队 9胜4负 69%（95%区间 42–87%）`，实测显著低于估胜时自动预警 `⚠️ 低于估胜 XX%，建议重排/核对难度`。

## 2. 闲时后台自动预热补齐首领任务与设置状态卡
- `chrome/idle416.js` + `chrome/game.js`：在原有 5 分钟无操作闲时队列（地下/方块/糖厂/团战/对战塔 + `5.2.2` 塔培养与 NPC 预告）中补齐 `boss575` / `prepareBoss575`（预热当前传说区或最高优先级待刷精英/异色精英首领，落盘 `pcpBossIdle575`），并持久化最新进度 `pcpIdleStatus575`。
- `chrome/vx570-ui.js` + `chrome/app.js`：`settingsQuickHub` 新增 `🌙 闲时自动预热（5 分钟无操作）` 状态卡片并修复旧版硬编码 `v4.3.0` 徽章为动态版本号。

## 3. 六大求解器 100% 逐比特无损减算（`-50.5%`）
- **`chrome/bloc.js` + `chrome/graduation403.js`**：Park-Miller PRNG 改为零分支 32 位 `Math.imul` 位运算（经 1,000 万步全验证）、增量 FNV 队键、`evLegal`/`B.legal` 零集合数值校验、展开 10 槽扫描、`light575` 跳过无用分配与复用 `dayObj575`。
- **`chrome/cf.js`**：按需惰性分配 `Float64Array` 对决表（消除全盒 480 怪 18.5 MB 冗余分配）、`duel2` 扁平查表与无阵亡免重选、`coverBits` 32 位位掩码算 `gaps` 与 `a.memo575` 直挂缓存。
- **`chrome/tower-engine.js` + `chrome/tower.js`**：合并 `5.2.0` `cache574` 与 `VX575` 增量 `ne()`（`_koLen575` 同步）、离线跳过无用 `h().queue` 全盒排序、`cachedTeam`/`Game.teamMons` 缓存、`seenUid` 去重、`sharedTower575` 引擎单例复用及内联 `curHp`/`lvl`。
- **`chrome/calc.js`**：`bossRunTrials571` 预热 `lMax[0]`/`lMax[9]` 与正整数 `| 0` 截断（100% 兼容 `ups443` 精确调用序列）。

同输入 480 怪基准对比（`vx575-baseline-ref.json`，100% `deepStrictEqual` 逐比特零差异）：
| 求解项 | 5.1.2 基线 | 5.3.0 新值 | 比率 | 逐比特一致 |
|---|---:|---:|---:|---|
| `bloc_best` | `83.74 ms` | `42.72 ms` | `51.0%` | `BIT-EXACT` |
| `grad_bloc` | `439.64 ms` | `140.58 ms` | `32.0%` | `BIT-EXACT` |
| `cf_best` | `179.25 ms` | `98.48 ms` | `54.9%` | `BIT-EXACT` |
| `tower_plan`（11 样本） | `2086.14 ms` | `830.96 ms` | `39.8%` | `BIT-EXACT` |
| `boss_72001` | `106.68 ms` | `105.59 ms` | `99.0%` | `BIT-EXACT` |
| `boss_150` | `744.04 ms` | `581.50 ms` | `78.2%` | `BIT-EXACT` |
| **合计（6 项）** | **`3639.5 ms`** | **`1799.8 ms`** | **`49.5%`（`-50.5%`）** | **6/6 `BIT-EXACT`** |

## 4. 代码瘦身与冗余清理
- 合并 `chrome/vx570-diag.js` 进 `chrome/diag569.js`（同时导出 `PCPDiag569` 与 `PCP_DIAG570`/`__pcpSampler570`），删除冗余文件 `chrome/vx570-diag.js` 并同步清理 `chrome/manifest.json`、`manifests/firefox-classic.json`、`chrome/planner.html`。
- 从 `chrome/candy-engine.js`（`-11,300 B`）与 `chrome/giant-engine.js`（`-10,664 B`）安全剥离无头模拟器永不调用的 `a.Noel` / `a.XmasScene` HTML5 Canvas 动画死代码（`-21.9 KB`）。
- 顺手修复 `tests/owner441.ui.cjs` 兼容 `5.2.0` 精简推币机按钮后的 `[data-all425]?.click()`。

## 5. 全量自动化验收结果
- `node tests/vx575.test.cjs`：`5/5` PASS
- `node tests/vx577-npc-goal-idle.test.cjs`：`6/6` PASS
- `node tests/vx574.test.cjs` + `node tests/vx574.ui.cjs`（Chromium + Firefox，390/768px）：PASS
- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js`：`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则 **0 漂移**
- `node scripts/qa-domain569.cjs --jobs 4`：12 领域 **`27/27` PASS**
- `node scripts/qa-release443.cjs --all 4`：**`107/107` 历史任务（423 项检查）+ `36/36` 双端原生包视图 + `20/20` 双端 UI + 双轮 `36/36` 核心回归全绿**
- 合入 `5.2.2` 后复跑 `idle416`/`idle418`/`power492`/`qa-domain569`（27/27）与双轮 `qa-core441`（`36/36 × 2`）全绿

## 6. 明确未测项
- 安卓 / iPad 真机实服长挂耗电、精英✦ 解放胡帕实服 20+ 场连续实测验证及 Firefox Nightly 实机安装与 AMO 正式签名待真机确认。
