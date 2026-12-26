# QA-4.2.0 · VX566 综合收口（3 槽并发交换提醒、0.6.332 对战塔/糖厂双打全对齐、野闪诊断、常驻减算与 390px 界面重排）

- **版本**：`4.2.0`（合并 `4.1.1` 地下自动换队极速版 `e7d3e24`，基线 `4.1.1` / `e7d3e24`，资讯交接 `origin/handoff/discord-intel:DISCORD-HANDOFF.md` `6ec2df3`）
- **安装包 SHA-256**：
  - `pcplanner-chrome.zip` (`4,288,028` B)：`cde2badbf99a00c95044fb2b487124e869b13e0e0b35dcebab1644471d00a9fd`
  - `pcplanner-firefox-android-nightly.xpi` (`4,288,184` B)：`2e568670761bcdb4c324e08ce7f10a20bc5f4e25ccc3377f8363f9f3762c35a9`
  - `pcplanner.user.js`：`e27d7081b9dab28bbda7d1b30b14e6c6b6f4608d8f9b4b86e9c4d2515dd1a657`

## 1. 功能与机制改动验收

1. **TRADE027-REM / TRADE271 · 3 槽并发世界/NPC 交换与逐笔到期提醒（`#65`、`#67`）**：
   - `chrome/core.js`：`slim()` 对 `tradeDeadlines214` 取整校验、`tradeExp` 排除已成交/发送中/撤销单、`trade107.totalOffers`（有挂单时写入，零挂单时保持与 `4.0.83` `worker547` 逐字节兼容）；`tradeState107` 合并统计普通 + 异色并发挂单上限 `OFFERS = 3`；`tradeNotes221` 动态输出 `0.6.332` `2 小时内成交`（120m）与旧档 `30 分钟`，`tradeRule221` 明确区分挂单占额与成交日扣额（撤单/过期返还、跨巴黎午夜规则）。
   - `chrome/reminders.js`、`chrome/trade428.js`、`chrome/game.js`、`chrome/app.js`：`tradeTimers214` 升序排列与重复截止键消歧、切号隔离、旧档回退；HUD 与交易卡改用动态 `winTxt` 告别硬编码 `30 分钟`。
   - **验证**：`tests/trade566.test.cjs`（4/4 PASS）+ `trade428.test/ui`、`trade444.ui`（12/12）、`npc409/440/482`、`npc515.official`（1300/1300）、`v06332_563` 全绿。
2. **对战塔（`C05`）与糖果工厂（`#09`）`0.6.332` 双打与僵局精确对齐**：
   - `chrome/tower-engine.js` & `chrome/candy-engine.js`（慢速 + `pcpFast415` 快路径同步）：对齐 `0.6.332` 双打自动换人调和评分公式 `Math.log2(max(1/out) / sum(1/in)) - weaknessPenalty`（`4× → -1.5`，`2× → -0.5`）及 `STALL_ROUNDS` / `MAX_ROUNDS` 僵局分母 `TEAM_SIZE` 缩放；`tower-engine.js` 同步补齐 `ABOVE: 10` 与 `unique` 过滤；`chrome/tower.js` 版本戳升至 `c06-tower566`，`chrome/cf.js` 校准 `maxDexFromSnap` 联盟章节阈值 `[96, 77, 60, 43, 25]` 与 `candy-replay566.ff1` 缓存键。
   - **验证**：`tests/towercf566.official.cjs` 对照官方 `dist/public-0633-app.js`：**对战塔 10/10 种子（自动换人开/关各 5 组）逐层 100% 零差异**；**糖果工厂 8/8 种子（慢速与 `pcpFast415` 快路径双路）逐层 100% 零差异**。
3. **野生异色偏差全维诊断（`#81`）**：
   - `chrome/core.js`（`wildObserved505` / `wildLockNormalize` / `wildLockReconcile`）、`chrome/game.js`（`noteLockTrail`）、`chrome/outcomes.js`、`chrome/app.js`（`snipeRows` / `snipeBook`）：在错物种与切图错路异色目击时均完整记录 `seenCh`、`seenNodeName`、`seenPhase`、`seenBuffs` 与单球率，区分「切图不符」「路段不符」并在对账面板直出。
   - **验证**：`tests/towercf566.official.cjs`（Part 3）、`tests/outcomes520.test.cjs`、`tests/outcomes520.ui.cjs`、`tests/hunt441.test.cjs` 全绿。
4. **规划器与 390px 手机端视觉架构重排（`#24`、`#25`、`#67`）**：
   - `chrome/style.css`：引入统一语义色与触控变量，移除 `body` `background-attachment: fixed`；`≤560px` 压缩单行顶栏（实测 `47px`）；`≤620px` 副导航 `.subtabs[data-group86]` 改为单行横向可滚动胶囊条（省约 40–80px 首屏高度）；新增 `.drawer-stack` 首页次级折叠手风琴。
   - `chrome/app.js`：`home()` 将 `latest311` 更新日志移至 `.drawer-stack` 底部，使 `.home105`「今日路线」首屏置顶。
   - `chrome/endgame-view565.js` & `chrome/grad-view403.js`：注入独立作用域 `<style id="pcp-eg565-style">`（含 CSS 变量兜底），390px 终极毕业页升级 2×2 大触控子页签（`≥40px` 实测渲染高度）与 3 列队伍网格。
   - **验证**：`tests/ui566.ui.cjs` 双端（Chromium + Firefox）× 4 视口（`320/390/820/1280px`）8/8 全绿，零横向溢出（`ov=0`），Chromium 390px/1280px 实拍截图人工核验通过；`slim563`、`mega510.official`、`today542`、`close441`、`endgame565`、`line-switch441`、`taste-guard564` 全绿。

## 2. 性能与常驻减算 A/B 对照（基线：`4.1.0`/`4.1.1`）

| 基准项 | 旧值（基线） | 新值（`4.2.0`） | 比率 / 变化 | 说明 |
|---|---:|---:|---:|---|
| `PCP.slim(800 怪)` × 120 交替 9 轮中位 | `13.36 ms` | **`4.74 ms`** | **`35.5%`（-64.5%）** | 消除 6,400 次/档对象展开、6 次冗余 `Intl` 日期构造与 `Object.entries` 临时元组，`assert.deepEqual` 零差异 |
| `heat515` 4× CPU 降速 390px 游戏城 `TaskDuration` | `432 ms`（`over25: 1`） | **`384 ms`（`over25: 0`）** | **`88.9%`（-11.1%）** | 移除热路径 `:has()`（`push425`/`game`/`hud-style`/`pichu`）、隐藏 `cs-bulbs`、禁用 `.cs-wallet.pop` 反复动画、加 `contain: layout style paint` |
| `heat515` 4× CPU 降速 390px 队伍页扩展增量脚本 | `+16.5 ms`（总 `39.5` vs 无插件 `23`） | **`+13.0 ms`（总 `36.0`）** | **`78.8%`（-21.2%）** | `HIN` 键控跳过资金/战斗-only 重绘、`save-worker` `lvRef`/`wildRef` 复用、`applyPos` 读写分批、`localStorage` 20s 节流 |
| `heat515` 3 页合计（对比无插件 `1856 ms`） | `986 ms`（`over25: 2`） | **`919 ms`（`over25: 0`）** | `93.2%`（无插件 `49.5%`，慢帧归零） | 仅代表桌面模拟 4× CPU 指标，不等同安卓整机真实功耗 |
| 合并自 `4.1.1` 地下 4 队极速换队 | `2472 / 1649 / 2748 ms` | **`883 / 450 / 836 ms`** | **`27.3%–35.7%`** | 开窗 `8–9 次 → 1–4 次`（详见 `QA-4.1.1.md`） |

## 3. 全量回归门禁结果

- `node scripts/qa-release443.cjs --all 4`：**PASS（432.9s）**
  - 双轮核心回归：`36/36 × 2` + `6/6 × 2`（441–443）全绿
  - 双端 UI 回归：`20/20` 全绿
  - 三端正式包原生视图：`36/36`（Chromium + Firefox × 扩展/油猴包）全绿
  - 历史与新增专项回归：**`96/96` 任务、`385/385` 检查全绿**（含新增 `trade566.test.cjs`、`towercf566.official.cjs`、`ui566.ui.cjs` 双端，及 `worker547`、`shinyraid555`、`autoswitch565` 等全部回归）
  - 合并项 `tests/ug-turbo566.ui.cjs`：双端复测通过

## 4. 明确未完成项与合规边界披露

1. **真实设备与线上实服待测**：安卓真机长挂整机功耗/发热、真实触屏手感、跨设备 Google Drive 同步冲突及真实世界交易/对战塔/野闪同场回执仍需真机运行验证（不以离线代理指标冒充实机通过）。
2. **官方合规红线（按 `AGENTS.md` §1 与 `RULE-PLUGIN-027` 明确不做）**：不开放普通首领/游走自动进退战斗（`AWAY309` / `ROAM222`）、不自动提交交易或预读服务端隐藏盐，保持只读提示与玩家手动确认。
3. **Firefox AMO 官方签名（`#54`）**：需开发者个人 AMO 凭据，本版继续提供未签名 Nightly `.xpi` 与油猴 `pcplanner.user.js`。
