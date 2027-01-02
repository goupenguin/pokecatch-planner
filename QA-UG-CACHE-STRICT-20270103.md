# UG-CACHE-STRICT-20270103 验收记录

## 结论

地下固定路线缓存修复已通过离线门禁，6.6.6 已推送到 origin/main，包固定提交为 b1a89621。固定路线缓存键和回执使用精确 XP 指纹。固定计划缺少完整 XP 证明、证明为空、候补证明缺失、预算超限或在途状态不适用时拒绝复用并重算。

## 实测

- `node tests/plan646-ug-reuse.test.cjs` 通过，包含 `39→52` 合成回归、在途 Lv99→100、候补证明缺失和预算超限拒绝。
- `node tests/__fd507_plan646-ug-reuse.test.cjs` 通过。
- `node tests/plan665-ug-comparison.test.cjs` 通过。
- `node tests/__fd507_plan665-ug-comparison.test.cjs` 通过。
- `node tests/plan673-ug-index.test.cjs` 通过。
- `node tests/__fd507_plan673-ug-index.test.cjs` 通过。
- `node tests/ug664-idle-accept.test.cjs` 通过，证明缺失的固定 payload 不写回、不接受。
- `node tests/ug664-night-cache.test.cjs` 通过，XP 变化会拒绝旧缓存并重新计算。
- `node tests/ug-friend-fallback.test.cjs` 通过。
- `node tests/ug-pending-replan.test.cjs` 通过。
- `node tests/ug-xp-threshold-20270102.test.cjs` 通过，记录 `728957→728958` 时 `39→52`。

完整日志保存在 `output/ug-cache-regression-20270103.log`。三端固定下载地址回读由 `python scripts/check-downloads.py` 验证通过。

## 代码改动

- `chrome/core.js` 将固定路线默认指纹改为精确 XP，保留显式 `fixedStamp646(false)` 作为旧增长分桶接口。
- `chrome/core.js` 对空证明、缺失候补证明、预算超限和过期固定计划 fail-closed。
- `chrome/compute.js` 的固定 worker key、结果回执和复用缓存统一使用精确 XP 指纹。
- `tests/plan673-ug-index.test.cjs` 更新为严格 XP 身份语义，避免旧的“同等级 XP 可以继续复用”断言覆盖本次 P0 修复。

## 未测范围

真实最新存档、真实账号回执、实体 Android、Playwright 三尺寸、耗电、线上安装包回读和正式签名尚未在本候选上验证。碎片重抽仍保持概率规划，未宣称能从页面随机池倒推出确定主题序列。