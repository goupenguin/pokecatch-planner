# QA-6.0.0 · VX600 · 72 小时 CDP 零泄漏压测封板大版本

- **版本**：`6.0.0`（`VX600`，基于 `origin/main` `5.9.0` `702fcea`，完整串联 `5.8.0` → `5.9.0` → `6.0.0` 三波 19 路零冲突多模型升级）
- **资讯核对**：`origin/handoff/discord-intel` `4f78cab`（官方构建 `0.6.332` / `app.c66a5bfb29.js`，严格只读玩家存档、未新增自动挂机）
- **安装包校验**：见 `version.json` / `firefox-version.json` / `updates.json` 固定提交 SHA 与三端 SHA-256

## 1. 六路零冲突核心改动与 2 处真实历史 Bug 根治

1. **单所有权原生插槽注册表 + `game.js` 空 `catch` 清扫 + 根治两处潜伏 `ReferenceError`（`VX600A`：`chrome/game.js`、`chrome/vx570-ui.js`、`tests/vx600-slot-registry.test.cjs`）**：
   - 新增 `pcpSlotRegistry600`（接入九大原生导航条与寄养倒计时，10,000 次同签名挂载仅 1 次渲染、0 DOM 变更，离页 6 项资源计数全部归零）及只读 `window.__pcpHealthSummary600()`。
   - 将 `chrome/game.js` 残余空 `catch {}` 从 `198 → 4`（**`-98%`**，全文件共 292 处接入 `swallow588`；34 个新增静态标签全部同步注册到 `vx570-ui.js` `diagTags590` 白名单）。
   - **新诊断系统当场挖出并根治两处潜伏已久的真实 `ReferenceError`**：
     - `chrome/game.js:1502` `stGet('pcpRender74')` 位于子 IIFE 外，每次加载必抛 `ReferenceError: stGet is not defined` 导致启动从未同步 `storage.local` 渲染模式；已改为直接安全调用 `browser/chrome.storage.local.get('pcpRender74')`。
     - `chrome/game.js:13258` `clearMarks()` 内残留幽灵引用 `btn.style.bottom='90px'`，每次清标必抛 `ReferenceError: btn is not defined`；已彻底清除。
2. **规划页切页 ≥25% 提速（`VX600B`：`chrome/app.js`、`tests/vx600-tab-switch-perf.test.cjs`）**：
   - 复用未变快照的图鉴/盒子等节点并在快照、同签名换号、跨日、筛选/搜索变更时精确失效；暴露冻结只读 `window.__pcpPanelHealth600()`。
   - Chromium 9 组交错（480 宠，225 组 DOM 与表单状态 100% 一致）：重复四次切页含排版 **`23.20 → 10.50 ms`（`-54.74%`）**、完整会话（首次+5 次回访）**`212.60 → 145.00 ms`（`-31.80%`）**；连续 204 次切页监听与 Worker 零增长。
3. **油猴单文件包（`pcplanner.user.js`）无损大瘦身（`VX600C`：`scripts/classic-build.cjs`、`scripts/classic-user.template.js`、`tests/vx600-userscript-slim.test.cjs`）**：
   - 去重 20 份在 `__LOCAL_CODE__` 与 `__BUNDLE__` 重复打包的共享脚本，启动时逐字节 SHA-256 精确还原，**零 `eval` 严格兼容 CSP**。
   - `pcplanner.user.js` 净减 **851.9 KB（`-10.79%`，`7,895,235 → 7,043,370 B`）**，独立分支实测 Chromium 启动 `-18.0%`（`437.0 → 358.3 ms`）、Firefox 启动 `-22.6%`（`323.0 → 250.0 ms`）。
4. **求解器编排层无损提速 48.0%（`VX600D`：`chrome/compute.js`、`chrome/tower.js`、`chrome/cf.js`、`chrome/graduation403.js`、`tests/vx600-solver-turbo.test.cjs`）**：
   - 9 轮 A/B/B/A 18 次完整结果零差异对拍全过，集成实测（保留 `idle441` 单次签名钩子）：首轮冷启 `1318.28 → 1231.78 ms`（`-6.56%`）、合计墙钟 **`4567.47 → 2374.62 ms`（`-48.01%`）**、合计 CPU **`1437.00 → 890.00 ms`（`-38.07%`）**（其中 `grad_bloc -81.11%`、`raid_73831 -14.73%`、`ug_day -8.00%`、`ug_joint -7.09%`）。
5. **跨玩法 Top 3 ROI 优先引擎 + 18 队互斥备战沙盘（`VX600E`：`chrome/planner-store569.js`、`chrome/endgame-view565.js`、`tests/vx600-unified-roi-arceus.test.cjs`）**：
   - `PCStore569.dailyPriority600(snap, ctx)`：只读汇总地下/团战/糖厂/方块/塔/推币机今日最高具体收益行动 Top 3，以折叠 `<details data-pri600>` 嵌入现有终极毕业卡（零新增顶层卡片，严守 `vx581` 合并卡片不变量）。
   - `PCStore569.planDisjointTeams600(mons, specs, opts)`：数据驱动 18 队互斥排阵器（零重复 UID、严守 Mega/同种异色合法性、贪心 + 1-swap 优化 + 缺口与练度差直报）。
6. **真实 Chromium CDP 72 小时加速长跑门禁（`VX600F`：`tests/vx600-soak-cdp.test.cjs`、`scripts/qa-tier590.cjs`）**：
   - 双页各跑 288 加速周期（模拟 72 小时 + 3 次巴黎跨日 + 4 次换号 + 60 次切页 + BFCache + 重复注入），完整压测 4.17 秒通过。

## 2. 真实 Chromium CDP 72 小时压测实测数据

| 页面 / 指标 | Hour 6（24 周期） | Hour 24（96 周期） | Hour 72（288 周期） | 离页销毁后 |
|---|---:|---:|---:|---:|
| 规划页 `JSHeapUsedSize` | 14.09 MB | 15.03 MB | **15.34 MB**（+0.31 MB） | 15.15 MB |
| 规划页 DOM 节点 / 监听器 | 626 / 57 | 627 / 57 | **627 / 57**（+0 / +0） | 全局监听 **`25 → 0`** |
| 游戏页 `JSHeapUsedSize` | 7.80 MB | 8.33 MB | **8.71 MB**（+0.38 MB） | 8.77 MB |
| 游戏页 DOM 节点 / 监听器 | 586 / 360 | 586 / 360 | **588 / 360**（+2 / +0） | 全局监听 **`247 → 0`** |
| 稳态长任务（Hour 6→72）/ 静默异常 | 0 / 0 | 0 / 0 | **0 / 0** | **0 pageerror / 0 swallowed** |

## 3. 全量自动化验收结果

- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js --check`：**`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则，0 漂移**
- `node scripts/qa-core441.cjs`（两轮连续复跑）：**第 1 轮 `36/36 PASS`、第 2 轮 `36/36 PASS`**
- `node scripts/qa-domain569.cjs --jobs 4`：**12 领域 `27/27 PASS`**
- `node scripts/qa-ui443.cjs --jobs 3`：**Chromium + Firefox × 390/820/1280px `20/20 PASS`**
- `node scripts/qa-tier590.cjs --tier smoke`：**`9/9 PASS`（2.99s）**；`node scripts/qa-tier590.cjs --tier core`：**全套 PASS（68.4s，含 `vx600-soak-cdp` 连续 6 轮稳定通过）**
- 全部 6 项 VX600 专项回归（`vx600-slot-registry`、`vx600-tab-switch-perf`、`vx600-userscript-slim`、`vx600-solver-turbo`、`vx600-unified-roi-arceus`、`vx600-soak-cdp`）：**`6/6 PASS`**
- 同步修复 `vx590-panel-coldstart` 跨版本日志归一化回归：**PASS**
- `node scripts/classic-build.cjs --pin`、`node scripts/verify-release.cjs --require-pin`、`python scripts/knowledge.py --check`、`python scripts/check-downloads.py`：**PASS**

## 4. 明确未验证项（如实披露）

- 未在安卓手机 / iPad 真机实服连续挂机 72 小时测量整机电池耗电与实际联机回执；
- Firefox 扩展包仍为未签名 Nightly `.xpi`（AMO 官方正式签名未执行）；
- `VX600F` 额外故障注入 `--stale-replacement`（模拟不触发 `teardownGame588` 强行重复注入旧实例）复现元素级 HUD 节点残留，已保留复现脚本留待后续专项跟进；
- 本次跨 `5.8.0 → 5.9.0 → 6.0.0` 全程未改动 `gachamon-save-v1` 只读红线，未新增自动挂机。
