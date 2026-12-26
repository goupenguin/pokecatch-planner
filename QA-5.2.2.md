# 5.2.2 验证记录（VX577）

- 日期：2026-12-26
- 基线：`350a259`（`5.2.1`）
- 资讯核对：`origin/handoff/discord-intel` = `6ec2df3`（无未适配新增确认项）
- 包校验：
  - `pcplanner-chrome.zip`：`3,950,600` bytes，SHA-256 `adab4947783153ee03b752caf5e4bc840342287662169de24f8c7801b073ca64`
  - `pcplanner-firefox-android-nightly.xpi`：`3,950,753` bytes，SHA-256 `054785283d9b836545999f6616dfe5ffc4d367b98d702905df7906ed3152edff`
  - `pcplanner.user.js`：`7,906,054` bytes，SHA-256 `bb69a60d70197f62438ec1ed213e615f2b543b9165ef56f25a34ccbdef78b4b0`

## 1. NPC 异色交换推算 0.6.332 校准（`core.js`、`market221.js`、`trade428.js`、`vx570-ui.js`、`game.js`）
- **机制核实（放前能否用伪随机数提前算死成败）**：
  - 高需求（`dem = 3`，身价比 ≥ 2.5）放前即确定 100% 必成（2 小时内兜底）；无人需求（`dem = 0`，身价比 < 0.45）放前即确定 0% 必不成。
  - 低需求/有需求（`dem = 1 / 2`）发布时使用毫秒时间戳 `id = "world-" + Date.now()` 与 `Math.random()` 的 ±20% 首检抖动，放前不可算死单次成败；但一旦发布入档，所有字段固化，`decision409` 可精确到秒倒推结果（对拍 0.6.332 `lt()` 400/400 零误差）。
- **`market221.js` 升级至 0.6.332 精确模型**：对齐 `SHINY_NEW = 0.15` 恒定保留、`shinyLack` 异色身价权重、`NORMAL_BAND/SHINY_BAND = 1.8×` 与任意闪身价门槛 `minScore`；对照官方 `public-0633-app.js` `WorldTrade.board()` 6 组 21,631 条活跃报价逐条 100% 一致；预告 UI 新增「可换缺闪」筛选并直显「要给谁 / 任意闪门槛 / ✅可换」。
- **`trade428.js` 挂单前时机对比**：新增 `bestWindow577`，对比未来 6 小时活跃/火爆时段并给出预计成交率与均耗，保留既有 `quote428` 排版紧凑度（Chromium + Firefox 12/12 视口 1 行零溢出）。
- **`vx570-ui.js` 推荐挂单 Top 5 修复**：废弃不存在的 `market221.hot/high/rare` 与错误种族值排序，改用 `PCP.shinyScore563` 按灰/蓝/紫三档计算真实 NPC 身价与高需求必成覆盖率，排除百变怪 `#132`。

## 2. 对战塔目标直达、去杂鱼与全局去噪（`tower.js`、`training140.js`、`view140.js`、`app.js`）
- **根治 `5571.jpg` 推蛇纹熊/铁壳蛹**：`tower.trainingOrder` 改为按五阶 100 级真实总战力上限排序并复用常驻引擎，彻底阻止低战力炮灰挤入前排；交替 A/B 实测 `trainingOrder`（200 怪）由 `50.77 ms` 降至 **`0.82 ms`**（`1.6%`，**`-98.4%`**）。
- **直达 220 层目标路线与界面减噪**：首轮批测由 5 扩至 12 强并自动衔接 `towerRoute` 算出冲目标层合练顺序；首屏只保留“目标 → 按顺序练哪几只 → 练后层数/达标趟数 → 宝石够不够 → 精选单练备选”，将开发调试说明、种子数、下周说明、估算时间与次要设置统一折叠，并消除对战塔底部冲突的「先同步本周规则」黄条。

## 3. 空闲 5–10 分钟后台静默全量预热（`idle416.js`、`game.js`）
- 新增 `towerInvest577` / `prepareTowerInvest577`（与 `PCInvestView.towerKey577` 同源键直写 `pcpInvest150_tower`）与 `marketIdle577` / `prepareMarketIdle577`（直写 `pcpMarket221Idle` 首段 3 小时预告，点开 0ms 秒出）。
- `allow(idleMs)` 改为：规划器面板活动且 `< 10 分钟` 避让前台交互，静置 `≥ 10 分钟` 无触屏即使平板小窗常开也会后台静默算完全部 7 项任务（地下路线、对战塔基准、对战塔目标培养、宝可方块、糖果工厂、超级团战、NPC 预告），任意触屏/按键立即中止，低电量（≤25% 未充电）保护保持不变。

## 4. 自动化回归清单
- `node tests/vx577-npc-goal-idle.test.cjs`：6/6 PASS
- `node tests/npc440.test.cjs`：0.6.332 6 组摘要 49,733 条全绿
- `node tests/trade428.test.cjs` + `tests/trade566.test.cjs` + `tests/idle416.test.cjs` + `tests/idle418.test.cjs` + `tests/idle441.test.cjs` + `tests/vx570-overhaul.test.cjs` + `tests/vx574.test.cjs`：全绿
- Playwright 双端 UI：`tests/trade428.ui.cjs`、`tests/trade444.ui.cjs`（Chromium+Firefox 12/12）、`tests/tower418.ui.cjs`（820/390）、`tests/vx570-overhaul.ui.cjs`（Chromium+Firefox 6/6）：全绿
- `node scripts/qa-core441.cjs` × 2 轮：第 1 轮 36/36 PASS（9.2s），第 2 轮 36/36 PASS
- `node scripts/build.cjs` + `python scripts/knowledge.py --check`：全绿

## 5. 未测与诚实披露
- 安卓手机 / iPad 真机 10 分钟静默预热耗电、实服 NPC 异色成交回执与 AMO 正式签名待实机确认。
- `market221.js` 冷态单次 3 小时全量 0.6.332 计算因新增 `NORMAL_BAND`/`SHINY_BAND` 与 `want/can/minScore` 精确判定由 `16.69 ms` 增至 `29.17 ms`（但前台首次打开经空闲预热缓存命中为 `0 ms`，`trainingOrder` 降至 `0.82 ms` / `-98.4%`）。
- 未新增任何自动挂机行为。
