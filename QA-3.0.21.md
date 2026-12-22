# 3.0.21 · 高科技折叠分组、队伍页与倒计时卡片

基线 main `d535ab7` / 3.0.20。功能分支 `cursor/hitech-nav-fold-a12a`。资讯交接仍是 `handoff/discord-intel` 的 `DISCORD-HANDOFF.md`，本轮未把该分支合入。开工已读远端交接；TRADE / 战斗 HP / 经验公式等旧编号不在本轮重做。开放 PR #4 是首领捕获研究，不是本轮发布候选。

## 口径

- 「高科技」做成和游戏「收藏」「娱乐」一样的 `.nav-grp` 折叠分组。分组头文字是「高科技」，原生好友按钮留在分组内并改回「好友」。
- 分组内可进入闪光狙击、传说首领、团体战、联盟与主线、毕业最优解、练级与培养、地下派遣、糖厂与方块、对战塔、超级石与图鉴、饲育·交换·游戏城、总览与收获、好友、设置与界面。原先 22 个功能页都可打开。
- 规划器嵌在好友画面。点好友显示原生好友列表。设置页保留游戏界面缩放和平板/手机切换，以及旧版规划器入口。
- 队伍页「先培养谁」放在 `#team-slots` 外面，6 只队伍保持 3×2。卡片用芯片列出前几名，可展开更多。
- 超级石、饲育屋等倒计时卡片默认显示下一项缺口和下一次时间，点「展开更多」看完整清单。
- 3.0.20 的原生画面推荐队、模拟胜率和日常方案继续保留。游戏页不放常驻缩放浮窗。

## 已改

- `src/hitech319.js`：原生折叠分组、全部功能页入口、队伍页卡片位置、倒计时折叠和原生卡片样式。
- `src/app.js`：恢复 22 个功能页，分组页提供页内切换。
- `src/game.js`：饲育屋倒计时默认收起，展开后看详细时间。
- `src/style.css`：嵌入模式隐藏规划器顶栏，手机分组弹出层可滚动。

## 测试

- `node src/test-hitech319.cjs` 通过
- `node src/test-ui316.cjs` 通过
- `node src/test-nav2111.cjs` 通过
- `node src/test-pages185.cjs` 通过
- `node src/test-cockpit162.cjs` 通过
- `node src/test-native172.cjs` 通过
- `node src/test-home212.cjs` 通过
- `node src/test-candy-float318.cjs` 通过
- `node src/test-candy-green-line.cjs` 通过
- `python3 src/check-requests.py` 通过
- `python3 scripts/knowledge.py --check` 通过

## 性能

本轮改导航、队伍页卡片和倒计时展示，没有减少样本或跳过校验。未宣称整机降 20%。高科技分组只在打开时挂载规划器。卡片刷新沿用原 1200 ms 周期。

## 未验

- 安卓实机、正式签名
- 仓库外 `save-real.json` 未提供
- 真实账号下的首领胜率与外出换人
- 本候选包尚未合入 main，不能当成线上正式版
- 主人手机/分屏实机截图中的队伍页错位，需装上本候选后再看一次

## 包

- Chrome `pcplanner-chrome.zip` SHA-256 `1c36060756272df71c3b1757584a56df8213c7c7baf71e7feda7feae01d2c28a`
- Firefox Nightly `pcplanner-firefox-android-nightly.xpi` SHA-256 `1c36060756272df71c3b1757584a56df8213c7c7baf71e7feda7feae01d2c28a`
- 候选包尚未合入 main，不能当成线上正式版
