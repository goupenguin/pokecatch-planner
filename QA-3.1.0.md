# 3.1.0 · 独立高科技页、Manifest V3 与日常卡片

Chrome 改为 Manifest V3，后台使用 `sw.js`。Firefox 仍为 Manifest V2。游戏原生「好友」按钮和 `#screen-friends` 保持原位。高科技是独立的 `.nav-grp[data-grp="hitech"]`，规划器进入 `#screen-hitech`。经典原版作为高科技二级按钮。最优解分地下、方块、糖果。先培养谁分地下、方块、糖果、对战塔。队伍页和冒险页显示还有多久到绿线。

## 模拟

- `node src/test-hitech319.cjs` 通过：好友按钮仍在 `#tabs` 下，点好友打开原生好友列表；高科技子项打开 `#screen-hitech`；经典原版按钮可见；绿线卡片在队伍格下方。
- `node src/test-ui316.cjs`、`node src/test-nav2111.cjs` 通过。
- `node src/test-shiny310.cjs`、`node src/test-halfhour-update.cjs`、`node src/test-auto-hunt.cjs` 通过。

## 未完成

- 安卓 Firefox 实机、长挂和正式签名未在本轮验证。
- 地下毕业表仍先读预计算文件；形态候选已按 0.6.292 组队规则放开，完整重算表待下一轮。
- 对战塔后台模拟在 Worker 失败时改走主线程，实机胜率仍待核。
