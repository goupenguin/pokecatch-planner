# QA-TOWER-UX-CONCLUSION · 对战塔 230/240 结论卡

日期：2027-01-02（北京时间）

## 改动

- 对战塔培养页始终显示“230 / 240 层最低培养成本”卡片。
- 有完整固定种子回放时，230 层目标默认展开，6、8、10 只方案都用“结论：练这 N 只”开头，并列出名单、命中率、样本数、平均层数和成本。
- 没有完整队伍回放时，明确显示等待原因，不把单只试算冒充整队结论。

## 验证

- `node --check chrome/view140.js` PASS
- `node tests/tower-next10-cost.test.cjs` PASS
- `node tests/tower-cost-view.test.cjs` PASS
- `git diff --check` PASS

## 未测

- Playwright 三尺寸页面回放仍因本机未安装依赖未运行。
- 真实账号、真实存档、实体安卓和正式签名未测。
