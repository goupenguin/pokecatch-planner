# 3.0.20 · 四页签、原生日常结论与界面缩放

基线 main `6de6590` / 3.0.19。功能分支 `cursor/native-daily-ui-2f72`。资讯交接仍是 `handoff/discord-intel` 的 `DISCORD-HANDOFF.md`，本轮未把该分支合入。开工已读远端交接；TRADE / 战斗 HP / 经验公式等旧编号不在本轮重做。开放 PR #4 是首领捕获研究，不是本轮发布候选。

## 口径

- 「高科技」只有一行四个页签：闪光狙击、配队、好友、其他。
- 配队只显示毕业最优解，不再出现首领 / 团战 / 联盟 / 毕业 / 主线内切换。主线未通关时，其他页保留主线入口。
- 培养页去掉。智能糖线并进宝可梦详情的规划·喂糖。先培养谁并进队伍页培养评分，仍排除 5 阶满口味且 100 级的成员。饲育屋倒计时和蛋留在饲育屋。巨人洞窟一拖五和最快练级留在进度页。
- 首领、团战、联盟的推荐队和模拟胜率留在对应备战画面；推荐成员外出时显示可换成员。
- 地下、糖厂、方块、对战塔、游戏城、交换、超级石继续用原有原生助手，去掉只写当前队名或「在本页」的空卡片。
- 其他页可把游戏界面按 10% 加减，范围 70%–140%，可重置。平板为左侧栏宽布局，手机为窄屏布局。游戏页不再常驻缩放浮层。游戏按视口宽度 640 / 641 切换布局，本轮改写这些宽度媒体查询和对应 `matchMedia`，不改存档。
- 原生备战画面显示规划器推荐队和模拟胜率。推荐成员外出时显示可换成员。地下、糖厂、方块、对战塔、游戏城、交换、超级石、饲育屋和巨人车头使用对应规划结果。先培养谁写进队伍页培养评分。
- 选队框按标题头像识别首领。精英传说页按区域编号映射首领。团战首页不显示首领推荐。联盟按按钮上的地区和当前档位计算。认不出首领时不套用闪电鸟。
- 旧版规划器仍从其他页打开。

## 已改

- `src/hitech319.js`：四页签、原生画面读取首领配队、地下、糖厂、方块、对战塔、游戏城、交换、超级石、饲育屋和巨人车头的规划结果，去掉游戏页常驻缩放浮层。
- `src/app.js` / `src/style.css`：四页签、配队毕业总览、其他页界面控件。
- `src/game.js`：规划·喂糖并入智能糖线。对战塔助手同时识别 `#screen-tower`。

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
- 真实游戏包 `app.34dfb8a4eb.js` 与样式 `app.55b3d82dd5.css` 已核对 `gems-root` `ug-root` `raid-root` `trade-root` `team-slots` `friends-root`，以及 640 / 641 布局分界
- `python3 src/verify-release.py` 通过
- `python3 src/check-requests.py` 通过
- `python3 scripts/knowledge.py --check` 通过
- 全仓 `src/test-*.cjs` 335 套：257 通过，78 未通过。未通过项含缺历史存档、旧两级菜单和本机已在 3.0.19 同样失败的用例，例如 `test-reset185.cjs`、`test-routes169.cjs`
- `python3 src/verify-release.py --tests` 在本机 Firefox 扩展安装步骤失败，3.0.19 同样失败

## 性能

本轮改入口、原生结论和显示缩放，没有减少样本或跳过校验。未宣称整机降 20%。高科技页仍只在打开时挂载规划器。缩放和布局只在点击或载入时改样式，沿用 1200 ms 刷新。

## 未验

- 安卓实机、正式签名
- 仓库外 `save-real.json` 未提供，`test-stage4.cjs` 未能跑
- 真实账号下的首领胜率与外出换人
- 本候选包尚未合入 main，不能当成线上正式版
- `verify-firefox201.cjs` 本机无法安装未签名扩展
- 全量 335 套未全部通过

## 包

- Chrome `pcplanner-chrome.zip` SHA-256 `155a6e107703a106f9283fd37505fd430efd42d7cb33d459682100763f95396b`
- Firefox Nightly `pcplanner-firefox-android-nightly.xpi` SHA-256 `f0f4a89f9c2ec97f735bb6c806e6a03e3fe85522c74e180a8903ce496336eb21`
- 候选包尚未合入 main，不能当成线上正式版
