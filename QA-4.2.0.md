# QA-4.2.0（VX567 手机版 Firefox 自动换队修复＋全界面 3 组模块合并精简）

## 1. 基线与范围
- **基线**：`origin/main` `e7d3e24`（`4.1.1`），资讯交接 `origin/handoff/discord-intel` `6ec2df3`。
- **改动文件**：`chrome/bg.js`、`chrome/game.js`、`scripts/classic-user.template.js`、`chrome/app.js`、`chrome/style.css`、`chrome/manifest.json`、`manifests/firefox-classic.json`、`tests/ff-worker567.test.cjs`。

## 2. 根因修复与功能说明
1. **手机版 Firefox Android 自动换队「配队资料加载失败」（截图 `5538.jpg`）**：
   - 根因：`createPCPWorker` 在内容脚本上下文中创建 `blob:https://pokecatch-online.app/...` Worker 并同步 `finally { URL.revokeObjectURL(url) }`，在 Firefox Android（Gecko）下触发异步 Blob 撤销竞态及 `blob:https://` 跨源 `importScripts`/`fetch` `moz-extension://` 阻断，导致 `solve161` / `solveLend440` / `friendLane472` / `batchTurbo566` 报错。
   - 修复：在 `chrome/bg.js` 新增同源 `moz-extension://` 原生 Worker 端口代理 `pcp-worker567`（严格校验 `port.sender.id === B.runtime.id` 与白名单，端口断开即 `terminate()` 防泄漏）；`chrome/game.js` 对 `moz-extension://` 自动走端口代理；三端（含用户脚本 `classic-user.template.js`）均改为 15 秒延迟撤销 Blob URL；`solve161` 超时放宽至 18 秒并透出具体错误信息；`cloudRead566` 补齐 Firefox `wrappedJSObject` `Array.from` 兼容。
2. **全界面 3 大组模块合并精简（零删功能、保持全部既有深链与搜索）**：
   - **今日**（8 → 6 键，390px 3×2 齐平）：`团体战`＋`传说首领`＋`联盟精英` 合入「首领团战」（`battleHub567` 三切页）。
   - **培养**（7 → 3 主栏，点「培养」直达 `🏆 终极毕业`）：`🏆 终极毕业` / `🍬 喂糖与宝石` / `📊 进阶明细`（内含评分/路线/属性/通用 4 切页）。
   - **冒险**（5 → 2 键）：`挂机收益`＋`巨人一拖五`＋`最近收获` 合入「挂机练级」（`farmHub567` 三切页），`游戏城` 入口并入总览挂机卡，卡洛斯通关后主线标 `主线(已通)`。

## 3. 自动化回归验收
1. **专项单测**（`node tests/ff-worker567.test.cjs`）：**PASS**（验证 `moz-extension://` 原生 Worker 代理转发/终止、异源扩展拒连、非白名单文件拦截、无同步 Blob 撤销、4.2.0 导航与三组聚合结构）。
2. **390px 真浏览器 UI 实测**（Chromium Playwright 渲染 `planner.html` + `PCP.slim`）：**PASS**（验证今日 6 键、首领团战 3 切页、培养直达 `🏆 终极毕业` 3 主栏＋4 进阶子页、冒险 2 键＋挂机练级 3 切页、横向溢出 `0px`、页面报错 `0`）。
3. **既有回归**：
   - `tests/slim563.test.cjs`：**PASS**
   - `tests/endgame565.test.cjs`：**PASS**
   - `tests/ug-turbo566.ui.cjs` Firefox：**11/11 PASS**
   - 核心回归 `node scripts/qa-core441.cjs` 两轮：**36/36 PASS**（15.5 s）＋ **36/36 PASS**（13.6 s）

## 4. 未验项
- 手机真机 Firefox Android Nightly 安装 `.xpi` 实机点击地下换队与整机耗电待用户现场验证。
