# QA-REL6.6.1 · 对战塔成本规划与闲置预读

日期：2027-01-02（北京时间）。正式提交：`f54a1034`。三端包均由该提交构建。

## 交付

- 对战塔成本报告接入 `tower-invest` 闲置任务、前台培养入口和成本卡。
- 默认比较当前目标后的两个档位，分别列出 6、8、10 只完整固定种子队伍、培养成本、样本命中率、样本数和平均层数。
- 缺少完整队伍回放显示不可用。固定样本始终 `guaranteed=false`，不会当成实战保证。
- 成本按宝石缺口、神奇糖果、经验缺口、各级经验糖的向量排序，不把不同物品强行换算成一个分数。

## 验证

| 检查 | 结果 |
|---|---|
| `node tests/tower-next10-cost.test.cjs` | PASS |
| `node tests/tower721-weeks.test.cjs` | PASS，77 → 33 趟，240 → 40 次查表 |
| `node tests/vx635-target.test.cjs` | PASS |
| `node tests/tower613.test.cjs` | PASS |
| `node tests/perf739-tower.test.cjs` | PASS |
| `node tests/vx577-npc-goal-idle.test.cjs` | PASS 6/6 |
| `node tests/plan642-goals.test.cjs` | PASS |
| 核心回归第 1 轮 | 70/75 通过，5 项因缺少 Playwright 未启动 |
| 核心回归第 2 轮 | 95/100 通过，5 项因缺少 Playwright 未启动 |
| `node scripts/verify-release.cjs --require-pin` | PASS |
| `node scripts/privacy-guard.cjs` | PASS，0 个敏感项 |

## 性能和未测范围

`tower721-weeks` 的实测减少了固定样本回放和查表次数。`vx584-overnight.bench.cjs` 多次运行结果有机器调度波动，夜算和日间场景仍有回退，不能宣称全项目性能目标已达成。新成本卡的 Playwright 三尺寸回归、真实账号、真实存档、实体安卓、真实同步端和正式签名未测。
