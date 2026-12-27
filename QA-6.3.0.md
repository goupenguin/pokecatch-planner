# QA-6.3.0 · VX630 · 换队模块重写 + 地下 12 主题新毕业队 + 8 传说超级闪光省钱攻略 + 全插件说人话

- **版本**：`6.3.0`（基线 `87d4bbc` / `6.2.1`，时间 2026-12-28 01:55 北京时间 UTC+8）
- **合规核验**：`gachamon-save-v1` 严格只读，零新增自动挂机，零私人数据入仓。

## 改动摘要
1. **VX630A · 换队模块从头重写**（`chrome/team-switch630.js`、`chrome/game.js`、`chrome/manifest.json`、`manifests/firefox-classic.json`、`tests/vx630-team-switch-rewrite.test.cjs`）：
   - 对照官方 `0.6.35` `EventTeam`/`Screens.team` 源码抽离独立干净的 `PCTeamSwitch630`。
   - 活动选队窗优先走官方原生单击上下场（同步生效，不再依赖像素坐标/滚动位置/绕开 `Ae=16px` 短距离拖动误判删怪），保留 `≥32px` 加固拖动兜底；取消前先移出落点防止 `pointercancel` 触发误删或误放。
   - 修复 `0.6.35` 离队灰格 `.slot.empty.evt-gone` 导致 `队伍尚未同步` 报错；主线换队保留 `#team-mini` 适配与实际存档核对。
2. **VX630B · 地下 12 主题全部补齐新毕业队**（`scripts/build-ug-guides630.cjs`、`chrome/data/guides.json`、`scripts/precompute-endgame565.cjs`、`chrome/data/endgame565.json`、`chrome/compute.js`、`tests/vx630-ug-12-graduation.test.cjs`）：
   - 按 `0.6.35` 引擎重建 12 个地下主题毕业队表（每区 10 支含传说 + 6 支无传说，共 192 支合法队），同步更新 `endgame565.json`（双档 92 合法队、120/126 核心、313 全局口味一致）并修复 `theoUgPlan`/`theoRun` 12 区补齐逻辑。
3. **VX630C · 8 只传说超级团战最后一档闪光最低成本冲关攻略**（`chrome/mega-shiny-guide630.js`、`chrome/planner.html`、`chrome/style.css`、`tests/vx630-mega-shiny-guide.test.cjs`）：
   - 新增「🔥 传说超级闪光攻略」专属子页与首领详情直达钮，按当前真实存档和 `0.6.342`/`0.6.35` 异色捕获战倍率，按资源性价比逐步排出勉强过线（`≥35%`）与较稳（`≥60%`）方案，并列出未领取的精英首通传说宝石清单及地下/推币/方块/糖厂刷取路线，支持一键带队跳胜率计算器微调。
4. **VX630D · 全插件界面文案大白话化与入口联调**（`chrome/app.js`、`view140.js`、`vx570-ui.js`、`endgame-view565.js`、`boss-calc584.js`、`trade428.js`、`grad-view403.js`、`push425.js`、`tests/vx630-plain-chinese.test.cjs`）：
   - 通刷 8 大规划器前端文案，去掉晦涩工程术语并接入新攻略页签及 12 主题地下分区修复。

## 实测验证结果
- `node scripts/classic-build.cjs` + `node scripts/verify-release.cjs`：`Classic release 6.3.0 verified 61795e17747c 07ab6e07b295 2591e682ec72`（`107` 文件）。
- `node scripts/audit-official569.cjs` 四版本（`0.6.35b`、`0.6.35`、`0.6.342`、`0.6.332`）：全部 `drift=0`。
- 四项新专项全绿：`vx630-team-switch-rewrite`（双浏览器 390/1280，42 单击 + 12 拖动 + 55 存档核对）、`vx630-ug-12-graduation`（192 引导队 + 24 终极队 + 12 分区模拟）、`vx630-mega-shiny-guide`（8 只首领中/后期存档 + 双浏览器四尺寸 0 溢出 0 报错）、`vx630-plain-chinese`（三尺寸全过）。
- 回归与压测全绿：`vx621`、`vx620`、`vx617`（`-78.0%`）、`vx581`（64 文件 LF 语法）、`vx600-soak-cdp`（常规 `4411ms` + `--stale-replacement` `4936ms`，监听稳态零漂移）、`qa-domain569`（**27/27**）、`qa-ui443`（**20/20**）、双轮 `qa-core441`（**36/36 × 2**）与 `knowledge.py --check`。

## 未测边界
- 尚缺安卓手机 / iPad 真机实服换队实操、真实玩家存档的 8 传说超级闪光攻略实测，以及 Firefox AMO 正式签名确认。
