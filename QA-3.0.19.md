# 3.0.19 · 高科技原生页与五页签

基线 main `41c339d` / 3.0.18。功能分支 `cursor/native-hitech-ui-fa5c`。资讯交接仍是 `handoff/discord-intel` 的 `DISCORD-HANDOFF.md`，本轮未把该分支合入。开工和发版前已读远端交接；TRADE / 战斗 HP / 经验公式等旧编号不在本轮重做。开放 PR #4 是首领捕获研究，不是本轮发布候选。

## 口径

- 游戏平板侧栏和手机底栏的「好友」改为「高科技」。点开后规划器出现在原生好友页容器里。
- 「高科技」只有一行五个页签：配队、培养、闪光狙击、好友、其他。窄屏 360 宽不换行。
- 配队含首领、团战、联盟、毕业；主线未通关时自动露出主线。
- 培养含智能糖线、先培养谁、练级效率和巨人洞窟一拖五。
- 闪光狙击单独一页。超级石回到原生超级石页和地图页。
- 好友页签显示原来的好友界面。
- 其他页放设置、挂机开关，以及「打开旧版规划器 (Legacy)」。
- 地下、糖厂、方块、游戏城、饲育屋、交换、对战塔、超级石、喂糖详情、选队、地图继续在原生画面给结论。

## 已改

- `src/hitech319.js`：好友页接管、原生画面提示。
- `src/app.js` / `src/planner.html` / `src/style.css`：五页签、旧版入口。
- `src/game.js`：规划器嵌进好友页；旧版仍走原来的浮窗。

## 测试

- `node src/test-hitech319.cjs` 通过
- `node src/test-ui316.cjs` 通过
- `node src/test-pages185.cjs` 通过
- `node src/test-nav2111.cjs` 通过
- `node src/test-cockpit162.cjs` 通过（旧版规划器路径）
- `node src/test-native172.cjs` 通过
- `node src/test-home212.cjs` 通过
- `node src/test-phone-064.cjs` 通过
- `node src/test-candy-float318.cjs` 通过
- `node --check` 通过

## 性能

本轮改的是入口和页签，没有减少样本或跳过校验。未宣称整机降 20%。高科技页只在打开时挂载规划器 iframe。

## 未验

- 安卓实机、正式签名
- 仓库外 `save-real.json` 未提供
- 仍依赖旧两级菜单的历史用例未全部改完
- 本候选包尚未合入 main，不能当成线上正式版

## 包

- Chrome `pcplanner-chrome.zip` SHA-256 `23c312206d0b8aed3a0b36d3b8cd60b5817507144a7eda19717a629b547ef6a2`
- Firefox Nightly `pcplanner-firefox-android-nightly.xpi` SHA-256 `620ac2fd86108125b5af6e478cd224efd153cde692e416618f7a6c84cf6034d6`
- 候选包尚未合入 main，不能当成线上正式版
