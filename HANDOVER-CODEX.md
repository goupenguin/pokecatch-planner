# Codex 交接 · 3.0.17 培养榜排除五阶满口味

**先读 [UI-NATIVE-RULES.md](UI-NATIVE-RULES.md)。** 日常动作优先做进游戏原生画面。

## 基线

- 正式版 main 仍是 `3.0.16` / `a3a769c`。本轮 3.0.17 包装在功能分支 `cursor/cultivation-rank5-taste-221d`，合并进 main 之前不要把分支包当成线上正式版。
- 资讯入口：远端 `handoff/discord-intel:DISCORD-HANDOFF.md`。本轮已读。TRADE027、COMBAT292-HP、XP291-292 等旧编号不在本轮重做。
- 开放 PR #4 是离线首领捕获研究，不要和本培养过滤绑在一起发。

## 本轮规则

已经 5 阶、推荐口味喂满、并且 100 级的宝可梦，不再进入培养推荐排行。

- 5 阶：存档 `rank` → 快照 `r`，`r >= 5`
- 满口味：`taste.up[推荐项] >= taste.rules.MAX`（25）。推荐项优先 `taste.by[id].up`，否则按种族值取物攻或特攻。未揭晓不算满。
- 仍保留：5 阶但口味未满；未满 5 阶即使口味已满；5 阶满口味但未到 100 级。
- 不改：糖厂/塔/地下/团战等出战配队、毕业参考队、今日看板队伍。

入口：`src/calc.js` 的 `PCC.cultivationRankSkip`。培养榜、先培养谁、工厂培养候选、原生先练谁共用这一判断。

另：3.0.16 把 `stampEggServer316` 写在读档函数看不见的内层作用域，Firefox 安装后读档报错。本轮已提升到 `undergroundSnap106` 旁。

## 已跑测试

- `node src/test-train317.cjs` 通过
- 相关培养/糖厂/原生/首页回归见 QA-3.0.17.md

未跑：安卓实机、正式签名、`scripts/release.py --save`（仓库外存档未提供）。

## Codex 接续顺序

1. 复读最新 main、开放 PR、side `[ready]`，以及远端资讯交接。
2. 手机实机看培养榜、先培养谁、糖厂/塔/方块先练谁，确认满培养成员不再占推荐位，但仍能出现在出战队伍里。
3. 通过后再合入 main 并按发布流程同步线上包。未合入前不要把本分支写成正式版。
