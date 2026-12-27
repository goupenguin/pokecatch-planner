# QA-6.3.2 · VX632 换队真机卡死根治与 8 项缺陷修复验收记录

- **版本**：`6.3.2`（基线 `238d792` / `6.3.1`）
- **官方核对基线**：`0.6.35`（`dist/public-0635b-app.js` / `app.443c0fff1a.js` / `BUILD="4683d5b759"`）
- **改动文件**：`chrome/game.js`、`chrome/team-switch630.js`、`tests/vx632-team-switch-realworld.test.cjs`、版本清单与文档

## 一、已证实根因与修复清单

1. **真机截图 `5660.jpg` 必卡「换队暂停 · 借用标签已变化」**：官方 `EventTeam.F()` 在无借宠编队窗（精英首领/传说区/糖厂/方块/世界首领）仅隐藏 `#evt-seg`（`hidden=true`）而不清空先前打开地下/团战留下的 `<button data-tab="pc" class="on">`；`doSetEventTeam` 原先漏写 `:not([hidden])` 读到过期 `previousTab='pc'`，每次切回电脑列表都调 `friendTab472` 失败。已修复 `previousTab` 仅读可见 `#evt-seg:not([hidden])`，且无可见标签栏且 `#evt-pc` 未隐藏时直接放行。
2. **全文件 11 处同源 `#evt-seg` 漏 `:not([hidden])` 隐患**：同步修复 `preparePicker`、`solveDailyLend555`、`solveLend440`、`batchFriends514`、`batchTurbo566`、`friendLane472` 中全部 11 处查询，根除先看过好友页签再进其他编队窗被静默跳过自动换队的问题。
3. **地下手机版 `log`（记录/Carnet）页签切换与还原**：`friendTab472` 补齐 `#evt-log` 可见校验，处于记录页签时可切回「我的电脑」换队并在结束时还原。
4. **手机端 `.evt-pick` / `scrollingElement` 滚动找怪与 `VGrid` 异步等待**：`PCTeamSwitch630.findCell` 自动识别真实滚动容器（`#evt-pc` / `.evt-pick` / `#screen-team` / `document.scrollingElement`）并派发 `scroll`，单步等待由 `22ms` 提升至 `70ms`（命中即刻由 `MutationObserver` 返回，避免手机 `rAF` 掉帧漏过卡片）；`tapEl` 在目标越出视口时自动 `scrollIntoView`。
5. **主线队伍页 `#pc-fav.on` 收藏筛选清除**：`findCell` 在 `#pc-grid` 下自动关闭残留的收藏筛选开关，防止手机端隐藏胶囊导致找不到非收藏队员。
6. **`planEventOps` 借宠保护精确收窄**：仅保护已借入的 `f:` 好友宝可梦，不再连带保护乱序自有成员，减少不必要拖动并避免撞超级/传说上限。
7. **`runEvent` 步后校验兼容合法原位替换**：允许官方 `pe()` / 拖放占用格触发的合法原位替换，继续严拦外部意外变队或未知成员出现。
8. **「继续换队」触摸防抖与章节超级团战目标键**：点击 `[data-pcp-resume]` 立即清理 `press416` 消除 500ms 延迟，并为未建会话的章节超级团战补齐 `zone:9000000+bid`。

## 二、全量门禁实测结果

- `node tests/vx632-team-switch-realworld.test.cjs`：Chromium + Firefox × `390×844` / `1280×800` **4/4 PASS**（含 `5660.jpg` 精准复现、隐藏 `lend` 标签、地下 `log` 页签、手机 `.evt-pick` 30ms 异步 `VGrid`、`#pc-fav.on`、借宠保护与合法原位替换/外扰拦截）
- `node tests/vx630-team-switch-rewrite.test.cjs`：Chromium + Firefox × `390×844` / `1280×800` **4/4 PASS**（`taps:44, drags:11, saves:56`，拖动较 6.3.1 再降 1 次）
- `node tests/vx620-game-0635.test.cjs`：**PASS**
- `node tests/vx617-joint-watchdog.test.cjs`：**5/5 PASS**（Chromium + Firefox，A/B/B/A `-77.9%`）
- `node tests/vx611-stale-replacement.test.cjs`：**PASS**（5 次强制替换监听 `362→362` 零漂移，离页 `256→0`）
- `node tests/vx600-slot-registry.test.cjs`：**PASS**（`game.js` 空 catch 保持 4 个，10,000 次同签挂载 0 变更）
- `node tests/visible498.test.cjs`：**PASS**（T0–T5 全过）
- `node tests/autoswitch565.ui.cjs`：**6/6 PASS**（Chromium + Firefox）
- `node tests/vx582-pusher-teamswitch.ui.cjs`：**PASS**
- `node tests/vx600-soak-cdp.test.cjs` & `--stale-replacement`：**双 PASS**
- `node scripts/audit-official569.cjs dist/public-0635b-app.js`：**PASS**（`species=910/910, typeChart=324/324, moves=437, rules=20, drift=0`）
- `node scripts/qa-domain569.cjs`：**27/27 PASS**
- `node scripts/qa-ui443.cjs`：**20/20 PASS**
- `node scripts/qa-core441.cjs`（双轮）：**36/36 × 2 PASS**
- `python scripts/knowledge.py --check`：**PASS**
- `node scripts/classic-build.cjs` + `node scripts/verify-release.cjs --require-pin` + `python scripts/check-downloads.py`：**三端一致并上线核验通过**

## 三、诚实未测边界

- 未在用户安卓 Firefox 实机与真实玩家存档上实际操作，仍需用户更新至 `6.3.2` 后在手机上复测精英 V 代欧奇希斯及多场景换队。
- Firefox AMO 正式商店签名未变更，沿用仓库自托管 `.xpi` 更新链。
- 严格只读 `gachamon-save-v1`，未增加任何自动挂机行为。
