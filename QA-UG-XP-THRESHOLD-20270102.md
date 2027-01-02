# QA-UG-XP-THRESHOLD-20270102

## 范围

验证地下固定路线缓存对 XP 变化的处理。目标是防止成员在同一等级内只增加 1 点经验时继续复用会改变路线结果的旧缓存。

## 基线与改动

- 分支 `side/UG-XP-LEVELUP-20270102`
- 基线 `acc18cee`
- 候选版本 `6.6.5`，尚未推送
- 固定路线参与者必须匹配 UID、等级、种族、阶位、异色和精确 XP。
- XP 安全区间保留给诊断展示，不再单独授权缓存命中。
- 缺少完整固定计划或 XP 证明时 fail-closed。

## 可复现实验

队伍 `[445,149,373]`，65 级、1 阶、dark，固定起点 1，`seq=123`。

| 输入 | 固定回放结果 |
| --- | ---: |
| XP `728957` | 39 层 |
| XP `728958` | 52 层 |

这组输入证明同等级内 1 点 XP 变化也可能改变固定路线，旧的“安全区间内可复用”合同不能继续使用。另一个最小夹具复现为 53 层，因队伍或快照封装不同，未混入本表。

## 实测命令

```text
node tests/ug-xp-threshold-20270102.test.cjs
node tests/plan646-ug-reuse.test.cjs
node tests/plan665-ug-comparison.test.cjs
node tests/plan673-ug-index.test.cjs
node tests/ug689-route.test.cjs
node tests/ug-mutable-cache.test.cjs
node tests/ug664-idle-accept.test.cjs
node tests/ug664-night-cache.test.cjs
node tests/night689-route.test.cjs
python scripts/project-db.py audit --strict
node --check chrome/core.js
node --check chrome/compute.js
node --check chrome/calc.js
node --check chrome/idle416.js
node --check chrome/game.js
node --check chrome/app.js
git diff --check
```

## 结果

- 地下专项 9/9 通过。
- XP 反例测试输出 `PASS UG-XP-THRESHOLD 728957→728958 {"before":39,"after":52}`。
- 需求库 `audit --strict` 通过。
- 生产入口语法检查通过，`git diff --check` 通过。
- `scripts/qa-core441.cjs` 完成 100 项中的 95 项，5 项因环境缺少 `playwright` 未启动。

## 未测范围

真实存档、实体 Android、Playwright 三尺寸页面、线上回执、耗电和正式签名尚未验证。三端候选包已重打，但当前不把候选写成正式发布，也不宣称已经完成 6.6.5 发布。\n