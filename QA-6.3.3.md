# QA-6.3.3 · VX633 全 12 处换队全量修复实测 + 锁定优先好友（刷好友度）+ 结冰洛托姆暴风雪降级修复

- **版本**：`6.3.3`（基线 `0c1fd27` / `6.3.2`）
- **官方核对基线**：`0.6.35`（`dist/public-0635b-app.js` / `app.443c0fff1a.js` / `BUILD="4683d5b759"`）
- **改动文件**：`chrome/core.js`、`chrome/raid417.js`、`chrome/compute.js`、`chrome/joint-loans.js`、`chrome/worker.js`、`chrome/bg.js`、`chrome/vx570-ui.js`、`chrome/app.js`、`chrome/game.js`、`tests/vx633-priority-friends-rotom.test.cjs`、`tests/vx633-all-teamswitch-matrix.test.cjs`、版本清单与文档

## 一、核心修复与新增功能

1. **每日闪光团体战（截图 `5662.jpg`）与全游戏 12 处换队修复**：
   - 修复 `validEntry411(s)` 在选队弹窗 `#evt-pick.open` 已打开并绑定后，因背后 `#chroma-root`/`#raid-root`/`#map-root` 随后台战斗存盘重绘导致 `entry447` 断连而静默取消自动换队的真 Bug。
   - 修复每日闪光团战 `split` 6 格（2 自有＋4 好友）与 2 只自有推荐队在 `pickerStatus`/`preparePicker`/`fillOpenPicker` 的格数不匹配，恢复「一键换队 / 继续换队」按钮与离线 2 只自有保底换队。
   - 补齐 `fightOf` 区域识别、超时重试，并实测覆盖游戏全部 12 处带换队的地方。
2. **「💖 锁定优先好友（刷好友度）」**：
   - 纯本地私密存储 `storage.local.pcpPriorityFriends633`（不进 `pcpSync`、不进偏好导出、不向 Worker 传昵称或原始 UID）。
   - 游戏选队窗「好友借出的」页签支持每张好友卡片角落一键 `☆/💖` 锁定（拦截冒泡不误触上下场）与顶部快捷切模式/清空；规划器设置页支持读取在线好友列表查看友好度等级和升级缺口并勾选锁定。
   - 两档策略：`优先刷这几位（默认）`（每日团战 4 槽与地下优先给锁定好友，首领/联盟在胜率 ≥95% 或差 ≤2% 时优先借锁定好友、难关不强送）与 `只借这几位（严格锁定）`。
3. **结冰洛托姆（47903）无限重置 Bug 根治**：
   - 对齐官方 `0.6.35` `MegaChapters.calm`：通关卡洛斯后 217 号道路自然暴风雪会被暴雪王超级团战机制降级为普通下雪（`0%` 刷出结冰洛托姆），仅在暴雪王超级团战整点＋夜间（或游走覆盖）才是真暴风雪；同步覆盖 120 号道路 `absolite` 雷暴降级。
   - `firstEventTick` 新增静态事件连续重开 25 次未出现目标自动停下提醒的保险丝。

## 二、全量门禁实测结果

- `node tests/vx633-priority-friends-rotom.test.cjs`：**PASS**（官方 `0.6.35` `WEATHER.current` × 672 小时逐小时对拍零差异、每日团战/地下/联合/首领/联盟优先好友全过、双浏览器 390/820/1280px 设置页全过）
- `node tests/vx633-all-teamswitch-matrix.test.cjs`：**PASS**（Chromium + Firefox × `390×844` / `1280×800` / `820×1180`，全 12 换队场景 + 地下 12 主题 + 84 好友真 Worker + 优先好友点击不穿透 + 25 次空转停止，0 报错）
- `node tests/vx632-team-switch-realworld.test.cjs`：**4/4 PASS**
- `node tests/vx630-team-switch-rewrite.test.cjs`：**4/4 PASS**
- `node tests/vx588-userscript-parity.test.cjs`：**6/6 PASS**
- `node tests/vx600-soak-cdp.test.cjs` & `--stale-replacement`：**双 PASS**
- `node scripts/audit-official569.cjs --bundle dist/public-0635b-app.js`：**PASS**（`species=910/910, typeChart=324/324, moves=437, rules=20, drift=0`）
- `node scripts/qa-domain569.cjs`：**27/27 PASS**
- `node scripts/qa-ui443.cjs`：**20/20 PASS**
- `node scripts/qa-core441.cjs`（双轮）：**36/36 × 2 PASS**
- `python scripts/knowledge.py --check`：**PASS**
- `node scripts/classic-build.cjs --pin` + `node scripts/verify-release.cjs --require-pin` + `python scripts/check-downloads.py`：**三端一致并上线核验通过**

## 三、诚实未测边界

- 未在用户安卓 Firefox 真机与真实游戏好友列表上实操，需用户更新至 `6.3.3` 后实测每日闪光团战换队与优先好友锁定体验。
- Firefox AMO 正式商店签名未变更，沿用仓库自托管 `.xpi` 更新链。
- 严格只读 `gachamon-save-v1`，所有好友名单与优先好友设置仅存本机，未增加任何自动挂机行为。
