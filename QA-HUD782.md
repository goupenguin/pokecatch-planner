# QA-HUD782 · 首领测速、剩余场次和长期挂机删除

## 改动范围

- 删除旧离线首领捕获页面、控制器和打包入口。
- 删除睡前值守、8 小时、24 小时轮班、神奇糖果挂机和睡前检查统计。
- 首页保留手动练级、闪光预约、刷石排队、首领规划和游戏城入口。
- 首领规划页列出已算队伍与主力归队替补队，按 4×每场时间排序并标出最快队伍。
- HUD 展示首领还需场次，只有有真实最近战斗间隔时才显示预计完成时间。

## 已执行

1. `node --check chrome/app.js`、`chrome/game.js`、`chrome/core.js`、`chrome/calc.js`、`chrome/farm150.js` → 通过。
2. `node tests/hud782.test.cjs` → 通过。覆盖旧文件不存在、旧启动入口不再出现、测速表按 105 秒和 130 秒排序、最快标记、HUD 文案和时钟边界。
3. `node tests/boss518.test.cjs`、`node tests/plan647-perfect.test.cjs`、`node tests/plan676-loan-pace.test.cjs`、`node tests/power516.test.cjs` → 通过。
4. `git diff --check` → 通过。
5. `node scripts/build.cjs`、`node scripts/verify-release.cjs` → 6.5.85 三端包通过。Chrome SHA-256 `460d06bbd1f56526ddeb24ce1ca031e04277afcbd3026aa3aecced7be6867ef3`，Firefox SHA-256 `d926e761d7434c085e2054a58711fcee4608de26145a1dd8e6c37cfec6f1e008`，用户脚本 SHA-256 `f897bf5978ced674f72edfcfad3a1679ab5c9db05245ce1521826f482bd03007`。
6. `python scripts/knowledge.py --check` → 通过，340 个模块、1,974 个文件。

## 未完成或限制

- Playwright 依赖当前环境缺失，`tests/plan647-perfect.ui.cjs` 未能进入页面测试。
- 三种尺寸的真实浏览器截图尚未完成，不能把它写成已通过的实机 UI 验收。
- 正式包已按 6.5.85 重建并校验，保留远端 6.5.84 的 UI767 改动。
