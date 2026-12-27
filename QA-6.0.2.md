# QA-6.0.2 · VX602 · 地下通道全局固定起始层设置（长期有效）

- **版本**：`6.0.2`（`VX602`，基于 `origin/main` `b120ca7` = `6.0.1`）
- **资讯核对**：`origin/handoff/discord-intel` `4f78cab`（官方构建 `0.6.332` `START_FLOORS: [25, 50, 75, 100, 150]`，严格只读玩家存档、未新增自动挂机）
- **安装包校验**：见 `version.json` / `firefox-version.json` / `updates.json` 固定提交 SHA 与三端 SHA-256

## 1. 改动摘要

1. **长期持久化偏好与安全解锁降级（`chrome/core.js`、`chrome/vx570-ui.js`）**：
   - 新增 `PCP.ugStartFloors602`（`[0, 1, 25, 50, 75, 100, 150]`）、`PCP.ugStartPref602`、`PCP.ugStart(snap)` 与冲突保护跨页同步 `PCP.ugStartSelection602`；
   - 同步落盘至 `storage.local.pcpUgStart`、`localStorage['pcp-ug-start']` 并纳入 `PREF_ALLOWLIST` 偏好导入导出，跨日/刷新/重启长期固定有效；
   - 切至低进度账号（`under.best < 固定层`）时自动降级至已解锁最高层，不篡改持久化设置；自动模式（`0`）保持 `ugRoster.stamp()` 逐比特不变，固定起点严格隔离缓存键。
2. **地下全天排班严格按固定起始层求解（`chrome/compute.js`、`chrome/cache.js`）**：
   - `dispatchDay` 全链路（初排、换人、固定序列、顺序矩阵、局部精化、枚举与终报）在 `fixedStart > 0` 时仅在 `[fixedStart]` 上求解并跳过其余起点试算（10 趟固定 150 层仅 `76.4ms`）；
   - `cache.js` Worker 快照与 `sigOf` 同步透传并隔离 `ugStart`。
3. **双端界面同步直出与原生下拉联动（`chrome/game.js`、`chrome/app.js`）**：
   - 原生地下页顶栏（`[data-pcp-maximize]` 内新增 `[data-ug-start602]`）与规划面板地下目标卡（`#ug-start602`）同步提供「全局固定起点」选择，未解锁层自动置灰；
   - 原生页选择固定起点时即时同步空闲槽 `select[data-ug-from]`，一键配队与派出按 `r.start` 自动切换并核验生效。

## 2. 自动化验收结果

- `node tests/vx602-ug-fixed-start.test.cjs`：**`4/4 PASS`**（归一化/安全降级/缓存隔离 + `pcpUgStart` 持久化/跨页同步/偏好导入导出 + `dispatchDay` 1/75/150 固定起点与自动模式实测 + Chromium/Firefox 规划页 390px 选定 `150` 后整页重载保持固定且 0 溢出 0 报错）
- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js --check`：**`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则，0 漂移**
- `node scripts/qa-core441.cjs 6`（两轮连续复跑）：**第 1 轮 `36/36 PASS`、第 2 轮 `36/36 PASS`**
- `node scripts/qa-domain569.cjs --jobs 4`：**`27/27 PASS`**
- `node scripts/qa-ui443.cjs --jobs 3`：**`20/20 PASS`**
- 关联专项回归：`vx588-app-hygiene`、`vx600-slot-registry`、`vx600-solver-turbo`（墙钟 `-51.05%` / CPU `-40.23%`）、`vx600-soak-cdp`（72h CDP 零泄漏）：**全部 PASS**
- `node scripts/classic-build.cjs --pin`、`node scripts/verify-release.cjs --require-pin`、`python scripts/knowledge.py --check`、`python scripts/check-downloads.py`：**PASS**

## 3. 明确未验证项（如实披露）

- 尚未在真实账号安卓/iPad 实服地下通道点击「一键配队并派出」验证真实服务器回执；
- Firefox `.xpi` 仍为未签名 Nightly 包（未执行 AMO 官方签名）；
- 全程严格只读 `gachamon-save-v1`，未新增任何自动挂机。
