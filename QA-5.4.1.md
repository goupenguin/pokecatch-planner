# 5.4.1 验证记录（VX580）

- 日期：2026-12-26
- 基线：`ec272b8`（`5.4.0`，完整保留游戏原生渲染提帧降载引擎、`5.3.0` 精英✦/精英V模式对齐与统计预警、六大求解器无损减算及 `5.2.x` 全部成果）
- 资讯核对：`origin/handoff/discord-intel` = `4f78cab`（2026-12-26 21:08 北京时间：0.6.332 无新版本；继续严守只读存档、不自动提交交易/挂机红线）
- 包校验：
  - `pcplanner-chrome.zip`：`3,954,990` bytes（107 文件），SHA-256 `90e7976c5c88ffb107cf62d706ac491ce44064f3df7570e05ac4aac14fff6ed0`
  - `pcplanner-firefox-android-nightly.xpi`：`3,955,173` bytes（107 文件），SHA-256 `19e88b43503e901e7f38c0d1f79280242b0f38f7bdb5aa2266d97f5a1c2aa2a3`
  - `pcplanner.user.js`：`7,941,102` bytes，SHA-256 `d939de2275f7735b9e0701a4254d0613144570163644f821c050025f056ba897`

## 1. 全面根治 14 处原生/规划器界面闪烁与折叠自动收起
1. **读档异步空窗保留 7 类原生叠加层（`chrome/game.js`、`chrome/trade428.js`）**：
   - 新增 `syncInFlight578()`（`saveApplied !== saveSequence`），在 `save-worker` 异步解档 30–100ms 瞬态空窗内不再拆除并重建 7 处游戏原生叠加层：`rewardNative174`、`renderTeamEta`、`#pc-grid` 进度徽章、`mountPension`、`paintMap` 地图标签、`bossLive201` 战况浮条、`orders409`/`tradeDialog428` 及 `arPaint` 自动重置条（同时在隐藏清空时同步重置 `ar.dataset.h = ''`）。
2. **规划器局部 Diff 失效与折叠状态修复（`chrome/app.js`、`chrome/style.css`）**：
   - `paintPage503()` 改用原始模板指纹 `_raw578`，并在 Diff 前剔除后置注入的 `.jump84`/`details.jumpFold86`、保留 `[data-pcp="training140"]`，扩展节点匹配键至 `data-order`/`data-cockpit570`/`data-settings570`/`data-pcp`，消除每次存盘因后置改写导致整卡 DOM 替换闪烁。
   - `homeParts212`/`patchHome212` 补注册 `cockpit570` 今日 5 项速检卡，消除首页每次刷新整页回退重绘；`details[data-fold]` 同时记忆 `open=true` 与 `open=false`（不再把用户手动合上的默认展开卡片强行弹开）。
   - 修复「盒子」页 `[data-box-care]` 详情折叠在后台存盘瞬间自动合上的问题（移除强制 `MAINHTML=null`、`fillBox()` 保留已展开的照料 UID、并在 `!calcChanged` 时跳过 `box` 与未变 `breed` 重绘）。
   - `mountAtlas()` 复用外层控件/下拉框，避免切换筛选或存盘时整块重绘；移除 `chrome/style.css` 中 `.radar:before` 每次更新都会重放的 450ms 白闪进场动画。
3. **原生野生网格/悬浮条/老虎机/糖厂/方块/塔/图鉴/饲育屋防闪烁（`chrome/game.js`、`chrome/view140.js`、`chrome/grad-view403.js`、`chrome/endgame-view565.js`、`chrome/pichu.js`）**：
   - 重写 `__pcpPaintWildGrid` 就地复用现有 `.pcp-wc` `<span>`/`<img>` 节点（0 次销毁/重建，彻底消除每场野怪刷新闪烁）；HUD `refresh()` 与选队 `setChip()` 保留滚动条 `scrollTop`；顶部通知 `tick(force)` 不再销毁再插入同 `TSIG` 提示条；老虎机 `slotDetails424` 对比 `target._html578` 并保留内部 `<details>`；口味窗在喂后短暂不同步期间保留预告且先算后插；图鉴 Mega 列表在 `rows` JSON 未变时跳过 DOM 拆建。
   - `view140.js` 命中内存 `cache.get(next)` 时跳过 `box.replaceChildren()` 白屏闪跳；`grad-view403.js` 命中内存 `cache.get(storedKey)` 时跳过「正在配队…」白屏，并在搜索 Worker 活跃计算中将实时存盘延迟入队 `pending448` 而非中断重启归零；`endgame-view565.js` 补渲染键记忆化 `_rKey578` 与 `<details>` 状态保留；`pichu.js` 在进度刷新时保留所有内嵌 `<details>` 展开状态。

## 2. 全量功能审计 16 项真实 Bug 修复
1. **P0 修复 · Firefox Android 10 处 2 参回调崩溃（`chrome/app.js` 6 处、`chrome/game.js` 4 处）**：全部未判环境的 `storage.local.get/set(..., cb)` 与 `runtime.sendMessage(..., cb)` 统一加上 `globalThis.browser ? Promise : callback` 守卫，杜绝 Gecko 严格 Promise API 抛 `TypeError`。
2. **P0 修复 · 地下培养对比 `TypeError` 崩溃（`chrome/view140.js:355`）**：修正 `towerDone577` 运算符优先级为 `job.kind==='tower'&&(...)`，不再对地下模式数值型 `res.base` 误按对战塔对象解构。
3. **P0/P1 修复 · 首领爆发招式跨分类剪枝与异常判空（`chrome/calc.js`）**：`buildBossBurstPool` 增加 `if(pool[pi].phys!==phys)continue;` 防止物攻/特攻互剪丢招，`bossDoBurst571`/`bossRunTrials571` 将 `mhKind===0` 改为 `!mhKind`，`tests/boss455.test.cjs` 由 `3/13` 恢复至 **`13/13` 全绿**。
4. **P1 修复 · 闲时 NPC 预告缓存键错配（`chrome/game.js`、`chrome/idle416.js`）**：统一使用确定性 `marketStamp578(snap, now)`，并将 `prepareMarketIdle577` 预告窗口扩至 `minutes: 240` 与修复 `until` 切片边界，闲时预热可 100% 命中预告页缓存。
5. **P1 修复 · Chrome MV3 地下换队借宠桥断联（`chrome/game.js`）**：`setTeam` `liveList()` 接入 `cloudLiveList566()` 并在 `!keep && selected.length` 判断前调用 `await refreshFriendBridge570()`，`cloudFriendSb559(uid)` 补 `bridgeFriends570` 回退读取。
6. **P1 修复 · 推币机校准前误投与宝石提示错色（`chrome/push425.js`）**：`aimClock427` 暴露 `ready:()=>anchor!==null`，1 帧穿越门禁要求 `ready578 && r.aimPrevLane574 === lane`；修正 tier 2–3 提示文案 `'橙/超宝石约 '` → `'紫/橙宝石约 '`。
7. **P1 修复 · 全局资源优化器宝石键名错配（`chrome/planner-store569.js`）**：由点号 `ty + '.' + tier` 修正为冒号 `PCC.gemKeys(m.i)` / `ty.toLowerCase() + ':' + tier`，正确读取库存宝石。
8. **P1 修复 · 首页驾驶舱 / 缺图通道 / 交换顾问 / 终极毕业 / 设置联动（`chrome/vx570-ui.js`、`chrome/endgame-view565.js`、`chrome/app.js`、`chrome/game.js`）**：
   - `dailyCockpit` 修复 4 项字段偏差：`e.hatchAt`、`o.expires`、`PCP.eventDaily` 读取糖厂/方块状态、动态地下槽位 `maxSlots = 1 + extra` + 召回 `s.rc` + 日限额。
   - `dexChannel` 异色模式改判 `info.shinyIds`（不再误读普通 `info.ownedIds`）；`tradeListingAdvisor` 补 `D.species?.market72?.score?.[bId]` 回退；`endgame-view565.js` 与 `endgameStockRoi` 正确处理 Lv100 五阶但原喂过非目标口味未满的个体（消除断句与误标「立即可毕业」）。
   - 设置页渲染模式同时走 `postMessage`（内嵌 iframe 即时联动 `5.4.0`）与 `storage.local`（`pcpRender74`，独立扩展页跨源同步），并将 `'pcp-pref'` 纳入 `PREF_ALLOWLIST` 且导入后即时应用。
9. **P1/P2 修复 · 三端一致与边界小 Bug**：
   - `manifests/firefox-classic.json` 后台脚本补齐 `engine-data570.js`、`turn-order.js`、`tower-engine.js`（置于 `tower.js` 前）；`chrome/bg.js` 守卫 `B.notifications?.create`。
   - `scripts/classic-user.template.js` 将 `away309`/`search310` 明确返回 `false`，`frameApi.runtime.sendMessage` 传入 `base + 'planner.html'` 作为 sender URL（修复 `deep314`），并隐藏用户脚本中无效的 `#open-tab`（`chrome/glue.js`）。
   - `chrome/core.js:2591` `wildDeadCandy561` 兼容 slim 字符串/数字型 `s.buddy` UID；`chrome/diag569.js` 采样器 `stop()` 冻结 `endAt`；`chrome/game.js:890` `zoneGuest218()` 修正 `'Maître Indigo'` → `'Maître'`。

## 3. 同输入交替 A/B 性能对照（5.3.0 基线 vs 本次防闪烁改造）
| 场景 | 旧值 | 新值 | 比率 / 降幅 | 行为核验 |
|---|---:|---:|---:|---|
| 盒子页展开 `[data-box-care]` 连续 20 笔战斗存盘 DOM 变更 | `44 次` | `11 次` | `25.0%`（`-75.0%`） | `careKept: false → true` |
| 原生 `__pcpPaintWildGrid`（120 场 × 24 格 = 2,880 精灵图） | `11.2 ms` | `7.8 ms` | `69.6%`（`-30.4%`） | 精灵节点销毁 `2880 → 0` |

## 4. 全量自动化验收结果（合入 5.4.0 后 5.4.1 终版实跑）
- `node scripts/qa-core441.cjs` 两轮：**`36/36 × 2` PASS**
- `node scripts/qa-domain569.cjs --jobs 4`：12 领域 **`27/27` PASS**
- `node scripts/qa-ui443.cjs --jobs 3`：**`20/20` PASS**（Chromium + Firefox，390/820/1280px）
- `node tests/vx578-audit-flicker.test.cjs`：**`10/10` PASS**
- `node tests/vx578-flicker.ui.cjs`：**`8/8` PASS**（Chromium + Firefox × 390/820/1280px + 原生野生网格复用）
- `node tests/vx579-game-fps.test.cjs` + `node tests/vx579-game-fps.ui.cjs`：双端 **PASS**（完整验证 5.4.0 提帧降载引擎零回归）
- `node tests/boss455.test.cjs`：**`13/13` PASS**
- `node tests/vx570-overhaul.ui.cjs`：**`6/6` PASS**
- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js --check`：`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则 **0 漂移**
- `node scripts/verify-release.cjs`：三端包校验通过

## 5. 明确未测项
- 安卓 / iPad 真机实服长挂整机功耗与触控手势、实服联机交换/好友借宠回执及 Firefox AMO 正式签名待真机确认。
