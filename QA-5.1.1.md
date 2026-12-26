# QA-5.1.1（VX573 · 首领/精英/超级团战战斗求解器无损减算 38%）

- **版本**：`5.1.1`（`VX573`）
- **基线**：`7ca8f8e`（`5.1.0`），资讯交接 `origin/handoff/discord-intel` `6ec2df3`（只读核对无新缺口）
- **改动范围**：`chrome/calc.js`、`chrome/app.js`、`chrome/manifest.json`、`manifests/firefox-classic.json`、`firefox-version.json`、`tests/boss-perf571.test.cjs` 及三端包/文档

## 1. 核心无损减算改动（`chrome/calc.js`）
1. **`bossOptions571` 招式精确 Pareto 支配剪枝 + `engSpecFromOpt571`**：
   - 在严格保留学习序平手、`firstAttack`/`firstLearn` 挣扎/无招回退与左结合 IEEE-754 乘法顺序下缓存 `options`/`optionsMax` 与 `lethal`/`lethalMax`（上限 8,192，`resetBossCaches()` 清空），服务首领、精英、团战与联盟（`engBestMove`、`engLethalMoves`、`storyPairSpec`）。
2. **`accCutoffU32_571` 整数命中阈值**：
   - 在 `engMoveSpec` 与 `engSpecFromOpt571` 预计算 `accU32`（`acc >= 100` 直接 1 条整数指令步进 `cursor`，`acc === 0` 返回 `0` 精确对齐 `(0 / 2^32)*100 > 0 === false`，其余精确边界对齐 `u32 > accU32`）。
3. **`compileAlly` `PACKED_ELEMENTS` 紧凑懒编译 + `bossModeCfg` `unitAura` 缓存**：
   - 初始化 9 槽打包数组消除 V8 `HOLEY_ELEMENTS` 空洞检查，热路径仅即时编译 `aBest[0]`/`bBest[0]`/`bCnt[0]`（及有固定爆发时的 `bBst[0]`），异常状态槽 `1..8` 按需懒算；暴露 `lMax` 与 `lethalHit` 支持 0 调用斩杀快判；`bossModeCfg` 对 `unitAura != null` 启用缓存、`engUnitOf` 复用模块级 `stBest571`。
4. **`bossBurstMoves571` + `buildBossBurstPool` 两级精确支配剪枝**：
   - 预剪同属性同分类被完全支配的爆发招式（零浮点容差，纯整数 `pow`/`acc` 支配），再按 `4*K` 队内评分分量支配收缩 `burstPool`。
5. **紧凑零闭包 `bossRunTrials571` + 冷路径拆分 + `bossSubCkpt571` 小样本检查点命中**：
   - 将爆发（`bossDoBurst571`）、并列/麻痹排序（`bossBuildQueue571`）、多段（`bossRollMulti571`）与冷路径随机（`bossU32_571`）剥离出热循环，使主循环字节码紧凑不溢出寄存器、消除重复 TurboFan 去优化重编；支持 `N ∈ {64, 96, 160, 192, 200, 320, 400, 800}` 从已完成更大 `N` 的精确检查点 0 重算命中（带伤害统计 `7353323`/`9713291` 自动跳过以保 `damage` 完整）。

## 2. 同输入性能对照（P-core 0 固定亲和，5.1.0 `7ca8f8e` vs 5.1.1，交替 A/B，600 怪 + 完整 `boss.json`）
| 基准场景 | 5.1.0 墙钟 / CPU 中位 | 5.1.1 墙钟 / CPU 中位 | 比率（变化） | 逐比特一致 |
|---|---|---|---|---|
| `bossSuite`（凤王 / 精英超梦 T2 / 裂空座 T3 / 超级裂空座 / 阿尔宙斯 5 首领全算） | `1787.6 ms` / `1765.0 ms` | `1086.0 ms` / `1094.0 ms` | **`60.8%` / `62.0%`（-39.2% / -38.0%）** | `exactEqual: true` |
| `bossWarm`（凤王 + 精英超梦 + `N=160/400/160` 复查） | `979.4 ms` / `985.0 ms` | `658.2 ms` / `656.0 ms` | **`67.2%` / `66.6%`（-32.8% / -33.4%）** | `exactEqual: true` |
| `raid4000`（4 首领 × 3 队 × 4,000 场含伤害统计 = 48,000 场） | `432.6 ms` / `436.0 ms` | `360.1 ms` / `328.0 ms` | **`83.2%` / `75.2%`（-16.8% / -24.8%）** | `exactEqual: true` |
| `bossSubHit`（`N=2000 → 800/400/160/64` 检查点命中） | `438.6 ms` / `438.0 ms` | `296.1 ms` / `297.0 ms` | **`67.5%` / `67.8%`（-32.5% / -32.2%）** | `exactEqual: true` |
| `ugdayFull`（地下 600 怪 4 槽对照） | `2211.5 ms` / `2187.0 ms` | `2242.9 ms` / `2235.0 ms` | `101.4%` / `102.2%`（噪声内） | `exactEqual: true` |

## 3. 验收与回归结果
- `node tests/boss-perf571.test.cjs`：**6/6 通过**（覆盖全量招式 `accU32` 边界含 `acc=0/100`/挣扎、`N=2000→64/160/400/800` 零重算检查点、6v1 队序置换与超级团战伤害重映射、精英阶/天气/昼夜缓存隔离、百变怪/多段/三重攻击/达克莱伊/1级鲤鱼王/禁招/同速排序/早剪与 `raidPrefix440` 前缀续跑）。
- 引擎与官方对齐单测全部通过：`ug-perf570`（5/5）、`vx569`（5/5）、`vx570-overhaul`（7/7）、`raidboss440`、`bossdata441`、`moves440`、`league541`（6/6）、`league507`、`regret562.official`（6/6）、`towercf566.official`（3/3）。
- `node scripts/qa-domain569.cjs`：**12 领域 27/27 全部通过**（39.2s）。
- Chromium + Firefox 双浏览器 UI 回归全部通过：`vx568.ui.cjs`、`vx569.ui.cjs`、`vx570-overhaul.ui.cjs`、`ug-unify568.ui.cjs`（10/10）、`ug-turbo566.ui.cjs`（22/22）、`heat515.ui.cjs`。
- 核心回归 `node scripts/qa-core441.cjs`：**连续两轮 36/36 全部通过**（第 2 轮 `8888ms`）。
- 打包与校验：`classic-build.cjs` + `classic-pack.py` + `verify-release.cjs` + `update431.test.cjs` + `knowledge.py --check` 全绿。

## 4. 三端正式包 SHA-256（5.1.1）
- `pcplanner-chrome.zip`：`25fbe2824680739ef9b0281b0da221b163d89ef61071dc863550d8e2af2e14fd`（3,943,300 bytes）
- `pcplanner-firefox-android-nightly.xpi`：`147e617c96a06b9ec6972cdb9086fcf187dad26a073747beef12d1827fe592aa`（3,943,456 bytes）
- `pcplanner.user.js`：`7bae290e4eda753b8eb79227291d6151046e5e32566250b57e26affdf88670f5`（7,881,979 bytes）

## 5. 明确未测项与合规说明
- 未新增任何自动挂机/自动化行为，存档严格只读，零隐私泄漏。
- 安卓/iPad 实机长挂耗电与发热、Firefox Android Nightly 实机安装与 AMO 正式签名仍需真机实测，未冒充已测。
