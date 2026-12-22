# 3.1.3 · 糖厂减算、方块红蓝最优与页签固定

基线 main `1c1df12` / 3.1.2。功能分支 `cursor/candy-bloc-opt-313-f050`。资讯交接仍是 `handoff/discord-intel` 的 `DISCORD-HANDOFF.md`，本轮未把该分支合入。开工已读远端交接；TRADE / 战斗 HP / 经验公式等旧编号不在本轮重做。开放 PR #4 是首领捕获研究，不是本轮发布候选。

## 口径

- 糖果工厂对手顺序由官网公式 `candy|日期|层数` 直接算出，不依赖训练家 uid 或种子。今日属性仍从游戏页和日程同步。
- 推荐队盖章允许随行队伍。轻量复核完成后写入缓存；金钱和经验跳动不改变糖厂签名，也不重开复核。
- 默认先用 12 日模型筛候选，再对去重后的候选做每队 12 趟原生复核。相对原先每队 32 趟，同样候选下复核趟数减少 62.5%。需要时点「深度复核」跑满每队 32 趟。
- 18 属性对照仍以既有基准为参照：12 日模型加 32 趟复核为 11/18 第一、平均差 0.375 层、收益差 0.90%；只跑 12 日模型为 8/18。本轮默认改为 12 趟轻量复核，完整 32 趟留给手动深度复核。
- 糖果工厂页分成「平均最优解」和「今日最优解」。培养和出战候选继续包含随行队伍。
- 宝可方块按 16 只固定首领，毕业页先给红方块和蓝方块最优解。毕业最优解保持地下通道、宝可方块、糖果工厂三页，只显示队伍结论。
- 规划页页签在绘制结束后再标记当前页，并始终钉在内容最上方。地下通道开始计算时也不再把页签挤下去。

## 模拟

- `node src/test-cf313.cjs` 通过：随行盖章、金钱经验不改签名、日期层数出怪、12/32 趟、16 只方块首领
- `node src/test-cf314.cjs`、`node src/test-cf315.cjs`、`node src/test-cf315-picker.cjs`、`node src/test-candy108.cjs`、`node src/test-factory311.cjs` 通过
- `node src/test-nav312.cjs` 连续五轮通过，桌面、平板、手机的地下通道页签都在第一位
- `node src/test-casino-auto312.cjs`、`node src/test-casino-money312.cjs`、`node src/test-frost-rotom312.cjs`、`node src/test-flicker312.cjs`、`node src/test-loop-reset312.cjs`、`node src/test-shiny310.cjs`、`node src/test-hitech319.cjs`、`node src/test-ui311.cjs`、`node src/test-ui316.cjs`、`node src/test-nav2111.cjs` 通过

## QA 补记

- 复核完成缓存的写入键和查找键现在都带趟数。队伍盖章缺失或与当前盒子+随行队伍不符时，不沿用旧结果。
- 糖果工厂「平均最优解」在今日属性未同步时仍显示 18 属性平均队；队伍卡放在七日预告上方。
- 宝可方块红/蓝最优解按 `atk`/`spa` 分别搜索。部分首领两套队伍成员相同，是因为同一搜索池下两边得分最高的仍是同一批，不是忽略口味。
- `test-cf314-browser.cjs` 改为默认 12 趟，并覆盖深度复核 32 趟。
- `#main` 子节点变化时立刻把 `.switch319` 钉回第一位。`test-nav312.cjs` 连续五轮通过。

## 未完成

- 安卓 Firefox 实机、长挂和正式签名未在本轮验证。
- `python3 src/verify-release.py --firefox` 在本环境失败：Playwright Firefox 132 不支持 `webExtension.install`（unknown command）。包哈希和清单已通过不带该开关的 `verify-release.py`。
- 全仓历史测试和相对上一正式版的 20% 减算未在本轮整批发版审查中跑完。
- 轻量 12 趟相对完整 32 趟的 18 属性 × 1000 趟对照未在本轮重跑；深度复核仍保留 32 趟入口。
- 本候选按任务要求只开 PR，不合入 main。
