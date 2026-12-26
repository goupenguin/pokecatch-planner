# QA-4.2.3 · VX569（地下免掀窗自动四区好友合排、手动单槽同源直通、关窗竞态修复与 `synthGrid` 冷态减算 33.4%）

- **版本**：`4.2.3`（基线 `4.2.2` / `1c692d7`，资讯交接 `origin/handoff/discord-intel:DISCORD-HANDOFF.md` `6ec2df3`）
- **安装包 SHA-256**：
  - `pcplanner-chrome.zip`（`4,298,202` B，100 文件）：`7205ee5fbb109af6d679d45a5106e3a37cce12c1f937203e8d09bf845e20c2a4`
  - `pcplanner-firefox-android-nightly.xpi`（`4,298,361` B，100 文件）：`cde5d4b47e10e4376d3ffc41719ffa3623354532a76d2766fe3c09fc79c89b9d`
  - `pcplanner.user.js`：`4c69d54368e1cfa7f4c819695fe768040c2375831d63efa717977ad0ccf91a10`

## 1. 功能与机制改动验收

1. **地下通道免掀窗自动四区好友预合排与 `memo507` 零重算直通派队（`#27`、`#32`、`#62`）**：
   - `chrome/game.js`：在 `4.2.2` 地下同源显示（`ugUnified568` / `dayReserved568`）及推币机算回币、更新 Banner 细化基线上，新增只读内存模式预合排 `previewUnified568`（Firefox Android / 油猴直读 `Cloud.friends`，0 次开窗、0 次点击、0 持久化隐私写入）：路线计算完成后 350ms 空闲自动运行与 `batchTurbo566` 完全相同的 `compareLend440(auto472+joint535)` + `PCP.jointLoans535` 求解，实时将 `[data-ug-teams]` 列表与各槽 `[data-pcp-ug-plan]` 卡片升级为含好友最终四区阵容，并按完全一致的 `friendKey507` 写入 `memo507`。
   - 随后点「配好 N 队」/「一键配队并派出」时，`batchTurbo566` **100% 命中 `memo507`（0 次额外 Worker 求解）**且派出的 4 队与推荐列表 1:1 逐格一致；若期间好友撤回借宠，`batchTurbo566` 实时复核 `Cloud.friends` 自动重算或安全中止。
   - Chrome 隔离环境（`Cloud === undefined`）保持「纯自有底稿」提示，点批量配队后通过 `publishUnified568` + `core565` 匹配同步展示最终含好友四区队，取消派出后自动保持同源显示。
2. **手动单开槽位同源直通 + 剩 1 槽极速内存合排 + `0.6.332` 关窗竞态修复**：
   - `chrome/game.js`：`friendLane472` 与 `solveLend440` 直接复用已算好的 `ugUnified568`（0 额外 Worker、手动开槽与四区批量 100% 同队）；未预合排或改起始层回退时，`friendLane472` 与 `solve161` 均自动避开其他待派槽位在 `ugday` 中的主力，杜绝抢怪。
   - 剩 1 个空闲槽位时在内存模式同样走 `batchTurbo566` 免掀窗直读与 `memo507` 复用。
   - 修复 `0.6.332` 关闭最后一个选队框后 `[data-ug-go]:enabled` 1 帧未落稳导致的误报「X 号位的队伍、层数或出发按钮已变化」（`batch8` 在 `check8(job, true)` 前增加零开销就绪等待）。
3. **地下合排核心引擎减算（`chrome/calc.js` + `chrome/compute.js`）**：
   - `chrome/calc.js`：修复 `C.ugSupports(b, id)` 此前为布尔判定对盒子内 400+ 非预置形态无谓调用 `grid(b, id)` 触发全量花费表合成的瓶颈（O(1) 判定，`744.1 → 0.7 ms`）；重构 `synthBiome562` / `synthGrid562` 为数值属性相克矩阵（`Float64Array`）+ 招式 Pareto 支配剪枝 + 攻方跨生态招式缓存。
   - `chrome/compute.js`：`compareLend440(auto472)` 增加按属性签名的 `simMemo568`（跨不同友情加成复用来同配置模拟）、快速收益表 `payMemo568`、复用 `pool24.slice(0, 3)` 与单趟线性 `rebuildSeeds` 扫描（`small` 模式保留原顺序敏感行为）。

## 2. 性能与减算 A/B 对照（基线：`4.2.2` / `1c692d7`）

| 基准项 | 旧值（`4.2.2`） | 新值（`4.2.3`） | 比率 / 变化 | 说明 |
|---|---:|---:|---:|---|
| 4 槽冷态 `compareLend440(auto472+joint535)`（600 怪＋24 好友多档加成，全新 VM 交替 5 轮中位） | `1349.0 ms` | **`898.5 ms`** | **`66.6%`（-33.4%）** | `ugStats.calls` `660 → 321`（**`48.6%`**），总收益校验和 `1.4942 === 1.4942`（0 精度差） |
| MEM 模式预合排后点「配好 4 队」额外 Worker 求解次数（Chromium / Firefox `ug-unify568`） | `2` 次 Worker 求解 | **`0` 次额外求解** | **`0%`（-100% 求解开销）** | 100% 命中 `memo507`，点击至就绪仅剩 DOM 填格耗时（Chromium `1262 ms` / Firefox `1802 ms`） |

## 3. 回归验证结果

- `node tests/vx568.ui.cjs chromium` + `firefox`：**PASS**（保留 4.2.2 推币机算回币、更新 Banner 细化与地下同源校验）
- `node tests/ug-unify568.ui.cjs`（Chromium + Firefox，5 场景 × 双端）：**10/10 PASS**（4 槽手动开槽同源、0 额外 Worker 直通、换层 `solve161` 不抢主力、Chrome 隔离取消后同步、1 槽极速合排、预合排后好友撤回守卫）
- `node tests/ug-turbo566.ui.cjs`（Chromium + Firefox）：**22/22 PASS**
- `node scripts/qa-core441.cjs` 两轮核心回归：**Round 1 36/36 PASS · Round 2 36/36 PASS**
- 专项回归：`tests/ug472.test.cjs`、`tests/lend440.test.cjs`、`tests/regret562.official.cjs`（6/6）、`tests/update431.test.cjs`（6/6）、`tests/under440.ui.cjs`（390/820px）、`tests/slim563.test.cjs`、`tests/endgame565.test.cjs`、`tests/ff-worker567.test.cjs` 全绿
- 打包与校验：`node scripts/build.cjs` + `node scripts/verify-release.cjs` + `python scripts/knowledge.py --check` 全绿

## 4. 明确未完成项与合规边界披露

1. **真实设备与线上实服待测**：安卓真机长挂耗电、Firefox Android Nightly 真机实服免掀窗预合排与好友跨端实时撤回、AMO 正式签名仍待真机实测确认。
2. **合规边界**：未新增自动挂机、未绕过服务端校验、好友数据仅在页面内存只读处理且不落盘不外泄。
