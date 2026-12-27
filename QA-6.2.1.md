# QA-6.2.1 · VX621 · 终极培养 12 地下主题补齐 + 0.6.35 新构建登记 + 对战塔异色蛋异形态家族判定

- **版本**：`6.2.1`（基线 `0ff01b7` / `6.2.0` + `0.6.35` 资讯，时间 2026-12-28 01:15 北京时间 UTC+8）
- **依据官方来源**：官网线上最新脚本 `https://pokecatch-online.app/bundle/app.443c0fff1a.js`（`window.BUILD = "4683d5b759"`，本地只读存档 `dist/public-0635b-app.js`）与 `news-zh.json`（`0ff01b7`）。
- **合规核验**：`gachamon-save-v1` 严格只读，零新增自动挂机，零私人数据入仓。

## 改动摘要
1. **VX621A · 终极培养补齐 0.6.35 全部 12 个地下主题**（`scripts/precompute-endgame565.cjs`、`chrome/data/endgame565.json`、`tests/endgame565.test.cjs`、`tests/vx610-endgame-mega.test.cjs`、`tests/vx621-endgame-12ug.test.cjs`）：
   - 保留原有 6 主题参考队与全部 313 条全局口味；用 0.6.35 真引擎确定性求解新增 6 个生态（繁茂/工业/冰封/骸骨/巢穴/陨石）双档 3 人队（`已开放` 125 核心、`含全传说 Mega` 129 核心，共 92 支合法队，严格保持本体与 Mega 分离）。
   - `node scripts/precompute-endgame565.cjs --check` 实测 `4.18s`，双端 390/820/1280px 渲染 12 个地下主题 36 名队员零溢出零报错。
2. **VX621B · `#56` 构建登记与 0.6.35 对战塔异色蛋异形态家族判定**（`chrome/core.js`、`tests/vx621-tower-egg-0635.test.cjs`）：
   - `AUDITED_BUNDLES558` 增补 `'443c0fff1a'`（`0.6.35`）并同步 `auditClient558` `buildTag === '4683d5b759'`，保留 `'cd5ebdd3b7'`，未知哈希即使带已知 BUILD 标签仍安全降级。
   - `towerBase487`/`tower174` 缓存 `d.forms` 与 `d.megas` 反向映射（178 条形态/Mega），对齐官方 0.6.35 `Tower.eggList`：已拥有的南瓜精大小、花蓓蓓颜色、彩粉蝶花纹等异形态还原到原种参与家族与缺种优先判定，容量判重仍保留独立形态槽位。

## 实测验证结果
- `node scripts/classic-build.cjs` + `node scripts/verify-release.cjs`：`Classic release 6.2.1 verified 685b373117be 7427f21244de b6f707b77139`（`105` 文件）。
- `node scripts/audit-official569.cjs` 四版本全 0 漂移：`0.6.35b`（`443c0fff1a` `rules=20`）、`0.6.35`（`cd5ebdd3b7` `rules=20`）、`0.6.342`（`rules=15`）、`0.6.332`（`rules=7`）。
- 专项与压测全绿：`vx621-endgame-12ug`、`vx621-tower-egg-0635`、`vx620-ug-0635`、`vx620-ui-0635`、`vx620-game-0635`、`vx610-endgame-mega`、`vx600-soak-cdp`（常规 + `--stale-replacement` 双过）。
- 主门禁全绿：`qa-domain569`（**27/27**）、`qa-ui443`（**20/20**）、双轮 `qa-core441`（**36/36 × 2**）与 `knowledge.py --check`。

## 未测边界
- 尚缺安卓手机 / iPad 真机实服验收与 Firefox AMO 正式签名确认。
