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

## 合并复查 · 2027-01-01 北京时间

- 0cf4fded 已合入两项修复。检查发现胜率写成 100% 但没有场次，或胜负之和和显示的胜率不符时，计算器仍会复制该队。先用不完整的主队和替补重放，一键推荐取到了错误的六个位置。
- 重新模拟要额外计算，只看进度标志会漏掉矛盾的结果。选择复用列表已有的 `bossTrial674`。主队与替补都按同一规则核对，有问题就按当前可用成员重新选队，完整结果仍直接采用。
- 补上预约绘制后直接切页、页面隐藏、没有动画帧时取消计时器的断言。首领与界面改动会自动选中两项专项检查各一次。更正合成测试中的地区徽章拼写和场次。
- 复查时的失败用例已通过。完整包和浏览器的实测范围见本次发布记录。
