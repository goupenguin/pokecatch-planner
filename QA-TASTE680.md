# TASTE680 · 彩虹糖减速度与双攻路线按玩法试算、保留已抽减速口味与减算优化

北京时间 2026-12-29。基线 6.5.36（`57fe3249`），核对远端最新资讯交接 `37dbca23`（官方 0.6.354 无新版本，未合并资讯分支）。全部在本地离线环境、双浏览器（Chromium / Firefox）与合成存档上验证，未读写游戏真实存档或请求线上服务器。

## 改动范围与机制依据

- **单串抽卡同时计算双攻与减速度路线**（`chrome/calc.js`、`chrome/core.js`）：`C.tasteRoute` 复用同一套 `fixedRoll` 抽取流一次计算主推荐与各备选路线（纯物攻/特攻给 2 组：减另一攻 / 减速度；双攻型如原始固拉多给 4 组：↑物攻↓特攻、↑物攻↓速度、↑特攻↓物攻、↑特攻↓速度），并按现有彩虹糖与单色方块库存逐项标出成本，不再为不同路线重启计数器。
- **保留已抽到减速度或已喂满口味**（`chrome/core.js`、`chrome/endgame-view565.js`、`chrome/graduation403.js`）：`careDefault`、`analyzeMon` 与 `graduation403.target` 在个体已持有 `↓速度`（且主攻不是速度）时自动保留当前减速方向，毕业缺口与推荐页不再催促重洗彩虹糖；已喂满或已投入其他主攻的个体保持既有保护逻辑。
- **五玩法按需只读试算**（`chrome/core.js`、`chrome/evtworker.js`、`chrome/app.js`、`chrome/game.js`）：在规划器「我的宝可梦 → 口味」与游戏原生彩虹糖弹窗的折叠栏内增加 `tasteCompare680`，按当前等级与阶位分别模拟喂满后在 **宝可方块、糖果工厂、对战塔、首领、地下** 的实际奖励/层数/胜率；明确标注减速 20% 可能丢先手、方块出手间隔不变及每行独立计算勿累加彩虹糖。野生路线下点「首领」自动回退至当日超级团体战首领，折起、换卡或再点按钮立即终止后台线程并清理监听。
- **减算优化**（`chrome/calc.js`、`chrome/game.js`）：`C.tasteRoute` 预建静态 `TASTE_SKIP680` 查找表并消除循环内临时口味对象与 `tUps` 重复分配；原生详情卡特训工坊与队伍页全箱扫描改为 `careTaste(..., false)`，跳过未使用的预览与多路线生成。

## 性能对照（同机 5 轮交替 A/B，1,544 只合成箱子）

同机、相同 1,544 只混合箱子与固定种子，交替执行 6.5.35 基线与本分支各 5 轮（中位数，毫秒）：

| 场景 | 6.5.35 旧值 | TASTE680 新值 | 比率 |
|---|---:|---:|---:|
| `C.tasteRoute` 全箱 1,544 只 | 23.91 ms | 15.33 ms | **64.1%（-35.9%）** |
| 队伍页全箱 `careDefault + careTaste` 扫描 | 28.42 ms | 13.68 ms | **48.1%（-51.9%）** |

## 离线验证与未测项

- **单测**：`tests/taste680.test.cjs`（4 路线双攻 / 2 路线单攻 / 保留减速跨 `careDefault`、`endgame-view565`、`graduation403` / `show=false` 快路径 / 500 个体单流与独立计算逐项全等，含 828 次库存优先两项同中）、`tests/taste440.test.cjs`（5,460 组中性选招）、`tests/taste430.test.cjs`（3,600 次连续抽取）、`tests/taste-guard564.test.cjs`、`tests/endgame565.test.cjs` 全通过。
- **双浏览器三尺寸 UI（390×844 / 820×1180 / 1280×800）**：`tests/taste680.ui.cjs`（规划器五玩法试算与截图无遮挡无横向溢出）、`tests/taste680-native.ui.cjs`（原生彩虹糖弹窗 4 路线 + 方块与野生回退首领试算 + 已有减速保留，零存档写入、零误点原生按钮）、`tests/taste430.ui.cjs`、`tests/taste440.ui.cjs`、`tests/plan680-ui.ui.cjs` 在 Chromium 与 Firefox 全通过。
- **用户脚本与核心回归**：`tests/vx600-userscript-slim.test.cjs`（Chromium / Firefox 双端通过），`scripts/qa-core441.cjs` 两轮 36/36 全通过。
- **未测项**：安卓实体机手感与耗电、用户最新手机实时存档及线上真实对局未测。
