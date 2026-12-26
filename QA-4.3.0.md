# QA 4.3.0 · VX571 大重构：三引擎去重减重 1.72 MB、推币机币钱统一终极标准、精简仅留橙/超级晶洞、Chrome 免掀窗好友桥、今日 5 项驾驶舱与实机诊断

- **版本**：`4.3.0`
- **基线**：`d97c732`（`4.2.4`，完整合入 4.2.4 地下战斗与排班引擎无损减算 31.4%）
- **资讯核对**：`origin/handoff/discord-intel` (`6ec2df3`，与 `4.2.1`–`4.2.4` 一致，无新增未适配项)
- **三端构建与 SHA-256**：
  - Chrome (`pcplanner-chrome.zip`, 103 files, `3,926,000` B, 较 4.2.4 **-376 KB / -8.7%**): `189de8d6fe91ad50ef001f36ed41d5fa366cceb1eb50a74ed5cea3b97515f7b1`
  - Firefox Android Nightly (`pcplanner-firefox-android-nightly.xpi`, 103 files, `3,926,164` B, 较 4.2.4 **-376 KB / -8.7%**): `8a6c60131b5e5b8e3f9b0e08343eff67b27eb5c19a48cc3cf8b2754ebc1e65d2`
  - Userscript (`pcplanner.user.js`, `7,813,974` B, 较 4.2.4 **-488 KB / -5.9%**): `b2877db5294761076dc4552584640eb65e5d0bb9cd28df4fccd0f5cfb8f38064`

## 核心改动
1. **三引擎公共数据彻底去重（`chrome/engine-data570.js`）**：
   - 将 `giant-engine.js`、`candy-engine.js`、`tower-engine.js` 中完全重复的 946 KB 静态数据（`POKEDEX`～`BASE_EXP`、`HABITATS`、`SCENES`、`CHAPTERS`）拆入 `chrome/engine-data570.js` 的无状态纯工厂函数（`__pcpEngineData570` / `__pcpEngineHabitats570` / `__pcpEngineScenes570` / `__pcpEngineChapters570`），每次调用独立生成对象副本、零共享可变状态。
   - 三套引擎 JS 源码总计由 `4,281,199 B` 降至 `2,560,560 B`（净减 **`1,720,639 B` / `-40.2%`**），同步更新 `bg.js`、`game.js`、`classic-user.template.js` 与全部测试加载器，经 `0.6.332` 对战塔 10/10、糖果工厂 8/8、910 形态 71,370 招式转换逐比特零差异校验。
2. **推币机币钱统一终极标准（`chrome/core.js`、`chrome/push425.js`）**：
   - 依据官方 `0.6.332` 老虎机换币数学期望（`1 币 = 2500 / 2.310625 ≈ 1,081.96 ₽`）与官方道具卖价（`SELL.RATE = 0.25`：进化道具 125k₽ ≈ 115.5 币、进化石 25k₽ ≈ 23.1 币、特大经验糖 24k₽ ≈ 22.2 币、神奇糖 5k₽ ≈ 4.6 币、橙橙果 500₽ ≈ 0.46 币），导出 `PCP.COIN_MONEY_EV570`、`PCP.SELL_PRICE570`、`PCP.pushItemEconomy570`。
   - 升级必留道具仅锁定 **橙色宝石（tier 3）与超级宝石（tier 4）** 及胡地进化石停投守卫，其余全部道具统一折算为等值代币/金币。
   - 新增默认策略 `综合最优 · 回币+道具折钱`（`value`）：台面仅剩折算 `< 3 币` 的低价杂物时自动打中线追回币，出现高价道具或橙/超级宝石时按等值权重精准打击；内置换算明细并在本场结束时弹出可关闭的一行「回执单」（`[data-receipt570]`）。
3. **地下晶洞与升级目标精简（`chrome/core.js`、`chrome/game.js`、`chrome/app.js`）**：
   - 新增 `PCP.ugVisibleGoals570`，在规划器 `#ug-resource` 与游戏原生 `[data-pcp-maximize] select` 中彻底移除低档晶洞（`geode0` 普通、`geode1` 少见、`geode2` 稀有、`direct`）及碎片化散件目标，仅保留 **🟠 橙色晶洞（`legend`）、💎 超级晶洞（`mega`）、💰 综合折钱（`value`）、🪙 金币（`money`）、🪨 阿尔宙斯石板（`plate`）、🧗 单洞冲层（`depth`）**；同步精简地下晶洞库存展示，仅统计与展示橙色与超级晶洞。
   - 顺手修复 `4.2.3` 遗留的 `chrome/game.js` `friendLane472` 中 `const previous=memo507.get(key);` 位置问题（`friend490.test.cjs` 57/57 全绿）。
4. **Chrome MV3 免掀窗好友只读桥（`chrome/bg.js`、`chrome/game.js`）**：
   - 在 `bg.js` 新增 `readFriends570`（`chrome.scripting.executeScript({ world: 'MAIN' })` 只读内存 `Cloud.friends` 借宠与友谊档，零账号/令牌/邮箱字段、零磁盘写入），接入 `cloudLiveList566` / `cloudFriendTier555` / `previewUnified568` / `batchTurbo566`（4 秒 TTL），使 Chrome 扩展与 Firefox/油猴同等享受地下 0 开窗免掀窗预合排与复核；权限不可用时无缝降级回单窗复用。
5. **规划器模块化 UI 重构、终极毕业记忆化与实机诊断（`chrome/vx570-ui.js`、`chrome/vx570-diag.js`、`chrome/endgame-view565.js`、`chrome/hud-health.js`、`chrome/style.css`）**：
   - **`PCEndgameView565.summarize` `WeakMap` 记忆化 + 现有库存 Top 3 最高 ROI**：重复计算由 `12.020 ms` 降至 `0.046 ms`（**`-99.6%`**），并在终极毕业页顶直出「立刻能喂、最值得先练的 Top 3」（`[data-roi570]`）。
   - **首页今日 5 项就绪驾驶舱（`[data-cockpit570]`）**：一屏直出今日地下/团战/野闪/交换/终极毕业 5 项关键状态与跳转。
   - **缺图鉴最优获取通道徽章（`.chan570`）**：直出进化（O(1) 查 `D.evo.from`）/ 野生 / 蛋池 / 团战 / 兑换最优获取方式。
   - **只读交换挂单顾问 Top 5（`[data-trade-adv570]`）**：基于 0.6.332 热度曲线推荐最值得挂出的多出异色，严格只读绝不代挂。
   - **设置页高频 5 项聚合（`[data-settings570]`）**：渲染与省电模式（`pcp-render74`）、只读云端/本地存档差值条、白名单隐私安全偏好导入/导出（`pcp-prefs-v1`，不含存档/令牌/UID）、5 分钟空闲零开销实机采样器与一键复制匿名诊断码（`PCP-DIAG-570`）及大白话暂停原因转译。
   - 同步明确培养进阶 `trainingAdv567.feed` 文案为「单宠喂糖」。

## 性能实测（同输入 A/B 对比 `4.2.4` / `4.2.3`）
| 指标 | 旧版基线 | `4.3.0` 实测 | 比率 (`新/旧`) | 减幅 | 精度/校验 |
|---|---:|---:|---:|---:|---|
| 三引擎原始 JS 体积（`giant+candy+tower+engine-data`） | `4,281,199 B` | **`2,560,560 B`** | **`59.8%`** | **`-40.2%` (-1.72 MB)** | 910 形态 / 塔 10/10 / 糖厂 8/8 零差 |
| Chrome `.zip` / Firefox `.xpi` 正式包 | `4,302,025 / 4,302,185 B` | **`3,926,000 / 3,926,164 B`** | **`91.3%`** | **`-8.7%` (-376 KB)** | 三端校验通过 |
| 用户脚本 `pcplanner.user.js` | `8,302,248 B` | **`7,813,974 B`** | **`94.1%`** | **`-5.9%` (-488 KB)** | 语法与哈希通过 |
| `PCEndgameView565.summarize` ×50（9 轮交替中位） | `12.020 ms` | **`0.046 ms`** | **`0.38%`** | **`-99.6%`** | 输出逐项一致 |
| `heat515` 4× CPU 390px 三页主线程合计 | `1,470 ms` (Script `331`, `>25ms`: `100`) | **`1,028 ms`** (Script `219`, `>25ms`: `4`) | **`69.9%`** | **`-30.1%` (Script `-33.8%`)** | 0 报错 |
| 继承 `4.2.4` `ugdayFull` 冷启动 CPU（P-core 0） | `3,641.0 ms` (`4.2.3`) | **`2,499.0 ms`** | **`68.6%`** | **`-31.4%`** | `ug-perf570` 5/5 零差 |

## 回归测试结果（合入 `4.2.4` 后全量复测）
- 新增专项单测 `node tests/vx570-overhaul.test.cjs`：**7/7 通过**（引擎数据工厂隔离、推币机币钱统一标准、地下晶洞精简、终极毕业记忆化与 ROI Top 3、驾驶舱/缺图徽章/交换顾问/隐私白名单偏好导入导出、实机采样与匿名诊断、Chrome MV3 只读好友桥）。
- 新增双端 UI 测试 `node tests/vx570-overhaul.ui.cjs`：**6/6 通过**（Chromium + Firefox × 390px/1280px 规划器 + 320px 推币机统一经济账本，0 报错 0 横向溢出）。
- `node tests/ug-perf570.test.cjs`：**5/5 通过**（完整验证 `4.2.4` 地下无损减算在合并后逐比特一致）。
- 官方 `0.6.332` 规则对照：`tests/towercf566.official.cjs`（对战塔 10/10 + 糖厂 8/8）、`tests/regret562.official.cjs`（6/6，910 DEX 0 差异）、`tests/v0633_559.test.cjs`（8/8）：**全部通过**。
- 核心交叉回归 `node scripts/qa-core441.cjs`：**两轮全绿（Round 1: 36/36、Round 2: 36/36）**。
- 双浏览器核心界面 `node scripts/qa-ui443.cjs`：**20/20 通过**（Chromium + Firefox）。
- 全量历史与专项回归 `node scripts/qa-regressions519.cjs`：**100/100 任务全绿**（已纳入 `vx570-overhaul.test.cjs`、`vx570-overhaul.ui.cjs`，含 `friend490` 57/57、`ug-unify568` 10/10、`ug-turbo566` 22/22、`ff-worker567`、`batch514`、`ugview513`、`heat515`）。
- 发布核验：`node scripts/build.cjs`、`node scripts/classic-build.cjs --pin`、`node scripts/verify-release.cjs`、`python scripts/knowledge.py --check`、`python scripts/check-downloads.py` 全部通过。

## 明确未验项与合规边界
- 严格只读存档、零隐私/令牌/UID/私聊泄露、未新增任何自动挂机/自动交易/服务端种子预测；所有外部只读通道与偏好导出均经白名单脱敏。
- 安卓真机长挂整机耗电、Chrome 实服 MAIN-world 借宠与推币长局真实物理回币、Firefox Android Nightly 实机复测与 AMO 正式签名仍待真机/线上环境核验。
