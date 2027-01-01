# 6.5.92 · 2027-01-01 北京时间 · FEED-SAFE 紧急修复

基线为已正式发布的 6.5.91（`cef38368`）。用户截图复现了资源损失风险：72 级宝可梦选择橙线 96 级，经验糖和神奇糖均为 0，旧版仍允许点「一键喂糖」。本版只修这一条 P0 保护，不改存档格式和其他 6.5.91 功能。

## 验收结果

- `node tests/feed759.test.cjs`、`node tests/feedcost554.test.cjs`、`node tests/lines441.test.cjs` 通过。
- Chromium 与 Firefox 390×844 的 `feed759.ui.cjs short` 通过，按钮禁用，经验糖、神奇糖、等级和扣糖记录均不变。
- Chromium 与 Firefox 390×844 的 `feedthumb551.ui.cjs partial` 通过，部分库存场景保持零扣除。
- `node scripts/qa-core441.cjs` 使用项目 Node/Playwright 运行时 36/36 通过。
- `node scripts/build.cjs`、`node scripts/verify-release.cjs`、`node scripts/privacy-guard.cjs` 和 `python scripts/knowledge.py --check` 通过后再提交发布。

## 未测范围

实体安卓手机、真实账号、真实存档和线上客户端未测。浏览器回放使用合成存档，不会写入 `gachamon-save-v1`。本版因资源损失风险按紧急修复提前于常规 60 分钟窗口发布，原因记录在交接和需求笔记中。
