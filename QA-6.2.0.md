# QA-6.2.0 · VX620 · 完整同步官方 0.6.35 地下通道大改版

- **版本**：`6.2.0`（基线 `9ea476d` / `6.1.7`，时间 2026-12-27 北京时间 UTC+8）
- **依据官方来源**：线上实服脚本 `https://pokecatch-online.app/bundle/app.cd5ebdd3b7.js`（本地只读存档 `dist/public-0635-app.js`）与 `https://pokecatch-online.app/notes/zh-Hans.json`（`v0.6.35`）。
- **合规核验**：`gachamon-save-v1` 严格只读，零新增自动挂机，零私人数据入仓。

## 改动摘要
1. **VX620A · 地下 12 主题引擎表与加速挖墙计时**（`chrome/data/ug.json`、`chrome/calc.js`、`chrome/engine-data570.js`、`scripts/audit-official569.cjs`、`tests/vx620-ug-0635.test.cjs`）：
   - 原 6 主题（`flooded`/`volcanic`/`crystal`/`dark`/`ancient`/`galleries`）逐字节保留；新增 6 主题（`lush` 繁茂、`industrial` 工业、`frozen` 冰封、`ossuary` 骸骨、`hideout` 巢穴、`meteor` 陨石，`ug.json` 仅增 `2,573 B`），全覆盖 151/251/386/721 阶段野怪、守护者与巢穴百变怪规则。
   - 同步官方 `0.6.35` 挖墙加速：`WALL_MS = 30000`、`WALL_FROM = {25:28000, 50:25000, 75:22000, 100:18000, 150:10000}`、`WALL_DEEP = {FROM:250, MS:5000}`。
   - `audit-official569.cjs` 新增 5 条 `0.6.35` 地下校验规则，自动对拍 `0.6.35`（`rules=20`）、`0.6.342`（`rules=15`）、`0.6.332`（`rules=7`）全部 `drift=0`。
2. **VX620B · 12 主题多端 UI、`#56` `cd5ebdd3b7` 登记与动态边际分布降算**（`chrome/core.js`、`chrome/app.js`、`chrome/endgame-view565.js`、`chrome/view140.js`、`chrome/compute.js`、`tests/vx620-ui-0635.test.cjs`）：
   - 补齐 12 主题中文名、图标、今日地下识别、新版挖墙估时与 `AUDITED_BUNDLES558` `cd5ebdd3b7`（`0.6.35`）登记。
   - `compute.js` `dispatchSlots` 新增 `dispatchMarginals` 精确边际概率约简（含陌生主题回退守卫），消除 12 主题多槽全排列 OOM（`vx587` 由 OOM 崩溃恢复 4/4 全绿，`vx602` 10 趟固定起点由 `10,255 ms` 压降至 `71–413 ms`，降幅 `-96%`）。
3. **VX620C · 游戏原生 12 主题识别、`busyCell` 灰格防误拖与选队窗内置起点联动**（`chrome/game.js`、`tests/vx620-game-0635.test.cjs`）：
   - 地下 12 主题完整支持中（简/繁）/法/英/西四语与旧版别名。
   - 按官方 `.ug-out`、`data-out`、`.evt-gone` 实现 `busyCell620` 占用保护，虚拟列表与选队零灰格误拖。
   - 全局固定起点同步大厅与选队窗内置 `<select>`，保留手动选择，自动模式不干预；空 `catch` 维持 4 个，离页全局监听归零。
4. **配套测试基线对齐**（`tests/regret562.official.cjs`、`tests/visible498.test.cjs`）：更新地下主题数硬编码断言（`6 → biomes.length = 12`）与 `visible498` 切片锚点以兼容 `game.js` 结尾 `  })();`。

## 实测验证结果
- `node scripts/classic-build.cjs` + `node scripts/verify-release.cjs`：三端产物校验通过（`pcplanner-chrome.zip` `3,899,648 B`、`pcplanner-firefox-android-nightly.xpi` `3,899,851 B`、`pcplanner.user.js`，`105` 文件）。
- `node scripts/audit-official569.cjs`：
  - `dist/public-0635-app.js`：`species=910/910 typeChart=324/324(diffs=0) moves=437(diffs=0) rules=20(diffs=0) drift=0`
  - `dist/public-06342-app.js`：`rules=15(diffs=0) drift=0`
  - `dist/public-0633-app.js`：`rules=7(diffs=0) drift=0`
- 专项与压测全绿：
  - `tests/vx620-ug-0635.test.cjs`：PASS（12 主题 × 4 阶段野怪/守护者 + 挖墙计时 + 3 版本官方审计）
  - `tests/vx620-ui-0635.test.cjs`：PASS（`#56 cd5ebdd3b7` + 6/12 主题派遣对拍 + Chromium & Firefox 390/820/1280px 零溢出零报错）
  - `tests/vx620-game-0635.test.cjs`：PASS（FR/EN/ZH/ES 12 主题 + `busyCell` 零灰格误拖 + 选队窗起点联动）
  - `tests/vx587.test.cjs`：PASS 4/4（12 主题下无 OOM）
  - `tests/vx602-ug-fixed-start.test.cjs`：PASS 4/4（10 趟固定起点 `1F: 412.8ms` / `75F: 165.4ms` / `150F: 76.5ms`）
  - `tests/vx610-endgame-mega.test.cjs`、`tests/vx611-official-06342.test.cjs`、`tests/vx611-stale-replacement.test.cjs`、`tests/vx616-intel-06342-closure.test.cjs`、`tests/vx617-joint-watchdog.test.cjs`、`tests/idle416.test.cjs`、`tests/visible498.test.cjs`：ALL PASS
  - `tests/vx600-soak-cdp.test.cjs`（常规 `4386ms` + `--stale-replacement` `5091ms`）：双过，监听器稳态零漂移（规划页 `57`、`25→0`；游戏页 `361`、`248→0`）
- 主回归门禁全绿：
  - `node scripts/qa-domain569.cjs --jobs 4`：**27/27 PASS**（68.1s）
  - `node scripts/qa-ui443.cjs --jobs 3`：**20/20 PASS**（50.4s）
  - `node scripts/qa-core441.cjs 6` Round 1：**36/36 PASS**
  - `node scripts/qa-core441.cjs 6` Round 2：**36/36 PASS**
  - `python scripts/knowledge.py --check`：**PASS**

## 未测边界
- 尚缺安卓手机 / iPad 真机实服 `0.6.35` 地下 12 主题长挂与派出回执验证。
- Firefox AMO 正式签名待后续确认。
