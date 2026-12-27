# QA-6.1.6 · VX616 · 官方 `0.6.342` 资讯交接（`e901c17`）剩余闭环（`#56` 构建登记 + 玛纳霏双蛋追踪 + 地下双基线）

- **版本**：`6.1.6`（`VX616`，基于 `origin/main` `c8c2dee` = `6.1.5`）
- **资讯核对**：`origin/handoff/discord-intel` `e901c17` + 官网线上 `0.6.342` 公开包 `app.9cd34683c1.js`（SHA-256 `9cd34683c1bceb74f19f53de068e52e0629d502dc4a2f80499b1b9dacac8727b`）；严格只读 `gachamon-save-v1`，未新增自动挂机
- **安装包校验**：见 `version.json` / `firefox-version.json` / `updates.json` 固定提交 SHA 与三端 SHA-256

## 1. 核心改动

1. **`BUILD-DRIFT #56`（`chrome/core.js`）**：
   - 在已通过 `audit-official569`（`0.6.342` `910/910` 物种、`324/324` 相克、`437` 招式、`15` 规则，0 漂移）且已适配 `0.6.34–0.6.342` 机制基础上，将 `9cd34683c1` 正式登记进 `AUDITED_BUNDLES558`（`ver: '0.6.342'`），消除线上 `0.6.342` 客户端的「未登记」误判；未知构建哈希仍维持安全降级。
2. **`MANAPHY-634`（`chrome/core.js`、`chrome/app.js`）**：
   - `PCP.slim` 仅在存档含 `adv.questFrom['egg:490']` 或 `adv.questFrom['egg:490:shiny']` 时按需透传 `manaphy616`（旧存档 0 字节增量，100% 维持 `worker547` 签名与连续性一致）。
   - 规划页隐藏事件 `questProgress` 新增玛纳霏首颗蛋（神奥冠军 + 20 蛋，锁非闪）与第二颗任务蛋（登记玛纳霏后 100 蛋 + 玛纳霏入队 + 神奥 220/223/226 水道，固定颜色）独立进度展示与进度条；培育屋「现在的蛋」对孵化中的玛纳霏蛋显式标注「任务蛋固定颜色 · 无需异色树果」。
3. **`UG223`（`chrome/app.js`）**：
   - 地下通道页在 `under.top > 0` 且 `under.best < under.top` 时，并列标注「新纪录 X 层（0.6.34 前历史最高 Y 层 · 已保留起点）」，清晰区分 12 月 7 日难度调整前后基线。
4. **修复 `6.1.4` 对战塔昼夜缓存误失效回退（`chrome/tower.js`、`tests/combat614.test.cjs`）**：
   - `6.1.4` `clockKey614` 误将本地昼夜时段编入对战塔签名，违背 `0.6.33+` 对战塔清零夜晚加成的规则（触发 `v0633_559.test.cjs` 失败且每日 08:00/10:00/20:00 多余重算 11 趟）；改为仅按 UTC 日历日（`Math.floor(time/86400000)`）隔离缓存，恢复 `qa-domain569` 27/27 全绿。

## 2. 全量自动化验收结果

- `node tests/vx616-intel-06342-closure.test.cjs`：**PASS**（`#56` 构建审计 + `manaphy616` 按需透传与零旧档增量 + 玛纳霏首蛋/二蛋/培育屋提示 + 地下双基线 + Chromium/Firefox 390/820/1280px 零溢出零报错）
- `node scripts/audit-official569.cjs --bundle dist/public-06342-app.js --check`：**`910/910` 物种、`324/324` 相克、`437` 招式、`15` 规则，0 漂移**
- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js --check`：**`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则，0 漂移**
- `node tests/vx600-soak-cdp.test.cjs` & `node tests/vx600-soak-cdp.test.cjs --stale-replacement`：**双模式 PASS**
- `node tests/vx588-app-hygiene.test.cjs`：**PASS**（`raw listeners=6, empty catches=0, worker constructors=1`）
- `node scripts/qa-core441.cjs 6`（两轮连续复跑）：**第 1 轮 `36/36 PASS`、第 2 轮 `36/36 PASS`**
- `node scripts/qa-domain569.cjs --jobs 4`：**`27/27 PASS`**
- `node scripts/qa-ui443.cjs --jobs 3`：**`20/20 PASS`**
- `node scripts/classic-build.cjs --pin`、`node scripts/verify-release.cjs --require-pin`、`python scripts/knowledge.py --check`、`python scripts/check-downloads.py`：**PASS**

## 3. 明确未验证项（如实披露）

- 尚未在安卓手机 / iPad 真机实服上验证玛纳霏第二颗蛋实机领取回执与地下 0.6.34 迁移显示；
- Firefox `.xpi` 仍为未签名 Nightly 包（未执行 AMO 官方签名）；
- 全程严格只读 `gachamon-save-v1`，未新增任何自动挂机。
