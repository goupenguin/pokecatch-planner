# 3.0.16 · 原生日常提示与孵蛋闪光口径

基线 main `bf34d82` / 3.0.15。功能分支 `cursor/planner-ui-puzzles-2f0a`。资讯交接仍是 `handoff/discord-intel` 的 `DISCORD-HANDOFF.md`，本轮未把该分支合入。

## 已改

- 刺刺耳皮丘形态仍按本地 `roll('egg', k, 2) < 0.01` 提示。寄放条件写成一句：产蛋前培育屋只放皮卡丘或雷丘加一只百变怪（放皮丘不行，混养可能被抢号），期间别领奖励蛋占掉蛋序。
- 本地闪光、闪光刺刺耳和靛莓果预测标明仅单机/离线。`eggServer === true` 时不再显示本地闪光蛋预测，改为待孵化结算。
- 原生注入块改用游戏 `--panel` `--line` `--text` `--radius` 等变量。谜题卡、选队浮层、饲育屋、糖厂/塔/团战卡片对齐官方配色。
- 规则写入 `UI-NATIVE-RULES.md`，并挂在 `HANDOVER-CODEX.md` 顶部。

## 测试

- `node src/test-pichu165.cjs` 通过
- `node src/test-spiky183.cjs` 通过
- `node src/test-egg316.cjs` 通过
- `node src/test-egg308.cjs` 通过
- `node src/test-egg305.cjs` 通过
- `node src/test-eggs171.cjs` 通过
- `node src/test-reuse166.cjs` 通过
- `node src/test-ui316.cjs` 通过
- `node src/test-wait311.cjs` 通过
- `node src/test-wait312.cjs` 通过
- `node src/test-pages185.cjs` 通过
- `node src/test-home212.cjs` 通过

## 未验

- 安卓实机、正式签名、真实联网账号孵化结算
- 仓库外 `save-real.json` 未提供，发版脚本的存档哈希核对未跑
- 全历史回归与整机 20% 减算未在本轮重跑
- 官网公开包 `app.34dfb8a4eb.js` 的 `CONFIG.SOLO` 为 true 时，`Cloud.eggServer` 为 false，本地闪光仍适用；规划器按运行时 `eggServer` 切换口径

## 包

- Chrome `pcplanner-chrome.zip` SHA-256 `dcdaf639cda09c18b47125edf93e43914cde7187eab4af8d7c95122d34c8e11c`
- Firefox Nightly `pcplanner-firefox-android-nightly.xpi` SHA-256 `17dce64b658549631e2255bece7598800a375b0f7369cae0e241238ed2276377`
