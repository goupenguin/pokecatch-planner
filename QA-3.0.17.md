# 3.0.17 · 培养榜排除五阶满口味

基线 main `a3a769c` / 3.0.16。功能分支 `cursor/cultivation-rank5-taste-221d`。资讯交接仍是 `handoff/discord-intel` 的 `DISCORD-HANDOFF.md`，本轮未把该分支合入。开工时已读远端交接；TRADE / 战斗 HP / 经验公式等旧编号不在本轮重做。开放 PR #4 是首领捕获研究，不是本轮发布候选。

## 口径

- 5 阶：存档字段 `rank`，规划器快照字段 `r`，读取时夹到 0–5。判定为 `r >= 5`。
- 满口味：推荐口味取 `taste.by[物种].up`；没有攻略条目时，按种族值较高的物攻或特攻回退。点数取快照 `taste.up[推荐项]`，上限 `taste.rules.MAX`（25）。未揭晓口味不算满。
- 培养推荐排除：`r >= 5` 且满口味且 `l >= 100`。5 阶未满口味、未满 5 阶、以及 5 阶满口味但未到 100 级仍保留，因为还要喂糖、升阶或练级。
- 出战配队、毕业参考队、今日看板队伍不排除满培养成员。

## 已改

- 共用判断：`src/calc.js` 的 `tastePlus` / `tasteCap` / `rank5MaxTaste` / `cultivationRankSkip`。
- 培养榜、先培养谁、工厂七日培养候选、工厂优先培养、塔名单试算、糖厂/塔/方块/地下原生「先练谁」。
- 空榜提示改为说明满培养成员已从培养推荐中拿掉。
- 顺带把 3.0.16 的 `stampEggServer316` 提升到读档作用域。原先函数声明落在后面的内层块里，Firefox 安装包读档会报未定义，规划面板打不开。

## 测试

- `node src/test-train317.cjs` 通过
- `node src/test-training-scores.cjs` 通过
- `node src/test-gain170.cjs` 通过
- `node src/test-native172.cjs` 通过
- `node src/test-care95.cjs` 通过
- `node src/test-gates140.cjs` 通过
- `node src/test-ui316.cjs` 通过
- `node src/test-home212.cjs` 通过
- `node src/test-pages185.cjs` 通过
- `node src/test-wave7-training.cjs` 通过
- `node src/test-egg316.cjs` 通过
- `node src/verify-firefox201.cjs` 通过
- `node src/test-phone-064.cjs` 通过
- `node --check` 通过
- 全仓 `src/test-*.cjs`（不含 phone）265 通过、67 失败。抽查 `test-candy108` / `test-native300` / `test-unify2113` / `test-rotation150` / `test-nav2111` 在 3.0.16 基线同样失败。

## 性能

对照 3.0.16 解包目录，乘客检查与首页/收益页构建未达到 20% 减算。三轮复测乘客 100 人比率约 0.70–0.99，721 人约 0.74–1.02；首页比率约 0.90–1.17。本改动不走这两条热路径，波动大于收益。下轮仍按乘客缓存和首页重绘查。

## 未验

- 安卓实机、正式签名
- 仓库外 `save-real.json` 未提供，`scripts/release.py` 的存档哈希核对未跑
- 全历史回归仍有缺 `src-live`、缺真实存档、旧导航断言和日期相关用例失败，与 3.0.16 相同，未冒充全过

## 包

- Chrome `pcplanner-chrome.zip` SHA-256 `45b5fe4d8bb2a0975b44dde338fce733ccf0c6b5352e544c77d6c9e5c6564c34`
- Firefox Nightly `pcplanner-firefox-android-nightly.xpi` SHA-256 `0a5817ba6876c30535973ae0dbce6cd8086633d5b456b5a1662a52bff0a8cf63`
- 候选包尚未合入 main，不能当成线上正式版
