# UX884 · NPC 交换状态窗口防崩

## 改动

- `chrome/vx570-ui.js` 在 NPC 交换状态刷新时兼容物种表尚未加载、`data.sp` 缺失或 `PCTradeView590` 尚未挂载的短暂状态。
- 保留原有只读状态和额度文字。缺失名称时显示图鉴编号，不读取或写入游戏存档。

## 验证

- `node tests/npc884-status-guard.test.cjs` 通过。
- `node tests/vx570-overhaul.test.cjs` 通过，7/7。
- `node --check chrome/vx570-ui.js` 通过。
- `git diff --check` 通过。
- 依赖 Playwright 的 `vx590-ui-econ-insights.test.cjs` 未运行，当前环境没有 `playwright` 包。

## 范围

这是候选修复，尚未合入主线、构建或发布。真实账号、真实存档和实体安卓未测。
