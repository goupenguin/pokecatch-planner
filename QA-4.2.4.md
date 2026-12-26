# QA 4.2.4 · VX570 地下战斗与排班引擎无损减算

- **版本**：`4.2.4`
- **基线**：`01d0ee3`（`4.2.3`）
- **资讯核对**：`origin/handoff/discord-intel` (`6ec2df3`，与 `4.2.1`–`4.2.3` 一致，无新增未适配项)
- **三端构建与 SHA-256**：
  - Chrome (`pcplanner-chrome.zip`, 100 files, `4,302,025` B): `2882b5bf21638341a3b3654a600c5168383cdf468257b9aa4e9305ea866e9b90`
  - Firefox Android Nightly (`pcplanner-firefox-android-nightly.xpi`, 100 files, `4,302,185` B): `6dedb5b95df6f62c82318b94b493a873489cecdb656a8ab39f3fdd10ed539303`
  - Userscript (`pcplanner.user.js`): `66f6ec890853b7e0f715697f683a1559befbfe3d3369dc296f2cceb5907b179a`

## 核心改动（100% 逐比特无损）
1. **`chrome/calc.js` — `ugOptions` 招式精确 Pareto 支配剪枝（`options` / `optionsMax` / `lethal` / `lethalMax`）**：
   - 在严格保留学习序平手规则、等级解锁边界、`firstAttack`/`firstLearn`（挣扎/无招回退）及 `acc===100 && mhKind`（`instant210` 标记）的前提下，剪除在任何能力比下均不可能胜出的被支配招式；当 `att.lv >= maxLv`（涵盖全部 100 级与绝大部分 70–99 级个体）时走 2–5 招极简 `optionsMax` / `lethalMax`。
2. **`chrome/calc.js` — `ugFinisher` 常驻缓存与 `l0` 热路径直判**：
   - 移除 `once = first || att.lv < 100 || def.lv < 100` 缓存旁路，首次调用即生成并缓存 `side.l0` / `side.lethal[idx]` 递增阈值链，战中对 `idx===0 && hp > l0.max` 零函数调用直跳。
3. **`chrome/calc.js` — 全局对手池 `foePool570` + `ally` 密集类型数组缓存 + `fightStat3` 单态零闭包内核**：
   - 将原本按 `(b, limit, start, seed)` 重复重建的 `foes` / `scores` / `pairs` / `instant` 统一到 `foePool570` 与 interned ally（`allies176` 上限 `48 → 512`，密集 `Float64Array`/`Uint8Array` + `Map`，重置时同步清理 `ugLastTeam` 避免索引错位），跨生态、跨起始层、跨 `seed=5/7/41` 及 `ugJointUps`/`ugTrainOne`/`ugZoneExcl` 全程共享。
   - 新增单态零闭包纯寄存器 `fightStat3` 专跑统计 3 人战（`!fixed && !growing && K===3`），内联 Mulberry32、展开 3 槽洗牌与选人、内联 `l0`/`main` 检查；同时支持 `engUgMemo` 较小 `N` 带 `metaOut`（`seconds`/`steps`/`koFloor`）零重算前缀命中、`planFastExtend` 预估容量零扩表与 `plans`/`depthSamples`/`sharedCosts176` 防颠簸扩容。
4. **`chrome/compute.js` — `ugRoute` 规范队伍键（`teamKey570`）**：
   - `score()` 与非成长 `scoreExact()` 按 3 只 UID 排序生成 `memo`/`exactMemo` 键，消除同队不同排列的重复评估。

## 性能实测（P-core 0 固定亲和、同输入交替 A/B 对比 `4.2.3` vs `4.2.4`）
输入：600 只 70–100 级混合怪、4 槽、目标 `legend`、同种子/同精度/同样本数，**全项输出逐字段 `exactEqual: true`**。

| 场景（5 轮交替 / 3 轮冷热连测） | `4.2.3` 中位 | `4.2.4` 中位 | 比率 (`新/旧`) | 减幅 | 精度差 |
|---|---:|---:|---:|---:|---|
| `ugdayFull` 冷启动（墙钟） | `3833.1 ms` | **`2560.0 ms`** | **`66.8%`** | **`-33.2%`** | `0`（逐比特一致） |
| `ugdayFull` 冷启动（CPU） | `3641.0 ms` | **`2499.0 ms`** | **`68.6%`** | **`-31.4%`** | `0`（逐比特一致） |
| `ugdayRoute` 路线初算（墙钟） | `2717.3 ms` | **`1948.4 ms`** | **`71.7%`** | **`-28.3%`** | `0`（逐比特一致） |
| `ugdayRoute` 路线初算（CPU） | `2624.0 ms` | **`1890.0 ms`** | **`72.0%`** | **`-28.0%`** | `0`（逐比特一致） |
| `ugday` 热接续（`routeOnly → full` 增量 CPU） | `1297.0 ms` | **`827.0 ms`** | **`63.8%`** | **`-36.2%`** | `0`（逐比特一致） |
| `ugday` 重复打开（同档复算 CPU） | `0.0 ms` | **`0.0 ms`** | 缓存直出 | — | `0`（逐比特一致） |
| `ugPicker` 4 槽自有 + 24 好友（CPU） | `484.0 ms` | **`422.0 ms`** | **`87.2%`** | **`-12.8%`** | `0`（逐比特一致） |
| `heat515` 4× CPU 390px（team / ug / casino） | `268 / 291 / 455 ms` | `288 / 270 / 400 ms` | `p95: 18/19/18 ms` | 地下/游戏城下降 | 0 报错 |

## 回归测试结果
- `node tests/ug-perf570.test.cjs`：5/5 通过（前缀 `metaOut` 零重算命中、排列不变性、百变怪/多段/低级挣扎/禁招边界、`ugFixed252` 与 `ugXp123` 成长路径、跨区跨起始层冷热一致性）。
- `node tests/lend440.test.cjs`、`tests/ug472.test.cjs`、`tests/forecast558.test.cjs`、`tests/update431.test.cjs`：全部通过。
- `node tests/regret562.official.cjs`（6/6）、`node tests/towercf566.official.cjs`（3/3）：全部通过。
- 双浏览器 UI 回归（Chromium + Firefox）：`tests/vx568.ui.cjs`、`tests/ug-unify568.ui.cjs`（10/10）、`tests/ug-turbo566.ui.cjs`（22/22）、`tests/heat515.ui.cjs`：全部通过。
- 核心交叉回归 `node scripts/qa-core441.cjs`：两轮全绿（**Round 1: 36/36**、**Round 2: 36/36**）。
- 发布核验：`node scripts/classic-build.cjs` + `python scripts/classic-pack.py` + `node scripts/verify-release.cjs` + `python scripts/knowledge.py --check` 全部通过。

## 明确未验项与说明
- 未新增任何自动挂机行为，保持存档只读、零隐私外泄与全部野闪/切号/撤回守卫。
- 安卓真机长挂整机耗电、Firefox Android Nightly 真机实服复测与 AMO 正式签名仍待真机/线上条件确认。
