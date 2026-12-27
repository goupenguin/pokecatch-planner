# QA-6.1.0 · VX610 · 终极培养 Mega 双档补齐（严格分离）与全局深靛紫暗夜 UI 视觉翻新

- **版本**：`6.1.0`（`VX610`，基于 `origin/main` `80a7f4d` = `6.0.2`）
- **资讯核对**：`origin/handoff/discord-intel` `4f78cab`（官方 `0.6.332` + 2026-12-27 实机倒计时确认 2026-12-29 原始固拉多 `73831` 登场，严格只读玩家存档、未新增自动挂机）
- **安装包校验**：见 `version.json` / `firefox-version.json` / `updates.json` 固定提交 SHA 与三端 SHA-256

## 1. 三路零冲突核心改动

1. **终极培养 Mega 全面补齐 & 严格双种独立计算（`VX610A`：`scripts/precompute-endgame565.cjs`、`chrome/data/endgame565.json`、`chrome/data/obtainable.json`、`chrome/graduation403.js`、`chrome/endgame-view565.js`、`tests/vx610-endgame-mega.test.cjs`）**：
   - **严格分离原则**：未 Mega 本体（如 `383` 固拉多、`214` 赫拉克罗斯）与 Mega 形态（如 `73831` 原始固拉多、`72141` 超级赫拉克罗斯）始终按两只完全不同的宝可梦独立计算、匹配持有与追踪毕业状态；拥有本体 + 超级石绝不计为已拥有 Mega。
   - **双档预计算表**：`obtainable.json` 移出已实装的 `73801` 超级拉帝亚斯与 `73821` 原始盖欧卡的排除标记；`graduation403.js` `open408` 放行即将登场的 `73831` 原始固拉多并新增 `openAllMega610` 覆盖全部 50 只 Mega（8 传说 + 42 普通）；`endgame565.json` 同时产出 `已开放终极`（125 核心，✨原始固拉多位列全榜前 5）与 `含全传说 Mega`（128 核心），313 条全局唯一口味与原基线 100% 一致，并修复旧地下火山参考队盖欧卡与原始盖欧卡同队非法项（两档 80 支队伍 100% 合法）。
   - **界面升级**：`endgame-view565.js` 新增持久化两档切换芯片（`localStorage['pcp-eg-scope610']`）与紫色 `MEGA` 徽章，严守 `vx581` 单统一 ROI 卡与 `<details data-pri600>` 不变量。
2. **规划面板全局深靛紫暗夜视觉翻新（`VX610B`：`chrome/style.css`、`tests/vx610-ui-polish.test.cjs`）**：
   - 统一规划器卡片、顶栏、粘性导航分段条、精灵光托、异色金辉、阶位/口味胶囊与地下固定起点行的深靛紫暗夜层次，兼容全部 5 套皮肤；绝不向滚动大列表引入 `backdrop-filter` / `will-change`，尊重 `prefers-reduced-motion` 与 `content-visibility: auto`；并将顶栏上下内边距微调至 `4px` 确保 390px 单行顶栏实测 `53px ≤ 56px`（`ui566` 4 尺寸全过）。
3. **游戏原生注入卡片视觉统一融入本体（`VX610C`：`chrome/game.js`、`tests/vx610-native-ui.test.cjs`）**：
   - 将每日闪光团体战卡片、地下通道顶栏与路线卡、悬浮条及选队推荐条统一升级为贴合游戏本体的深靛紫暗夜磨砂风格，零新增监听器、空 `catch` 保持 4 个、悬浮条保持单行固定高度且永不设 `pointer-events: none`。

## 2. 全量自动化验收结果

- `node scripts/precompute-endgame565.cjs --check`：**PASS**（125 open / 128 allMega / 313 tastes）
- `node tests/vx610-endgame-mega.test.cjs`：**PASS**（50 Megas + 80 队合法性 + 本体/Mega 严格分离 + 双浏览器 390/820/1280px 零溢出零报错）
- `node tests/vx610-ui-polish.test.cjs`：**PASS**（双浏览器 × 4 尺寸 × 8 页面共 64 场景零溢出、触控高度与对比度达标）
- `node tests/vx610-native-ui.test.cjs`：**PASS**（双浏览器 × 3 尺寸原生卡对比度 ≥4.5、控件 ≥38px、零溢出零报错）
- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js --check`：**`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则，0 漂移**
- `node scripts/qa-core441.cjs 6`（两轮连续复跑）：**第 1 轮 `36/36 PASS`、第 2 轮 `36/36 PASS`**
- `node scripts/qa-domain569.cjs --jobs 4`：**`27/27 PASS`**
- `node scripts/qa-ui443.cjs --jobs 3`：**`20/20 PASS`**
- 综合专项回归：`vx600-soak-cdp`（72h CDP 零泄漏）、`vx601-raid-keep`、`vx602-ug-fixed-start`、`vx581-consolidation.ui`、`vx590-panel-coldstart`、`vx600-tab-switch-perf`：**全部 PASS**
- `node scripts/classic-build.cjs --pin`、`node scripts/verify-release.cjs --require-pin`、`python scripts/knowledge.py --check`、`python scripts/check-downloads.py`：**PASS**

## 3. 明确未验证项（如实披露）

- 尚未在安卓手机 / iPad 真机实服上测量视觉翻新后的整机帧率与真实账号实测；
- Firefox `.xpi` 仍为未签名 Nightly 包（未执行 AMO 官方签名）；
- 原始固拉多（`73831`）按 2026-12-27 实机倒计时确认 2026-12-29 开放纳入 `open408`，尚未在开放后读取实机捕获回执；
- 全程严格只读 `gachamon-save-v1`，未新增任何自动挂机。
