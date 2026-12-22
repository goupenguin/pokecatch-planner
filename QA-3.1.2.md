# 3.1.2 · 老虎机、洛托姆回洞与界面稳定

基线 main `bced9b6` / 3.1.1。功能分支 `cursor/casino-auto-slot-312-60dc`。资讯交接仍是 `handoff/discord-intel` 的 `DISCORD-HANDOFF.md`，本轮未把该分支合入。开工和发版前已读远端交接；TRADE / 战斗 HP / 经验公式等旧编号不在本轮重做。开放 PR #4 是首领捕获研究，不是本轮发布候选。

## 口径

- 一键摇老虎机核对训练家和游戏币进度。后台野外战斗加钱时重读余额，不因金额变化单独中止。
- 短暂失焦或别的自动操作占用时等待，不立刻停摇。老虎机回执未到账前继续盯着倍率按钮。
- 游戏城助手卡片不再用样式把摇老虎机条藏掉，也不再每 1.6 秒拆掉重建。
- 人在结冰洛托姆章节且该形态现在可刷时，自动重置默认选结冰洛托姆。时段结束或事件停止后回巨人洞窟，进度页开着也会先回到冒险再切图。
- 整章循环重置后只留约 1.6 秒落稳，不再出现 30–45 秒冷却。
- 原生卡片按数据变化才重绘。悬浮条使用不透明深色底。
- 洛托姆电器形态、南瓜精和南瓜怪人大小、结草虫和结草贵妇蓑衣、未知图腾字母的异色分开计算。地区闪光图鉴加成仍可按物种合并。
- 经典原版窗口保持到关闭或回到高科技。Chrome MV3 后台没有 Worker 时跳过逐回合复核，不让服务进程退出。
- 糖果工厂候选包含当前队伍和盒子，仍排除培育屋、地下派遣和连线占用。

## 模拟

- `node src/test-casino-auto312.cjs` 连续三轮通过：按钮、预算、停止、离开高科技后继续摇、界面重挂
- `node src/test-casino-money312.cjs` 通过：后台加钱后仍能开摇，摇老虎机条保持可见
- `node src/test-frost-rotom312.cjs` 通过：第 55 章默认结冰洛托姆，夜间暴风雪结束后回到第 83 章巨人洞窟
- `node src/test-loop-reset312.cjs` 通过：整章循环不再出现 30–45 秒冷却
- `node src/test-flicker312.cjs` 通过：连续战斗刷新不改卡片 HTML，悬浮条底色不透明
- `node src/test-shiny310.cjs`、`node src/test-audit312.cjs`、`node src/test-legacy-candy312.cjs` 通过
- `node src/test-hitech319.cjs`、`node src/test-ui311.cjs`、`node src/test-auto-hunt.cjs`、`node src/test-g83-return.cjs`、`node src/test-cf315.cjs` 通过

## 未完成

- 安卓 Firefox 实机、长挂和正式签名未在本轮验证。
- 全仓历史测试和相对上一正式版的 20% 减算未在本轮整批发版审查中跑完。
- 本候选按任务要求只开 PR，不合入 main。
