# QA-5.8.0 · VX589 · 根治长挂监听器与 Worker 泄漏、热点 DOM 缓存(-91.7%)、油猴实时借宠桥拉齐与 0.6.332 三项经济 P1 闭环

- **版本**：`5.8.0`（`VX589`，基于 `origin/main` `5.7.2` `10105b6`，完整保留 `5.7.2` 推币机胡地零折扣双/三连中线提速、`5.7.1` 八大战斗模拟器算法偷懒降算至 ≤30%、`5.7.0` 交互式首领与借宠胜率计算器、`5.6.2` 夜间/常规挂机 ~10% 降载与补车头 23 只榜、`5.6.1` 全场景换队提速/73 好友防卡死、`5.5.0` 架构大收敛、`5.4.1` 14 处防闪烁与 `5.4.0` 游戏原生渲染提帧）
- **资讯核对**：`origin/handoff/discord-intel` `4f78cab`（官方构建 `0.6.332` / `app.c66a5bfb29.js`，严格只读玩家存档、未新增自动挂机）
- **安装包校验**：见 `version.json` / `firefox-version.json` / `updates.json` 固定提交 SHA 与三端 SHA-256

## 1. 六路零冲突集成改动总览

1. **规划页事件委托总线 + 统一 Worker 池 + 零隐私吞错诊断（`VX588C`：`chrome/app.js`、`chrome/diag569.js`、`tests/vx588-app-hygiene.test.cjs`）**：
   - 将 `app.js` 中 **141** 处零散 `window`/`document` 监听收敛为 **6** 处根委托（`pcpAppBus588`，保留捕获/冒泡双阶段与 BFCache `stop(persisted)`/`resume()`），`document` 点击根监听 `69 → 2`，10,000 次无匹配点击分发耗时 `229.9 → 104.0 ms`（**`-54.8%`**）。
   - 将 13 处分散 `new Worker()` 收口至统一 `pcpWorkerPool588`，离页/换号/BFCache 剩余根监听与 Worker 均为 **0**。
   - `diag569.js` 新增 `PCPD.swallow(tag, err)`（30 秒/标签限频、64 条环形缓冲、严格仅记录静态调用点标签与白名单错误类名、绝不采集消息/堆栈/存档），将 `app.js` 99 处空 `catch {}` 降为 **0**。
2. **游戏页生命周期对称清理 + 实连校验 DOM 缓存（`VX588D`：`chrome/game.js`、`chrome/hud-health.js`、`tests/vx588-game-hygiene.test.cjs`）**：
   - 新增 `pcpGameLifecycle588`（`AbortController` + `onGlobal588`/`observe588`/`rawTimer588`/`rawFrame588`）并与 `hud-health.js` `teardown581` 联动，重复注入/离页/BFCache 剩余全局监听 **`246 → 0`**。
   - 新增实连校验缓存 `pcpDomCache588`（动态 `.active`/`.open` 实时查 `classList.contains` 零脏节点），Chromium 50,000 次混合 DOM 查询中位 `52.80 → 4.40 ms`（**`-91.7%`**），50,000/50,000 变更一致；同步显性化 98 处关键空 `catch {}`。
3. **后台与读档缓存加固及减算（`VX588F`：`chrome/bg.js`、`chrome/cache.js`、`chrome/save-worker.js`、`tests/vx588-bg-cache.test.cjs`）**：
   - `bg.js` 补齐 64 条脱敏错误缓冲与 Worker 替换/超时/断连/关闭清理。
   - `cache.schedule` 复用同次同步调度指纹（`214.22 → 115.44 ms`，**`-46.1%`**，独立 7 轮 `-50.3%`）；`save-worker` 复用未变异色精英计数（`12.48 → 5.94 ms`，**`-52.4%`**，独立 7 轮 `-60.5%`，100% 深度与 JSON 字节一致）。
4. **油猴三端能力拉齐（`VX588A`：`scripts/classic-user.template.js`、`tests/vx588-userscript-parity.test.cjs`）**：
   - 补齐 `api.scripting.executeScript` / `api.tabs.executeScript` 与 WebIDL `Storage.prototype.setItem` 存档只读护栏，实现 `request-friends584` / `readFriends570` / `readFriendsAnyTab584` 匿名借宠实时桥（`{ key, i, l, r, s, sb, tier, bonus }`，零 UID/昵称泄漏）及离线快照回退，使 iPad/油猴版完整支持 `5.7.0` 胜率计算器实时好友借宠。
5. **官方 `0.6.332` 三项经济 P1 闭环（`VX588B`：`chrome/calc.js`、`chrome/core.js`、`tests/vx588-econ-06332.test.cjs`）**：
   - `C.ugSalvageCompare`（`UG-SALVAGE-633`）：只读对比直掉+升档传说（策略 A）与保留目标色后拆解其余低阶宝石 + 直掉碎片 ÷ 1000 购传说（策略 B，经异构盲审修正计入全部 `final[3]` 含升档传说，至尊不可拆买，好友加成仅作用于直掉碎片）。
   - `PCP.tradeDemand107` / `PCP.tradeLedger107`（`TRADE-MARKET` / `TRADE027`）：区分高需求 30/120 分钟公开承诺与未知需求，独立记账 `active`（暂占）、`completed`（终扣）、`expired`（到期退费）、`cancelled`（撤拒），含巴黎午夜跨日与换号隔离。
   - `C.leagueMoneyMult`（`LEAGUE029`）：清晰区分联盟未通关首胜 `1.8×`、重复/已通关 `0.5×` 与缺 `story.paid` 时返回 `unknown`。
6. **恢复 7 套失灵历史回归基线（`VX588H`）**：
   - 固定 `vx585-lead503.test.cjs`（`a9f4851`）与 `vx582-push-smart.test.cjs`（`50ed1ff`）历史 A/B 基线，修复 `vx578-audit-flicker`、`combat432`、`forecast472`、`resume498`、`visible498` 全部恢复绿灯。

## 2. 同输入性能 A/B 对照汇总

| 模块与基准 | 修改前 | 修改后 (`5.8.0`) | 降幅 / 指标 | 一致性校验 |
|---|---:|---:|---:|---|
| 规划页 `app.js` 10,000 次无匹配点击分发 | 229.9 ms | **104.0 ms** | **`-54.8%`** | 全局监听 `141 → 6`，空 `catch` `99 → 0` |
| 游戏页 `game.js` Chromium 50,000 次混合 DOM 查询 | 52.80 ms | **4.40 ms** | **`-91.7%`** | 50,000/50,000 变更一致，离页监听 `246 → 0` |
| `cache.schedule` 80 次（320 宠，3 首领命中） | 214.22 ms | **115.44 ms** | **`-46.1%`** | 100% 深度与 JSON 字节一致 |
| `save-worker` 1,200 次（85 精英行，未变档） | 12.48 ms | **5.94 ms** | **`-52.4%`** | 100% 深度与 JSON 字节一致 |
| 历史回归 `vx585-lead503`（vs `a9f4851`） | 2680.59 ms | **1508.63 ms** | **`-43.7%`** | `100% BIT-EXACT` |
| 历史回归 `vx582-push-smart`（vs `50ed1ff`） | 68.93 ms | **7.71 ms** | **`-88.8%`** | 20,000 盘全绿 |

## 3. 全量自动化验收结果

- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js --check`：**`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则，0 漂移**
- `node scripts/qa-core441.cjs`（两轮连续复跑）：**第 1 轮 `36/36 PASS`、第 2 轮 `36/36 PASS`**
- `node scripts/qa-domain569.cjs --jobs 4`：**12 领域 `27/27 PASS`**
- `node scripts/qa-ui443.cjs --jobs 3`：**Chromium + Firefox × 390/820/1280px `20/20 PASS`**
- 12 项新增/恢复专项回归（`vx588-userscript-parity` 6/6、`vx588-econ-06332`、`vx588-app-hygiene`、`vx588-game-hygiene`、`vx588-bg-cache`、`vx585-lead503` 7/7、`vx582-push-smart`、`vx578-audit-flicker` 10/10、`resume498`、`visible498`、`forecast472`、`combat432`）：**`12/12 PASS`**
- 6 项近期双端 UI 专项（`vx584-boss-calc.ui` 6/6、`vx582-pusher-teamswitch.ui` 双端、`vx581-consolidation.ui` 2/2、`vx578-flicker.ui` 8/8、`vx579-game-fps.ui` 双端、`vx585-lead503.ui`）：**`6/6 PASS`**
- `node scripts/classic-build.cjs`、`node scripts/verify-release.cjs --require-pin`、`python scripts/knowledge.py --check`、`python scripts/check-downloads.py`：**PASS**

## 4. 明确未验证项（如实披露）

- 未在安卓手机 / iPad 真机实服连续挂机测量整机耗电与真实联机好友借宠网络回执；
- Firefox 扩展包仍为未签名 Nightly `.xpi`（AMO 官方正式签名未执行）；
- `VX588G`（解除活跃门禁对旧 `src/` 依赖）留待下一班 `v5.9.0` 集成。
