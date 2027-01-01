# BOSS863 验收记录

## 范围

- 目标是首领后台配队与 BOSS 计算器一键推荐队的一致性。
- 目标是减少主队、替补队和升级建议分段完成时的卡片闪烁与重复重绘。
- 使用离线 synthetic snapshot。没有读取或写入真实玩家存档。

## 改动

- `chrome/boss-calc584.js` 增加已复核结果门槛。`quick`、`partial`、`first`、`stale` 和未完成替补不会直接填入计算器。
- `chrome/app.js` 将 BOSS/团战进度回调的重绘合并到同一动画帧。直接导航会取消排队的旧绘制。

## 已运行

| 命令 | 结果 |
|---|---|
| `node tests/boss863-pair.test.cjs` | 2/2 通过 |
| `node tests/boss863-render.test.cjs` | 通过，同帧多次完成只触发一次 BOSS paint |
| `node --check chrome/app.js` | 通过 |
| `node --check chrome/boss-calc584.js` | 通过 |
| `node tests/boss845.test.cjs` | 通过 |
| `node tests/boss-perf571.test.cjs` | 通过 |
| `node tests/perf739-boss.test.cjs` | 通过，缓存热路径仍为 0 次 `bossWin` |
| `node tests/plan671-pairs.test.cjs` | 通过 |
| `node tests/vx584-boss-calc.test.cjs` | 通过 |

## 未测与发布状态

- 当前只完成 side 分支候选，尚未合并到 `main`，不是正式发布版本。
- Playwright 页面回放因当前环境缺少 `playwright` 依赖未运行。
- 未测实体安卓设备、真实账号和最新真实存档。正式发布由 REL97 发版负责人统一合并、构建和线上回读。
