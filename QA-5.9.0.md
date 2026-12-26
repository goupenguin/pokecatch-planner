# QA-5.9.0 · VX590 · 修复 73 好友借宠漏强克制 Bug、三引擎逐比特提速 56%、规划页冷启 -29%、0.6.332 经济与健康胶囊界面直出及全门禁脱钩 `src/`

- **版本**：`5.9.0`（`VX590`，基于 `origin/main` `5.8.0` `5a072b3`，合入 7 路零冲突多模型成果：`VX588G` + `VX590A/B/C/D/E/F`）
- **资讯核对**：`origin/handoff/discord-intel` `4f78cab`（官方构建 `0.6.332` / `app.c66a5bfb29.js`，严格只读玩家存档、未新增自动挂机）
- **安装包校验**：见 `version.json` / `firefox-version.json` / `updates.json` 固定提交 SHA 与三端 SHA-256

## 1. 七路零冲突核心改动总览

1. **修复 `friends472` 大名单借宠预筛漏强克制真 Bug + `calc.js` 热路径减算（`VX590A`：`chrome/calc.js`、`tests/loans503.test.cjs`、`tests/vx590-loan-filter-perf.test.cjs`）**：
   - 当好友借宠超过 32 种不同战斗配置时，综合保留已选借宠、首领属性克制手、异常状态手、各亲密度档代表与高战力代表，再补足至 24 强候选。
   - 73 张借宠真实引擎合成测试成功找回低基础分强克制/状态手 `g111` 勾魂眼，胜率由 **`6.84% → 15.04%`**（`35 → 77/512` 胜），冷态排序保持 `108–110 ms`；`tests/loans503.test.cjs` 恢复 **5/5 PASS**。
   - 同步消除 `C.canAdd` / `C.apart` / `plan` / `ugDepthFast` 临时数组分配，热路径再减算：`friends472` `-32.2%`、`bossWin` `-38.9%`、`ugDepthFast` `-70.5%`。
2. **三套战斗引擎公共核下沉与 100% 逐比特零 GC 提速（`VX590D`：`chrome/combat-core569.js`、`giant-engine.js`、`candy-engine.js`、`tower-engine.js`、`tests/vx590-engine-turbo.test.cjs`）**：
   - 将 `rankScale590`、`chapterIndex590`、`levelCap590` 等共享原语抽离进 `combat-core569.js` 并消除回合内热循环临时分配。
   - 覆盖 `giant`（6 种子 795 步）+ `candy`（6 种子 9,346 步）+ `tower`（7 种子 2,618 步）共 **19 场 / 12,759 步**完整事件/RNG/终态 **100% 逐比特一致**，9 轮 A/B/B/A 中位墙钟 **`1102.04 → 484.67 ms`（`-56.02%`）**、CPU **`242.00 → 101.50 ms`（`-58.06%`）**。
3. **规划页冷启动减负与四视口 `style.css` 瘦身打磨（`VX590C`：`chrome/app.js`、`chrome/style.css`、`tests/vx590-panel-coldstart.test.cjs`）**：
   - 延迟解析非首屏大表 `atlas`/`special` 并精简冷启路径，保持全部 28 张表与首页/设置/图鉴 DOM 逐字符一致，同时维持 `VX588C` 铁律（全局监听 6、空 `catch` 0、Worker 构造 1）。
   - Chromium 9 组配对冷启（480 宠）：`app.js → Home DOM` `125.1 → 64.0 ms`（独立 `130.8 → 61.2 ms`，**`-48.8% ~ -53.2%`**），含首排 `168.1 → 126.8 ms`（独立 `173.9 → 123.2 ms`，**`-24.6% ~ -29.2%`**），四次切页 `102.6 → 84.5 ms`；双浏览器 `320 / 390 / 820 / 1280px` 零溢出且关键触控区 ≥44px。
4. **0.6.332 经济洞察与静默异常健康胶囊直出界面（`VX590B`：`chrome/view140.js`、`chrome/vx570-ui.js`、`chrome/trade428.js`、`tests/vx590-ui-econ-insights.test.cjs`）**：
   - 地下视图展示只读策略 A/B（低档晶洞拆碎片购传说可买颗数、余量、商店挂牌状态及至尊不可拆提示），不修改默认目标。
   - 交易助手与原生窗口分层展示 30/120 分钟高需求公开承诺、未知需求、暂占、已扣与自然到期退费。
   - 设置页诊断卡上线零隐私 `后台静默异常` 胶囊（严格白名单静态标签 + 错误类名，含 `VX590F` 全部 37 个辅助标签与 `VX590C` `index.decode`）。
5. **全辅助模块空 `catch {}` 清零（`VX590F`：`boss-calc584.js`、`idle416.js`、`raid417.js`、`grad-view403.js`、`render-mode.js`、`worker.js`、`tests/vx590-auxiliary-hygiene.test.cjs`）**：
   - 6 个辅助模块空 `catch` **`35 → 0`**（总计 37 处全部接入 `PCPD.swallow` 脱敏缓冲），核验 `boss-calc584` 对 `VX588A` 油猴借宠桥兼容无竞态。
6. **全活跃发布门禁脱钩旧 `src/` + `skillview496` 修复（`VX588G`：`scripts/audit-official569.cjs`、`tests/v0633_559.test.cjs`、`tests/regret562.official.cjs`、`tests/wild561.test.cjs`、`tests/skillview496.test.cjs`）**：
   - 所有活跃官方对拍与领域门禁全部切至 `chrome/`，不再读取废弃 `src/`；`skillview496` 修复子进程超时并将耗时从 `45.8s` 压至 `25.5s`。
7. **重写真实 `ARCHITECTURE.md` 与三层自动化 QA 门禁（`VX590E`：`ARCHITECTURE.md`、`scripts/qa-tier590.cjs`、`tests/vx590-repo-hygiene.test.cjs`）**：
   - 废除误导性的 v4.0.0 `src/` 架构文档，重写为 `v5.8+` 真实架构指南；上线 `qa-tier590.cjs`（`--tier smoke` 3.4s / `--tier core` / `--tier deep` 自动识别本机 Playwright 与缺样本 SKIP）；审慎核查保留仍有 23 处引用的历史对照目录。

## 2. 同输入性能 A/B 实测对照（vs `5.8.0` `5a072b3`）

| 基准项 | `5.8.0` 旧值 | `5.9.0` 新值 | 降幅 | 一致性核验 |
|---|---:|---:|---:|---|
| 三引擎 19 场 / 12,759 步 A/B/B/A 墙钟 | 1102.04 ms | **484.67 ms** | **`-56.02%`** | **100% BIT-EXACT** |
| 三引擎 19 场 / 12,759 步 A/B/B/A CPU | 242.00 ms | **101.50 ms** | **`-58.06%`** | **100% BIT-EXACT** |
| 规划页冷启 `app.js → Home DOM`（480 宠） | 125.1 ms | **64.0 ms** | **`-48.8%`** | 28 表 & DOM 逐字符一致 |
| 规划页冷启含首次排版（480 宠） | 168.1 ms | **126.8 ms** | **`-24.6%`** | 四视口双端 0 溢出 |
| `friends472` 73 借宠热调用 | 435.46 μs | **295.03 μs** | **`-32.2%`** | 找回 `g111` 胜率 `6.84%→15.04%` |
| `bossWin` 热调用 | 3.87 μs | **2.36 μs** | **`-38.9%`** | 100% 同队同胜场 |
| `ugDepthFast` 热调用 | 0.146 μs | **0.043 μs** | **`-70.5%`** | 100% 样本一致 |

## 3. 全量自动化验收结果

- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js --check`（已完全脱钩 `src/`）：**`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则，0 漂移**
- `node scripts/qa-core441.cjs`（两轮连续复跑）：**第 1 轮 `36/36 PASS`、第 2 轮 `36/36 PASS`**
- `node scripts/qa-domain569.cjs --jobs 4`：**12 领域 `27/27 PASS`**
- `node scripts/qa-ui443.cjs --jobs 3`：**Chromium + Firefox × 390/820/1280px `20/20 PASS`**
- 全套 VX590 新增回归（`vx590-loan-filter-perf`、`loans503` 5/5、`vx590-ui-econ-insights` 双端 3 宽、`vx590-panel-coldstart` 双端 4 宽、`vx590-engine-turbo`、`vx590-repo-hygiene`、`vx590-auxiliary-hygiene`、`skillview496`）：**`8/8 PASS`**
- `node scripts/classic-build.cjs --pin`、`node scripts/verify-release.cjs --require-pin`、`python scripts/knowledge.py --check`、`python scripts/check-downloads.py`：**PASS**

## 4. 明确未验证项（如实披露）

- 未在安卓手机 / iPad 真机实服连续挂机测量整机耗电与真实联机交易/好友回执；
- Firefox 扩展包仍为未签名 Nightly `.xpi`（AMO 官方正式签名未执行）；
- 规划页单次切页汇总耗时（`-16.7%`）低于 20%，留待 `v6.0.0` 进一步结合模块拆分与长跑压测冲刺。
