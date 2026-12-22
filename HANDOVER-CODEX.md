# Codex 交接 · UI316 候选（基于 3.0.15）

**先读 [UI-NATIVE-RULES.md](UI-NATIVE-RULES.md)。** 日常动作优先做进游戏原生画面，注入块必须跟官方界面同一套颜色、圆角和按钮；大规划面板只留长文、全表和设置。

给额度恢复后的 Codex。先读本文件，再读 `HANDOVER.md` 当前小节、`REQUESTS.md` 新增行、分支 `cursor/planner-ui-puzzles-2f0a`。不要重做 3.0.15 已能用的功能。

## 基线

- 正式版仍是 main `3.0.15` / `bf34d82`。本轮 3.0.16 包装在功能分支，合并进 main 之前不要把分支包当成线上正式版。
- 资讯入口：远端 `handoff/discord-intel:DISCORD-HANDOFF.md`。本轮已读到 2026-12-21 下午增量。TRADE027、COMBAT292-HP、XP291-292、AWAY306/SHINY306 合规复核仍按原编号，不在本 UI 轮重做。
- 并行研究：离线首领捕获 RNG 由另一路调查。本轮不改捕获公式、不展示未揭晓单次结果、不把研究结论写进正式包。

## 3.0.15 已有、本轮未重做

- 闪光狙击「现在 / 晚 1 小时 / 晚 2 小时」对照、新增/会错过筛选：`waitWild311`、`waitTabs312`、`test-wait311`、`test-wait312`。
- 悬浮条紧凑开关与 `pcpHudCompact` / `pcpHudMini` 记忆。
- 糖厂 18 属性满培养对照表 `factoryBest`。
- 地下 `ug-ult.json`、方块 `guides.bloc`、巨人 `carryResults` / 满培养榜、首领 `theoBossSection`。
- 首页版本说明 HOME311、挂机默认、喂糖、任务恢复、异色保护。

## 本轮补上的缺口

1. 圣柱 / 合众谜题中文解读：`PCP.riddles`，首领详情和地图点关后显示。
2. 全项目毕业入口：首页「今日看板」、子页「毕业」、各玩法「当前盒子最优 / 毕业最优解」。
3. 闪光等待结论：在原有时段对照上直接写「现在抓」或「等 1～2 小时」。
4. 悬浮条顶行窗口灯、默认收起抽屉、弹窗时让位、选队浮层避开关闭键。
5. 窄屏底栏、队伍角标、折叠状态记忆。说明文字默认收起。
6. 按实战陪练原则再清一轮：首页先给今日队伍和闪光入口，版本说明移入「更多」；糖厂/塔卡片先给队伍、层数和用时；毕业卡不再重复名单文字；HUD 收起时只留一条最急提醒。

## 已跑测试

- `node src/test-ui316.cjs` 通过
- `node src/test-wait311.cjs` 通过
- `node src/test-wait312.cjs` 通过
- `node src/test-pages185.cjs` 通过（含 `best` 页）
- `node src/test-home212.cjs` 通过
- `node --check` 与 UTF-8 通过

未跑：安卓实机、正式签名、全历史回归、整机 20% 减算。Firefox `test-nav2111` 本环境无 Firefox。

## Codex 接续顺序

1. 复读最新 main、开放 PR、side `[ready]`，以及远端资讯交接。
2. 在本分支做一次手机实机：今日看板、毕业页折叠、地下切换、闪光结论、谜题点关、悬浮条顶行、选队关闭键。
3. 通过后再升 3.0.16、同步 chrome/firefox、两轮核心回归、打双包。未实机前不要把本分支写成正式版。
4. 离线首领 RNG 研究有结论后，只按公开概率和已发生战况接入；不要接个人未揭晓序列。
5. 资讯里仍待办的 TRADE / 战斗 HP / 经验公式，按原编号另开，不和本 UI 候选绑死。

## 关键入口

- 毕业与看板：`src/app.js` 的 `todayDash316`、`bestHub`、`gradToggle`
- 谜题：`src/core.js` `PCP.riddleCard`，`src/game.js` `riddleHints316`
- 闪光结论：`src/app.js` `waitVerdict316`
- 悬浮条：`src/game.js` HUD 顶行，`src/hud-style.js`
- 验收：`src/test-ui316.cjs`
