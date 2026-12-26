# QA 5.1.0 · VX572 三引擎去重减重 1.72 MB、推币机币钱统一终极标准、精简仅留橙/超级晶洞、Chrome 免掀窗好友桥、今日 5 项驾驶舱与实机诊断

- **版本**：`5.1.0`
- **基线**：`514dc40`（`5.0.0`，完整保留单源战斗内核 `-58.8%`、官方自动对拍、`ActionGuard`、`PlannerStore` 全局优化器、零隐私诊断包 `diag569`、糖厂/方块排版大瘦身、`4.2.4` 地下模拟无损减算 `31.4%` 及 `4.2.3` 免掀窗同源预合排）
- **资讯核对**：`origin/handoff/discord-intel` (`6ec2df3`，与 `4.2.1`–`5.0.0` 一致，无新增未适配项)
- **三端构建与 SHA-256**：
  - Chrome (`pcplanner-chrome.zip`, 108 files, `3,939,018` B, 较 5.0.0 **-376 KB / -8.7%**): `507859ed88728b67460a5115f7ef50fc6fa28a0342c8cd2b45d22b85687705f4`
  - Firefox Android Nightly (`pcplanner-firefox-android-nightly.xpi`, 108 files, `3,939,179` B, 较 5.0.0 **-376 KB / -8.7%**): `898c32ffdf0f84fcbd4c8c35537b539acb8f3bbf2bf36df8d31319bab4b0ebe5`
  - Userscript (`pcplanner.user.js`, `7,857,427` B, 较 5.0.0 **-492 KB / -5.9%**): `12dc28e923d49758517f4010aa117bf6bc70890c99fc229fb31b3634f68b0a85`

## 核心改动
1. **三引擎公共数据彻底去重（`chrome/engine-data570.js`）**：
   - 将 `giant-engine.js`、`candy-engine.js`、`tower-engine.js` 中完全重复的 `946 KB` 静态数据（`POKEDEX`～`BASE_EXP`、`HABITATS`、`SCENES`、`CHAPTERS`）抽离到 `chrome/engine-data570.js` 的无状态纯工厂函数（`__pcpEngineData570` / `__pcpEngineHabitats570` / `__pcpEngineScenes570` / `__pcpEngineChapters570`），每次调用生成独立副本、零共享可变状态。
   - 三套引擎 JS 源码总计由 `4,281,199 B` 降至 `2,560,560 B`（净减 **`1,720,639 B` / `-40.2%`**），同步更新 `bg.js`（同时接入 `combat-core569.js`）、`game.js`、`classic-user.template.js` 与全部测试加载器，经官方 `0.6.332` 自动对拍 `910/910` 物种、`324/324` 相克、`437` 招式、对战塔 `10/10` 与糖厂 `8/8` 逐比特零漂移校验。
2. **推币机币钱统一终极标准（`chrome/core.js`、`chrome/push425.js`）**：
   - 依据官方 `0.6.332` 老虎机换币期望（`1 币 = 2500 / 2.310625 ≈ 1,081.96 ₽`）与官方道具卖价（`SELL.RATE = 0.25`：进化道具 `125k₽ ≈ 115.5 币`、进化石 `25k₽ ≈ 23.1 币`、特大经验糖 `24k₽ ≈ 22.2 币`、神奇糖 `5k₽ ≈ 4.6 币`、橙橙果 `500₽ ≈ 0.46 币`），导出 `PCP.COIN_MONEY_EV570`、`PCP.SELL_PRICE570`、`PCP.pushItemEconomy570`。
   - 升级必留道具仅锁定 **橙色宝石（tier 3）与超级宝石（tier 4）** 及胡地进化石停投守卫，其余全部道具统一折算为等值代币/金币。
   - 新增默认策略 `综合最优 · 回币+道具折钱`（`value`）：台面仅剩折算 `< 3 币` 杂物时自动打中线追回币，出现高价道具或橙/超级宝石时按等值权重精准打击；内置换算明细并在本场结束时弹出可关闭的一行「回执单」（`[data-receipt570]`），完整保留「算回币」与所有停投守卫。
3. **地下晶洞与升级目标精简（`chrome/core.js`、`chrome/game.js`、`chrome/app.js`）**：
   - 新增 `PCP.ugVisibleGoals570`，在规划器 `#ug-resource` 与游戏原生 `[data-pcp-maximize] select` 中彻底移除低档晶洞（`geode0` 普通、`geode1` 少见、`geode2` 稀有、`direct`）及碎片化散件目标，仅保留 **🟠 橙色晶洞（`legend`）、💎 超级晶洞（`mega`）、💰 综合折钱（`value`）、🪙 金币（`money`）、🪨 阿尔宙斯石板（`plate`）、🧗 单洞冲层（`depth`）**；同步精简地下晶洞库存展示，仅统计与展示橙色与超级晶洞。
4. **Chrome MV3 免掀窗好友只读桥（`chrome/bg.js`、`chrome/game.js`）**：
   - 在 `bg.js` 新增 `readFriends570`（`chrome.scripting.executeScript({ world: 'MAIN' })` 只读内存 `Cloud.friends` 已接受好友借宠与友谊档，零账号/令牌/邮箱字段、零磁盘写入），接入 `cloudLiveList566` / `cloudFriendTier555` / `previewUnified568` / `batchTurbo566`（4 秒 TTL），使 Chrome 扩展与 Firefox/油猴同等享受地下 0 开窗免掀窗预合排与复核；权限不可用时无缝回退单窗复用。
5. **规划器模块化 UI、终极毕业记忆化与实机诊断（`chrome/vx570-ui.js`、`chrome/vx570-diag.js`、`chrome/endgame-view565.js`、`chrome/hud-health.js`、`chrome/style.css`）**：
   - **`PCEndgameView565.summarize` `WeakMap` 记忆化 + 现有库存 Top 3 最高 ROI**：重复计算由 `12.020 ms` 降至 `0.046 ms`（**`-99.6%`**），并在终极毕业页与 5.0.0 全局优化卡并列直出「立刻能喂、最值得先练的 Top 3」（`[data-roi570]`）。
   - **首页今日 5 项就绪驾驶舱（`[data-cockpit570]`）**：一屏直出今日地下/团战/野闪/交换/终极毕业 5 项关键状态与快捷跳转。
   - **缺图鉴最优获取通道徽章（`.chan570`）** & **只读交换挂单顾问 Top 5（`[data-trade-adv570]`）**：直出进化（O(1) 查 `D.evo.from`）/ 野生 / 蛋池 / 团战 / 兑换最优渠道及最值得挂出的多出异色（严格只读绝不代挂）。
   - **设置页高频 5 项聚合（`[data-settings570]`）**：渲染与省电模式（`pcp-render74`）、只读云端/本地存档差值条、白名单隐私安全偏好导入/导出（`pcp-prefs-v1`，不含存档/令牌/UID）、5 分钟空闲零开销实机采样器、大白话暂停原因转译与一键复制匿名诊断码（`PCP-DIAG-570`）。同步明确培养进阶 `trainingAdv567.feed` 文案为「单宠喂糖」。

## 性能实测（同输入 A/B 对比 `5.0.0` / `4.2.4`）
| 指标 | 旧版基线 | `5.1.0` 实测 | 比率 (`新/旧`) | 减幅 | 精度/校验 |
|---|---:|---:|---:|---:|---|
| 三引擎原始 JS 体积（`giant+candy+tower+engine-data`） | `4,281,199 B` | **`2,560,560 B`** | **`59.8%`** | **`-40.2%` (-1.72 MB)** | 官方 910 形态 / 塔 10/10 / 糖厂 8/8 零差 |
| Chrome `.zip` / Firefox `.xpi` 正式包 | `4,315,087 / 4,315,249 B` (`5.0.0`) | **`3,939,018 / 3,939,179 B`** | **`91.3%`** | **`-8.7%` (-376 KB)** | 三端校验通过 |
| 用户脚本 `pcplanner.user.js` | `8,349,788 B` (`5.0.0`) | **`7,857,427 B`** | **`94.1%`** | **`-5.9%` (-492 KB)** | 语法与哈希通过 |
| `PCEndgameView565.summarize` ×50（9 轮交替中位） | `12.020 ms` | **`0.046 ms`** | **`0.38%`** | **`-99.6%`** | 输出逐项一致 |
| `heat515` 4× CPU 390px 三页主线程合计 | `1,470 ms` (Script `331`, `>25ms`: `100`) | **`1,028 ms`** (Script `219`, `>25ms`: `4`) | **`69.9%`** | **`-30.1%` (Script `-33.8%`)** | 0 报错 |
| 继承 `5.0.0` `combat-core569` & `4.2.4` `ugdayFull` | `4.57 ms` / `3,641 ms` | **`1.88 ms` / `2,499 ms`** | **`41.2%` / `68.6%`** | **`-58.8%` / `-31.4%`** | `vx569` 5/5 + `ug-perf570` 5/5 零差 |

## 回归测试结果（合入 `5.0.0` 后全量复测）
- 官方自动对拍 `node scripts/audit-official569.cjs`：**PASS**（`species=910/910`, `typeChart=324/324(diffs=0)`, `moves=437(diffs=0)`, `rules=7(diffs=0)`, `drift=0`）。
- `5.0.0` 专项回归：`tests/vx569.test.cjs`（**5/5**）、`tests/vx569.ui.cjs` Chromium + Firefox（**6/6**，0 溢出）、`scripts/qa-domain569.cjs` 12 领域高速套件（**27/27**）：**全部通过**。
- `5.1.0` 新增专项回归：`tests/vx570-overhaul.test.cjs`（**7/7**）+ `tests/vx570-overhaul.ui.cjs` Chromium + Firefox 390/1280/320px（**6/6**，0 溢出）：**全部通过**。
- `4.2.4` 地下无损减算 `tests/ug-perf570.test.cjs`：**5/5 通过**。
- 核心交叉回归 `node scripts/qa-core441.cjs`：**两轮全绿（Round 1: 36/36、Round 2: 36/36）**。
- 双浏览器核心界面 `node scripts/qa-ui443.cjs`：**20/20 通过**（Chromium + Firefox）。
- 历史与专项回归 `scripts/qa-regressions519.cjs`（含新增 `vx569`、`vx570-overhaul` 及 `friend490` 57/57、`ug-unify568` 10/10、`ug-turbo566` 22/22、`batch514`、`autoswitch560`/`565`、`reconnect517`）：**全部通过**。
- 发布核验：`node scripts/build.cjs`、`node scripts/classic-build.cjs --pin`、`node scripts/verify-release.cjs`、`python scripts/knowledge.py --check`、`python scripts/check-downloads.py` 全部通过。

## 明确未验项与合规边界
- 严格只读存档、零隐私/令牌/UID/私聊泄露、未新增任何自动挂机/自动交易/服务端种子预测；所有外部只读通道与偏好导出均经白名单脱敏。
- 安卓/iPad 真机长挂整机耗电、Chrome 实服 MAIN-world 好友桥与推币长局真实物理回币、Firefox Android Nightly 实机复测与 AMO 正式签名仍待真机/线上环境核验。
