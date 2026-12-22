# 3.0.18 · 智能浮动糖线与界面收起说明

基线 main `1b808f5` / 3.0.17。功能分支 `cursor/smart-candy-float-ui-20d8`。资讯交接仍是 `handoff/discord-intel` 的 `DISCORD-HANDOFF.md`，本轮未把该分支合入。开工时已读远端交接；TRADE / 战斗 HP / 经验公式等旧编号不在本轮重做。开放 PR #4 是首领捕获研究，不是本轮发布候选。

## 口径

- 智能糖线不再固定比黄线低 2 或 3 级。各阶起喂等级按神奇糖果与经验糖库存连续浮动。
- 经验糖按当前地区的特大 / XL / M / S 实际经验加权。神奇糖果按该阶黄线到 100 级的平均每级经验折算。
- 神奇糖果相对经验糖偏多时，起喂等级下移，提早用糖。两边接近时靠近黄线。神奇糖果偏少时上移靠近红线。
- 神奇糖果为 0 时，起喂等级不低于红线，也不低于当前经验糖能从该级补到 100 级的最低等级。
- 只有神奇糖果、没有经验糖时，起喂等级不低于 `100 - 神奇糖果数`。
- 待喂只数增多时，下移幅度收窄。
- 界面只显示各阶起喂等级、库存和喂法，不写糖线为什么浮动。

样例库存：神奇糖果 92、特大 27、XL 20、M 2、S 0。单只待喂时各阶起喂等级为 91 / 83 / 76 / 69 / 62 / 54。对照黄线 98 / 91 / 85 / 79 / 73 / 67。

## 已改

- `src/calc.js`：`smartCandyLines` 与 `candyPlan` 智能模式。
- 糖线卡片、队伍练级、HUD 队伍估时、挂机选图、皮丘、方块禁用、培养空结果、地下分队、塔/方块原生培养卡：结论留在外面，说明默认收起或删短。

## 测试

- `node src/test-candy-float318.cjs` 通过
- `node src/test-candy-green-line.cjs` 通过
- `node src/test-inputs-059.cjs` 通过
- `node src/test-pichu165.cjs` 通过
- `node src/test-farm160.cjs` 通过
- `node src/test-ui316.cjs` 通过
- `node src/test-pages185.cjs` 通过
- `node src/test-cockpit162.cjs` 通过
- `node src/test-home212.cjs` 通过
- `node src/test-native172.cjs` 通过
- `node src/test-phone-064.cjs` 通过
- `node --check` 通过
- 360 宽合成页：培养路线糖线卡片、收益页、饲育屋页通过
- `python3 src/check-requests.py` 通过
- `python3 src/verify-release.py` 通过
- `python3 scripts/knowledge.py --check` 通过

历史缺口仍在：`test-candy108` 缺 `gradToggle`，`test-wave2-candy` 缺仓库外存档，`test-reset185` 本轮未作为本改动回归通过项。

## 性能

同输入 80 只、200 次 `candyPlan` 中位：3.0.17 约 36.4 ms，本轮约 35.8–49 ms，受浮动后可喂名单变化影响，未宣称整机降 20%。缓存命中路径仍复用同一份计划。糖线结果按库存与待喂数量缓存。

## 未验

- 安卓实机、正式签名
- 仓库外 `save-real.json` 未提供，`scripts/release.py` 的存档哈希核对未跑
- 全历史回归仍有缺 `src-live`、缺真实存档、旧导航断言和日期相关用例失败
- 本候选包尚未合入 main，不能当成线上正式版

## 包

- Chrome `pcplanner-chrome.zip` SHA-256 `d4b197d2d70020228781cde8b06bfbf72c8c90c751b5dba125d1d67417bc852e`
- Firefox Nightly `pcplanner-firefox-android-nightly.xpi` SHA-256 `c1b8e916df15a4f62126d458dcba17d5e809cca6357bd2dc1047afc58775135c`
- 候选包尚未合入 main，不能当成线上正式版
