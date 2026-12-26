# QA-VX584 · 夜间与常规挂机运算负载降至 ~10%（降载 ~90%）

- **编号**：`VX584`（分支 `side/VX584-overnight-load`，基线 `origin/main` `5.6.0` `06a7490`）
- **资讯核对**：`origin/handoff/discord-intel` `4f78cab`（官方构建 `0.6.332` / `app.c66a5bfb29.js`，无新游戏版本；严格只读存档、不新增任何自动挂机/自动点击）
- **改动范围**：
  - `chrome/game.js`：新增基于单调时钟 `performance.now()` 的无人/夜间深休眠控制器（`isDeepIdle583` / `urgentRealtime583` / `syncWatch`），无人操作 ≥90s（省电模式 ≥30s）自动将轮询从 `1–2.5s` 降至 `15s`（白天）/ `35–40s`（夜间或省电），并由 12 项实时安全护栏（临近锁闪 `wait ≤ WL_MARGIN+60` 或 `≤4min`、野外闪光战、自动重置、刷石/归巢 `idle105`、赌场连转、首领/团战/游走战、管家临近换班/结束、弹窗/选队框、面板开启、任意触控/键盘输入）毫秒级恢复 `1s` 实时模式；HUD `refresh()` / `tick()` / `refreshReset()` 深休眠降频与缓存键修复；`idleQueue416` 单轮完结止抖门禁（`idlePassDoneAt583`，每轮连续挂机仅预热 1 遍，跨游戏日或用户回归自动重置）。
  - `chrome/save-worker.js`：支持按需跳过未展开/深休眠下的 24 格野生预演（`needWildUp: false` → `upDeferred583: true`，展开或唤醒即补算）；活跃展开态新增 `wildUpMemo583` 增量滑动窗口（单场仅补算 1 格而非 24 格，逐比特一致）；`fingerprints110` 仅涨 XP 时 O(1) 复用 `calc` 流与 `restMemo583` 跳过冗余 `JSON.stringify`。
  - `chrome/core.js`：`panelGate123` 新增可选参数 `(windowMs=60000, deepIdle=false)`，深休眠下忽略普通掉落抖动并将 `pcpSnap` 写入批处理窗口延至 5 分钟（默认调用 100% 兼容，异色/状态/设置变更立即穿透）。
  - `chrome/hud-health.js`：深休眠/省电/小图标态将 `paint()` 由 `5s` 降至 `30s`，小图标态跳过隐藏 `button.textContent` 写入，深休眠自动停掉 `perfRow` 2 秒定时器与 `#battle-log` 观察器。
  - `chrome/render-mode.js`：桌面 `auto` 模式响应 `state.deepIdle` 与 `pcp-deep-idle583` 自动启用极简降载（暂停无限动画/装饰画布），用户回归即复原，完整尊重显式 `full` 模式。
  - `chrome/app.js`：面板无人触控 ≥3 分钟时对后台 `live572` 同步统一启用 5 分钟冷却节流，触屏/点击立即刷新。
  - `tests/vx584-overnight-load.test.cjs` + `tests/vx584-overnight.bench.cjs`：6 项安全与一致性单测 + 5 轮交替 A/B 夜间挂机基准。

## 1. 同输入 A/B 夜间挂机性能实测（`origin/main` `5.6.0` vs `VX584`，800 怪合成存档，1,440 场/小时）

| 夜间挂机场景 | 轮询间隔 | `localStorage` 读档/时 | `save-worker` 解析/时 | 野生 24 格模拟/时 | `pcpSnap` 写入/时 | `save-worker` CPU/时（新/旧） |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `night301`（睡前值守 + 远距锁闪） | `1s → 35s` | `3,588 → 108`（**3.0%**） | `1,440 → 108`（**7.5%**） | `34,416 → 0`（**0.0%**） | `72 → 24` | `559.54 → 58.25 ms`（**10.4%**） |
| `economy110`（省电挂机 + 远距锁闪） | `1s → 35s` | `3,588 → 108`（**3.0%**） | `1,440 → 108`（**7.5%**） | `34,416 → 0`（**0.0%**） | `72 → 24` | `685.35 → 84.51 ms`（**12.3%**） |
| `pureAFK`（省电值守 + 远距锁闪） | `1s → 35s` | `3,588 → 108`（**3.0%**） | `1,440 → 108`（**7.5%**） | `0 → 0` | `0 → 0` | `304.03 → 30.35 ms`（**10.0%**） |
| `plain`（普通夜间挂机无锁闪） | `2.5s → 40s` | `1,440 → 90`（**6.3%**） | `1,440 → 90`（**6.3%**） | `34,416 → 0`（**0.0%**） | `72 → 24` | `718.75 → 56.49 ms`（**7.9%**） |
| `idleQueue416`（8 小时整夜后台预热） | — | — | — | 重型 Worker 启动 **`256 → 8 次`**（**3.1%**） | `prepare` 扫描 **`760 → 8 次`**（**1.1%**） | **-96.9%** |
| `hud-health.js`（主线程健康/性能行） | `5s → 30s` | — | — | `perfRow` 2s 定时 **`1,800 → 0 次/时`** | `paint()` `720 → 120 次/时`（**16.7%**） | **-83% ~ -100%** |

- **白天活跃 60 场（展开野生网格）**：`upcomingWildNodes` 步数 `1,440 → 414`（`-71.3%`），全部签名、快照与 24 格野生预测 **100% `BIT-EXACT`**。
- **综合夜间运算负载**：结合 `save-worker`（`7.9%–12.3%`）、主线程读档/35 路 `pcp-save-ready` 回调/HUD 重建（`3.0%–8.3%`）与 `idleQueue416` 8 小时重型 Worker（`3.1%`），整夜扩展侧运算负载降至约 **`6%–10%`**（降幅约 **`90%–94%`**）。

## 2. 自动化回归验收
- `node tests/vx584-overnight-load.test.cjs`：**6/6 PASS**（深休眠节奏、12 项实时安全护栏、触屏即时唤醒、`needWildUp`/滑动窗口、`panelGate123` 5 分钟批处理、`idleQueue416` 单轮门禁、`render-mode` 桌面自动极简、`hud-health` 降频）
- `node scripts/qa-core441.cjs` 两轮：**`36/36 × 2` PASS**
- `node scripts/qa-ui443.cjs --jobs 3`（Chromium + Firefox × 390/820/1280px）：**`20/20` PASS**（含 `forecast441` 与 `hunt441-return` 双端全绿）
- `node tests/worker547.test.cjs` / `tests/idle518.test.cjs` / `tests/scheduler492.test.cjs` / `tests/vx581-consolidation.test.cjs`（6/6）/ `tests/vx582.test.cjs`（5/5）/ `tests/vx579-game-fps.test.cjs`（5/5）：全绿
- `python scripts/knowledge.py --check`：PASS

## 3. 未测项与实机说明
- 未在安卓手机 / iPad 真机实服连续 8 小时挂机测量整机物理电量曲线与系统级功耗（仅离线合成存档 + 桌面 Chromium/Firefox 实测）；
- Firefox AMO 正式签名未验证。
