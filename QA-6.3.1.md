# QA-6.3.1 · VX631 · 地下 12 主题 36 只零重复专属首发 + 第 2/3 替补队与前 15 名替补池

- **版本**：`6.3.1`（基线 `5ae85fb` / `6.3.0`，时间 2026-12-28 02:47 北京时间 UTC+8）
- **合规核验**：`gachamon-save-v1` 严格只读，零新增自动挂机，零私人数据入仓。

## 改动摘要
1. **VX631A · 36 只互不重复 12 区总阵容 + 3 队梯队 + 前 15 名替补池**（`scripts/precompute-endgame565.cjs`、`chrome/data/endgame565.json`、`tests/vx631-ug-36-disjoint-bench.test.cjs` 及同步 `vx621`/`vx630` 测试）：
   - 按 `0.6.35` 引擎与普通/异色、本体/Mega 严格分开原则，联合优化分配 12 主题共 **36 只零重复专属首发**（开放档 12 区合计 `4,266.3` 层，全 Mega 档 `4,279.5` 层；全部计入终极核心，313 条全局口味保持不变）。
   - 每区附 3 支同图互不重复梯队（第 1/2/3 队共 9 只不同个体，覆盖同区连出）与 15 名强力替补池（共 180 替补位）。
2. **VX631B · 终极培养与地下页总名单与替补展示**（`chrome/endgame-view565.js`、`chrome/app.js`、`chrome/style.css`、`tests/vx631-ug-bench-ui.test.cjs`）：
   - 终极培养地下页顶栏显示 36 只不撞车主力毕业进度与可展开总名单；每区卡片显示预计层数、3 只专属首发、可展开的第 2/3 替补队和前 15 名替补（首次展开惰性渲染）。
   - 地下页分区模拟同步展示 36 只不撞车总阵容入口与本区替补池。

## 实测验证结果
- `node scripts/classic-build.cjs` + `node scripts/verify-release.cjs`：`Classic release 6.3.1 verified bdaca0a92a49 c7323bed20d6 0beac45c5704`（`107` 文件）。
- `node scripts/audit-official569.cjs --bundle dist/public-0635b-app.js --check`：`species=910/910 typeChart=324/324 moves=437 rules=20 drift=0`。
- 专项与压测全绿：`vx631-ug-36-disjoint-bench`（`precompute --check` `6.87s`）、`vx631-ug-bench-ui`（双浏览器 320/390/820/1280px 0 溢出 0 报错）、`vx630-ug-12-graduation`、`vx630-plain-chinese`、`vx621-endgame-12ug`、`vx610-endgame-mega`、`endgame565`、`vx600-soak-cdp`（`4577ms`）。
- 主门禁全绿：`qa-domain569`（**27/27**）、`qa-ui443`（**20/20**）、双轮 `qa-core441`（**36/36 × 2**）与 `knowledge.py --check`。

## 未测边界
- 尚缺安卓手机 / iPad 真机实服验收与 Firefox AMO 正式签名确认；跨图联合分配基于候选筛选与跨图交换启发式，未证明数学上的全局穷举最优。
