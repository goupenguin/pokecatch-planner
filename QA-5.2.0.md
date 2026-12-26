# 5.2.0 验证记录（VX575）

- 日期：2026-12-26
- 基线：`c48f082`（`5.1.2`）
- 资讯核对：`origin/handoff/discord-intel` = `6ec2df3`（无未适配新增确认项）
- 包校验：
  - `pcplanner-chrome.zip`：`3,943,346` bytes，SHA-256 `c1ac4f26ce18a7c6c5570ab58beecf5ffe1d4a529576f552a41a6cb085c8d476`
  - `pcplanner-firefox-android-nightly.xpi`：`3,943,508` bytes，SHA-256 `012c966af6b63be6daef5b019bb092cdb96808ea668cddc4be4b5ef32c425e71`
  - `pcplanner.user.js`：SHA-256 `06376e5172a7f884eee7f800b91c2ab0a9617a8c6769e9da770d45fcc9313a18`

## 1. 推币机「一键投完所有」、根治未对准中途停投与实时耗时/回报预测（`chrome/push425.js`、`chrome/game.js`）
1. **根治 iPad / WebGL 投 3 次就报「投币口未对准，已停止」（截图 `5554.jpg`）**：
   - 原因：移动/iPad 端 `setTimeout` 抖动（30–60 ms）叠加 `±24 ms` 极窄命中窗与 6.2s 硬停阈，以及 WebGL Display-P3 色偏 / `preserveDrawingBuffer: false` 导致 `aimClock427` 读不到红标直接中止。
   - 改动：`cue427` 为 WebGL 补齐 `±5` RGB 窄容差回退（仍拒绝空白与多簇噪点）；终段接近（`≤180 ms`）改用 `requestAnimationFrame` + 跨帧穿越立即触发（`aimPrevMs574 <= 90 && ms > 900`）；移除所有因未对准/读不到投币口导致的硬停——单次等超 `4.2s` 直接释放该枚，连续 3 次超时或无可读画布平滑转直投续推并定期重探；触底等回币落袋窗放宽至 `3.2s`。
   - 安全守卫 100% 保留：胡地进化石上台/触发、手动接管、切号、离页、原生自动接管、扣款未确认仍立即暂停。
2. **精简 UI 为单一「一键投完所有」+ 实时耗时与回报预测（`PCP.pushDrainPlan574`）**：
   - 移除 `库存 10% | 25% | 50% | 全部 | 算回币` 多键行，仅留单一主按钮 **「一键投完所有」**（默认含回币投光至 `< 10` 币），大厅快捷入口同步更新。
   - 新增实时双行预测卡 `[data-plan574]`：启动前及运行中实时展示总投币数（含预计回币）、预计耗时、预计空投次数、预计绿口实收件数、折现 ₽（及等效代币）、预计橙/超宝石，以及是否在本轮投光前触发胡地石与预计自动暂停时间（基于 60,480 投物理基线 + 本局实测贝叶斯融合）。

## 2. 糖果工厂 / 对战塔 / 巨人洞窟三引擎 100% 逐比特无损减算
- **`chrome/candy-engine.js` & `chrome/candy-worker.js` & `chrome/giant-engine.js`**：
  - 移除 `candy-engine.js` 与 `giant-engine.js` 外层 `new Proxy(...)` 浏览器锁壳，改为纯空原型对象直读（保留 `_t` getter/setter 与全部 `window` 成员，零功能变化）。
  - 战斗热路径优化：快路径 1–2 属性相克 `fs()`、`On()` 增加 `moves.maxMin` 非斩杀快判与 `defHit439` 直返、`pick.fixed` 预计算 `isMulti`/`drain`/`secEff`（对 `tri-attack` 保留 `"tri"` 哨兵严守原 PRNG 调用时序！）/`isFire` 并在 `hs()` 内联单段伤害公式、`cr()` 空状态招式零开销快退、`zn()` 复用 `EMPTY_ARR574`、`on()`+`battle439()` 改用 `qIdx` 游标＋直接 `mon` 引用消除 `queue.shift()`/`Map.get`/`enemies.find`、`zo()` 在塔/糖厂跳过无用 `levelXp`/`Ma()` 排序、`chaptersOf`/`moveAcc` 缓存、`uncachedMove403` 单目标零闭包、`candy-worker.js` 用 `cloneInput574` 替代每种子 `structuredClone`。
- **`chrome/tower-engine.js` & `chrome/tower.js`**：
  - `tower.js` 将 `cacheStats252` 由 `WeakMap` 改为不可枚举 `_cs574`（对 `JSON.stringify`/`Object.keys` 完全不可见），并在 `sessionC05` 创建会话级 `cache574`、`trial176` 写入 `pcpReady574` / `pcpTower574`。
  - `tower-engine.js` 在 `j()` 命中 `pcpReady574` 跳过每步全章节徽章/蛋任务扫描，补齐 `Nn`/`Jn`/`Is`/`mo`/`So`/`eo`/`Ms`/`Fo`/`Ss`/`chaptersOf` 100% 无损缓存与快路径（同样对 `tri-attack` 使用 `"tri"` 哨兵保证零 RNG 偏移，并校验 `id/level/statMult/hpMult/ban` 兼容阿尔宙斯切板）。

## 3. P-core 0 同输入交替 A/B 实测（基线 `5.1.1`/`5.1.2` 同引擎 vs `5.2.0`）
| 基准项 | 旧值（中位数） | 新值（中位数） | 比率 | 减算 | 逐比特一致 |
|---|---|---|---|---|---|
| `candyBatch` 墙钟（17 队 × 12 趟） | `1387.5 ms` | `1036.5 ms` | `74.7%` | `-25.3%` | `exactEqual: true` |
| `candyBatch` CPU | `1328.0 ms` | `1000.0 ms` | `75.3%` | `-24.7%` | `exactEqual: true` |
| `towerPlan` 墙钟（5 种子全塔） | `1157.5 ms` | `662.0 ms` | `57.2%` | `-42.8%` | `exactEqual: true` |
| `towerPlan` CPU | `1141.0 ms` | `640.0 ms` | `56.1%` | `-43.9%` | `exactEqual: true`（2,756 tick 0 diff） |

## 4. 自动化回归清单
- `node tests/vx574.test.cjs`：PASS（`pushDrainPlan574`、`cue427` Display-P3 容差、Proxy 移除与塔不可枚举缓存）
- `node tests/vx574.ui.cjs`：PASS（Chromium + Firefox，390px + 768px：无旧百分比行、一键投完所有含回币、空白 WebGL 不中断、实时 ETA/回报/胡地石预测、胡地石立即停投）
- `node tests/vx572.test.cjs` + `tests/vx572.ui.cjs`：PASS（合并 `5.1.2` 后 Chromium + Firefox 全绿）
- `node tests/perf434.test.cjs`：PASS（424,709 动作全事件逐条一致）
- `node tests/towercf566.official.cjs`：PASS（对战塔 10/10 + 糖厂 8/8 逐层零差异）
- `node tests/tower510.official.cjs`：PASS（392）
- `node tests/pushui502.ui.cjs` + `tests/vx568.ui.cjs` + `tests/vx570-overhaul.ui.cjs` + `tests/push552.ui.cjs` + `tests/labels512.ui.cjs`：Chromium + Firefox 全绿
- `node tests/aim427.test.cjs` + `tests/push474.test.cjs` + `tests/boss-perf571.test.cjs` + `tests/ug-perf570.test.cjs` + `tests/vx569.test.cjs` + `tests/vx570-overhaul.test.cjs` + `tests/regret562.official.cjs`：全绿
- `node scripts/qa-domain569.cjs`：12 领域 `27/27` PASS
- 两轮 `node scripts/qa-core441.cjs`：`36/36 × 2` PASS（合并 `5.1.2` 后复跑 `36/36` PASS）

## 5. 明确未测项
- iPad / 安卓真机游戏城推币机连续千枚长局实测（真实 WebGL 物理回币与胡地石触发停投）。
- 安卓真机长挂整机耗电与 Firefox Nightly 实机安装、AMO 正式签名。
