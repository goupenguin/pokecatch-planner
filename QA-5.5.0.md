# 5.5.0 验证记录（VX581 · 架构大收敛与多卡合一瘦身）

- 日期：2026-12-27
- 基线：`318cd2f`（`5.4.1`，完整保留 14 处防闪烁修复、全量 16 项 Bug 修复、`5.4.0` 游戏原生渲染提帧降载引擎及 `5.3.0` 精英✦/精英V模式对齐与求解器减算）
- 资讯核对：`origin/handoff/discord-intel` = `4f78cab`（0.6.332 无新版本；继续严守只读存档、不自动提交交易/挂机红线）
- 包校验：
  - `pcplanner-chrome.zip`：`3,803,975` bytes（104 文件），SHA-256 `6828827c2e53c9fad23466f873ce33a5c4382a910424f2241a4035424b5fecb5`
  - `pcplanner-firefox-android-nightly.xpi`：`3,804,174` bytes（104 文件），SHA-256 `97e4e853faab309d4b63c5f10d778de28a11ca675425b44aa45bec72b384c80b`
  - `pcplanner.user.js`：`7,722,646` bytes，SHA-256 `1380091604b0f6102a1df0f99cb13096bc4ff4b491ac285e529a1e8106b95068`

## 1. 引擎与战斗内核深度收敛（减重 `-475.7 KB`）
1. **三套离线模拟引擎公共数据与模块彻底合一（`chrome/engine-data570.js`、`chrome/candy-engine.js`、`chrome/giant-engine.js`、`chrome/tower-engine.js`）**：
   - 补齐 `candy-engine.js` 对 `engine-data570.js` 的 `__pcpEngineHabitats570`（`-52.9 KB`）与 `__pcpEngineChapters570`（`-116.1 KB`）复用，并将共享栖息/章节数据同步至 `0.6.332` 最新版。
   - 将三引擎中完全重复的 14 个游戏子模块（`KALOS`/`UNOWN`/`TYPES`/`LEAGUE_TEAMS`/`FORMS`/`WEATHER`/`STATUS`/`Mega`/`Underground`/`Events`/`Raids`/`WorldBoss`/`BlocBoss`/`Fete15`）抽离为无状态独立工厂函数（`__pcpEngine*581(a, e)`），每次实例化隔离独立状态、零串扰。
   - 清理三引擎内无用的死 `SaveWire` 序列化实现（`-38.4 KB`）。四文件合计从 `2,522,793 B` 降至 `2,047,127 B`（**`-475,666 B`，`-18.85%`**）。
2. **单源战斗内核扩展与全 Worker 接入（`chrome/combat-core569.js`、`chrome/bloc.js`、`chrome/cf.js`、`chrome/calc.js`、`chrome/core.js`、`chrome/save-worker.js`、`chrome/strategy.js`、`chrome/blocworker.js`、`chrome/planner.html`）**：
   - `combat-core569.js` 扩展导出共享单源 `TYPE_ZH`、`TASTE_ITEM`、`EV_SB`/`EV_MEGA`、`evSingle`/`evKey`/`evKeyNum`/`evLegal`、`fnv1a`、`pmRng`、`tasteCurve`/`tasteMult`。
   - `bloc.js`、`cf.js`、`calc.js`、`core.js` 全面委托上述共享原语；`calc.js` 合并重复的 `ugTasteMultOf`/`tasteMultOf`、`ugEngStatsOf`/`engStatsOf`、`C.tasteGain`/`tEff` 并将 `storyEffRaw` 接入 `Float32Array` 快路径；`cf.js` `F.today` 复用 `PCP.ugDate()` 并缓存 `Intl.DateTimeFormat`；`save-worker.js`、`strategy.js`、`blocworker.js` 与 `planner.html` 均前置加载 `combat-core569.js`。

## 2. 监控、HUD、死文件与 Worker 合并
1. **3 路 `PerformanceObserver('longtask')` 监控合一（`chrome/render-mode.js`、`chrome/diag569.js`、`chrome/hud-health.js`）**：
   - 由 `render-mode.js` 维护唯一长任务观测器并暴露 `PCP.onLongTask581(fn)` 订阅总线；`diag569.js` 移除加载即启动的独立观测器，改为按需订阅共享总线；5 分钟实机采样器同样复用总线。
2. **HUD 合并与死文件/冗余注入清理（`chrome/hud-health.js`、`chrome/manifest.json`、`manifests/firefox-classic.json`、`chrome/planner.html`、`scripts/classic-build.cjs`）**：
   - 将 `chrome/hud-perf.js` 完整并入 `chrome/hud-health.js`（单 `<style>`、单清理函数、直读闭包计数、接入共享长任务总线），删除 `chrome/hud-perf.js`、`chrome/config.js`、`chrome/icon-128.png`。
   - 双端清单 `content_scripts` 移除 `hud-perf.js`、`action-guard569.js`（无调用）、`planner-store569.js`（仅面板使用），游戏页注入脚本由 `30 → 27` 个；清理两份清单中重复的 `web_accessible_resources`；用户脚本 `pack{}` 剔除仅扩展可用的 `away309/away310/recovery.js`。
3. **方块 Worker 合一（`chrome/evtworker.js`、`chrome/app.js`）**：
   - `evtworker.js` 新增 `blocSummary581` 消息路径，`app.js` `blocRun()` 直接复用 `evtworker.js`（不再另起 `blocworker.js` 线程；保留磁盘文件以兼容旧仓库检查）。

## 3. 多卡合一（设置 / 终局培养 / 首页 / 图鉴交换 / 收益 / 对战塔 / 原生野闪）
1. **设置页（`chrome/app.js`、`chrome/vx570-ui.js`）**：移除 `health74()` 内重复的渲染模式与加速开关（统一由顶部 `⚡ 常用设置直达` 接管），合并 `v7-style`（配色/大小）进「显示与交互」单卡，折叠「即将提醒」，「存档备份」并入偏好备份格，移除与首页重复的夜间汇总。
2. **培养与终局毕业（`chrome/endgame-view565.js`、`chrome/planner-store569.js`、`chrome/app.js`）**：将「今日最值得先练」与「背包库存 Top 3 ROI」合并为 1 张去重 Top 3 优先卡；精简 `global569` 去除第 3 份重复核心榜（保留好友 3 次名额分工与世界首领预告）；移除「进阶明细」下重复的「单宠喂糖」子栏与「路线」页重复的喂糖卡；终极毕业页不再叠加重复顶栏建议条。
3. **首页（`chrome/app.js`）**：在 `dailyCockpit` 生效时自动隐藏 `homeQuick105` 重复的 `tiles105`（仅留未涵盖的超级石）、`quick302` 与 `daily105`（无驾驶舱时自动保留完整回退）；精简 `goalsCard` 重复的地下/培养入口与 `moreHome300` 重复快捷行及队伍培养抽屉。
4. **图鉴 / 交换 / 收益 / 对战塔 / 原生野闪（`chrome/app.js`、`chrome/game.js`）**：图鉴「更多收集工具」移除重复的 `tradeGuide107()` 改为 1 行直达按钮；原生交换路由去除重复 `dex:trade`；图鉴条目在 `.chan570` 生效时不再重复输出狙击链接；收益页移除重复 `focus8()` 与指向自身的 `homeFlight()`；对战塔未开打战报收进折叠并去除重复批量试算；原生冒险页显示详细野闪指引导卡时精简悬浮条 `wildmod` 副行文案。

## 4. A/B 实测对照（`5.4.1` vs `5.5.0`）
| 指标 | `5.4.1` 旧值 | `5.5.0` 新值 | 变化 |
|---|---:|---:|---:|
| 三引擎 + `engine-data570.js` 源码合计 | `2,522,793 B` | `2,047,127 B` | **`-475,666 B`（`-18.85%`）** |
| `pcplanner-chrome.zip` | `3,954,990 B`（107 文件） | `3,803,975 B`（104 文件） | **`-151,015 B`（`-3.82%`）** |
| `pcplanner-firefox-android-nightly.xpi` | `3,955,173 B`（107 文件） | `3,804,174 B`（104 文件） | **`-150,999 B`（`-3.82%`）** |
| `pcplanner.user.js` | `7,941,102 B` | `7,722,646 B` | **`-218,456 B`（`-2.75%`）** |
| 游戏页注入脚本数 / 大小 | `30` 个 / `3,082,373 B` | `27` 个 / `3,070,294 B` | `-3` 个 / `-12,079 B` |
| 游戏页 `PerformanceObserver('longtask')` 实例 | `3` 个 | `1` 个 | **`-66.7%`** |
| 设置页渲染/加速开关组数 | 各 `2` 组 | 各 `1` 组 | **`-50%`** |
| 终局毕业页优先推荐卡数量 | `3` 块（今日+库存+全局Top5） | `1` 块统一 Top 3 + 精简名额卡 | 去重合并 |

## 5. 全量自动化验收结果
- `node scripts/qa-core441.cjs` 两轮：**`36/36 × 2` PASS**
- `node scripts/qa-domain569.cjs --jobs 4`：12 领域 **`27/27` PASS**
- `node scripts/qa-ui443.cjs --jobs 3`：**`20/20` PASS**（Chromium + Firefox × 390/820/1280px）
- `node tests/vx581-consolidation.test.cjs`（**`6/6` PASS**）+ `node tests/vx581-consolidation.ui.cjs`（Chromium + Firefox **PASS**）
- `node tests/vx578-audit-flicker.test.cjs`（**`10/10` PASS**）+ `node tests/vx578-flicker.ui.cjs`（**`8/8` PASS**）
- `node tests/vx579-game-fps.test.cjs`（**`5/5` PASS**）+ `node tests/vx579-game-fps.ui.cjs`（Chromium `-90.2%` / Firefox `-81.4%` **PASS**）
- `node tests/vx570-overhaul.ui.cjs`（**`6/6` PASS**）+ `node tests/vx569.ui.cjs`（**`3/3` PASS**）+ `node tests/ui566.ui.cjs`（**`4/4` PASS**）
- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js --check`：`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则 **0 漂移**
- `node scripts/classic-build.cjs` 与 `python scripts/knowledge.py --check` 通过

## 6. 明确未测项
- 安卓 / iPad 真机实服长挂整机功耗、实服联机交换/好友借宠回执与 Firefox AMO 正式签名待真机确认。
