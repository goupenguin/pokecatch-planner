# QA-6.1.7 · VX617 · 根治「正在合排 / 自动组队」卡死、编队弹窗残留堵锁、`solve161` 等待看门狗与浏览误停 + 合排缓存修复与 `-81.2%` 减算

- **版本**：`6.1.7`（`VX617`，基于 `origin/main` `4a646f9` = `6.1.6`）
- **资讯核对**：`origin/handoff/discord-intel` `e901c17` + 官网线上 `0.6.342`（`app.9cd34683c1.js`）与 `0.6.332` 双构建审计 0 漂移；严格只读 `gachamon-save-v1`，未新增自动挂机
- **安装包校验**：见 `version.json` / `firefox-version.json` / `updates.json` 固定提交 SHA 与三端 SHA-256

## 1. 背景与源码核实对照

用户提供的《「正在合排」卡住问题分析与修改说明》基于早期 `v4.0.35` 本地副本展开，而主仓库最新稳定版为 `6.1.6`（`4a646f9`）。经对 `6.1.6` 全量代码逐行核实：
- `diag569.js`、`joint-loans.js`、`planner-store569.js`、`boss-calc584.js`、`vx570-ui.js` 及 `game.js` 的 `pcp:'request-friends584'` 应答分支在 `5.0–5.8` 已接线，且 `6.1.6` 真实存在 `正在合排 · 好友可借 N 只`（`friendLane472`）与 `正在同步好友合排…`（`previewUnified568`）两条合排链路；
- 但报告指出的四类核心机制隐患在 `6.1.6` 中**确实仍存在残余缺陷或同类死锁**，并额外定位到 `friendLane472` / `previewUnified568` / `friendKey507` 三处直接造成「正在合排」卡住与重复计算的真 Bug。本轮一次性全部闭环。

## 2. 核心改动（`chrome/game.js`、`chrome/boss-calc584.js`、`chrome/bg.js`）

1. **好友借宠实时桥接加固、跨页回退与零监听泄漏（报告修复 #1）**：
   - `chrome/boss-calc584.js`：修复 `requestLiveFriends` 超时分支未调用 `removeEventListener('message', onMsg)` 导致的 `window` 监听泄漏；点「↻ 刷新好友借宠」透传 `force: true`；内嵌 iframe 父窗口未拿到在线好友时自动回退 `runtime.sendMessage({ pcp: 'readFriendsAnyTab584' })`，超时窗口放宽至 `2400ms` 适配 MV3 Service Worker 冷唤醒。
   - `chrome/game.js` & `chrome/bg.js`：`request-friends584` 支持 `force` 强制刷新 `refreshFriendBridge570(true)`；`readFriendsAnyTab584` 改为按活跃页签优先遍历全部已打开的游戏标签页，避免首个后台未加载页签阻断读取。
2. **自动化异常必关 `#evt-pick.open` 防堵死全局租约（报告修复 #2）**：
   - `doSetEventTeam`（无外部 `opts.picker` 或批量自动模式 `opts.closing566` 异常退出时）、`fillRaid88`（移除 `guard(picker)` 关窗豁免）、`openBay566`、`visitBay535` 与 `batch8` 的 `finally` 均确保自动打开的 `#evt-pick.open` 必点 `[data-evt-close]` 关闭，杜绝异常后弹窗残留导致 `control20.huntBlocked()` 永久堵死。
   - 玩家手动打开的选队窗（`opts.picker && !opts.closing566`）暂停时保留窗口以提供「继续换队」按钮，同时移除 `finally` 中前置的 `check()` 调用，确保 `check()` 抛错时仍能无条件还原 `#evt-search` 搜索词与好友/自有标签页。
3. **`solve161` 等待态 8 秒看门狗 + 根治两处真「正在合排」死锁（报告修复 #3）**：
   - `solve161` 的 `wait()` 新增 8 秒看门狗 `waitWatch161`（对 `等今日存档同步` / `正在确认队伍编号` / `队伍或主题已变化` 生效）：首次进入主动调 `offerSave('pick', false)` 拉取最新存档；连续 8 秒无进展时穿透手机省电 `economy110` 门禁立即重绘为明确超时失败文案并附「重试」按钮，关窗/重试时自动清理定时器零泄漏。
   - 根治 `friendLane472` 真死锁：此前临时弹窗遮挡或切页触发 `clearMarks() → stopFriend472()` 时只清空了 `active472` 与 Worker，未复位 `opening.running=true`，导致回到窗口后永久卡在「正在合排 · 好友可借 N 只」且无法点「继续换队」；现通过 `filling617` 区分纯算与拖放阶段，`stopFriend472()` 与 `showFriend472()` 自动复位为「合排已中断 · 请重试」并展示「继续换队」，同时处理地下 Worker `idle` 空回包立即收口。
   - 根治 `previewUnified568` 卡死「正在同步好友合排…」：补齐 `finally` 清理 `ugUnifiedTask568` 与触发 `onDone()` 重绘，并用 `ugUnifiedFailSig617` 防止同签名失败死循环重排。
4. **取消策略区分明确取消与普通浏览交互（报告修复 #4）**：
   - 地下 `interrupt514` 改为仅在 `Escape` 键、`[data-evt-close]`、切换到非地下游戏页签或点原生 `[data-ug-go]`/`[data-ug-recall]`（以及原有的 `[data-batch8=cancel]`「停止后续操作」按钮）时中止 `busy8`；查看界面、滚动屏幕、展开收益对比 `<details>` 或按普通修饰键不再误杀自动配队。
   - `takeOverPicker` 在 `friendLane472` 纯后台计算阶段（`!filling617`）允许触摸选队窗空白处或滚动列表，不再误杀后台合排；点具体卡牌、槽位、页签、筛选或关闭键仍立即接管。
5. **修复 `reqId582` 击穿合排缓存 + 同输入无损减算 `-81.2%`（性能规则 #11）**：
   - 修复 `friendKey507` 未从 `msg` 剥离递增 `reqId582` 导致 `5.6.1` 起重开首领/团战/联盟选队窗 `memo507` 0% 命中的回归（恢复 `friendcache507.ui` 6/6 全绿，重开同阵容选队 0 Worker 重算）。
   - `friendKey507` 对 `snap.mons` 引入 `WeakMap` 预序列化缓存（输出字符串 100% 逐字符一致），`boss-calc584` 对 `getMergedLoans` / `ownChoices` / `allSpeciesChoices` 引入引用级记忆化与 `O(N)` 去重；600 宠 9 轮交替 A/B/B/A 实测中位耗时由 **`34.05 ms` 降至 `6.42 ms`（新/旧 = `18.8%`，减算 `-81.2%`）**。

## 3. 全量自动化验收结果

- `node tests/vx617-joint-watchdog.test.cjs`：**`5/5 PASS`**（好友借宠桥 5 次超时 0 监听泄漏 + 强制刷新 + 跨页回退 + 活跃页签优先；Chromium & Firefox 双端 `solve161` 8s 看门狗超时翻转；双端 `friendLane472` 遮挡恢复不卡「正在合排」且空白触控不误杀；双端 `batch8` 浏览点击/Shift 不误停、Escape 中止且自动关闭残留 `#evt-pick.open`；600 宠 9 轮 A/B/B/A `34.05 → 6.42 ms` = `18.8%` 逐字符零差异）
- `node tests/friendcache507.ui.cjs`：**`6/6 PASS`**（`legend` / `league` / `mega` / `under` / `short` / `raid` 冷热重开 0 多余合排计算）
- `node tests/friends472.ui.cjs`：**`11/11 PASS`**（6 模式合排 + 5 类接管/换号/撤回/已用/关窗守卫）
- `node tests/vx584-boss-calc.test.cjs` & `node tests/vx584-boss-calc.ui.cjs`：**单测 `5/5 PASS` + 双浏览器 320/390/1280px `6/6 PASS`**
- `node tests/vx582-pusher-teamswitch.ui.cjs`、`tests/ug-turbo566.ui.cjs`（22/22）、`tests/autoswitch565.ui.cjs`、`tests/abort456.ui.cjs`（24/24）：**全部 PASS**
- `node tests/vx588-game-hygiene.test.cjs`、`tests/vx588-app-hygiene.test.cjs`、`tests/vx588-userscript-parity.test.cjs`、`tests/vx600-slot-registry.test.cjs`、`tests/vx611-stale-replacement.test.cjs`（5 次替换监听 `361→361` 零漂移）：**全部 PASS**
- `node tests/vx600-soak-cdp.test.cjs` & `node tests/vx600-soak-cdp.test.cjs --stale-replacement`：**双模式 PASS**
- `node scripts/audit-official569.cjs --bundle dist/public-06342-app.js --check` & `--bundle dist/public-0633-app.js --check`：**双版本 `910/910` 物种、`324/324` 相克、`437` 招式，0 漂移**
- `node scripts/qa-core441.cjs 6`（两轮连续核心回归）：**第 1 轮 `36/36 PASS`、第 2 轮 `36/36 PASS`**
- `node scripts/qa-domain569.cjs --jobs 4`：**`27/27 PASS`**
- `node scripts/qa-ui443.cjs --jobs 3`（Chromium + Firefox × 390/820/1280px 20 项 UI 门禁）：**`20/20 PASS`**
- `node scripts/classic-build.cjs --pin`、`node scripts/verify-release.cjs --require-pin`、`python scripts/knowledge.py --check`、`python scripts/check-downloads.py`：**PASS**

## 4. 明确未验证项（如实披露）

- 尚未在安卓手机 / iPad 真机联机环境下实测多标签页在线好友实时刷新与弱网 8 秒看门狗触发体验；
- Firefox `.xpi` 仍为未签名 Nightly 包（未执行 AMO 官方签名）；
- 全程严格只读 `gachamon-save-v1`，未新增任何自动挂机。
