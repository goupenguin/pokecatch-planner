# 5.4.0 验证记录（VX579）

- 日期：2026-12-26
- 基线：`fc1dea7`（`5.3.0`，完整保留精英✦/精英V模式对齐与统计偏离预警、闲时预热与六大求解器位级无损减算）
- 资讯核对：`origin/handoff/discord-intel` = `4f78cab`（2026-12-26 21:08 北京时间：0.6.332 无新版本，确认不碰存档、不篡改原生计时 API、不新增自动挂机）
- 线上前端核验：`https://pokecatch-online.app/boot.js` → `app.45a802d3d1.css`（853 KB，`content-visibility: 0`、`contain: 4`、`:has(: 87`、`drop-shadow: 209`、`box-shadow: 347`、`backdrop-filter: 27`）与 `app.c66a5bfb29.js`（3.73 MB，核实原生 `[native code]` 计时检测及 `t.Perf` 本地 `pokecatch-perf` 开关控制 `ShinyGlint`/`WeatherFx`/`bg`/`glass`/`banner` 循环）
- 包校验：
  - `pcplanner-chrome.zip`：`3,951,037` bytes（107 文件），SHA-256 `74ec9bde6cf03a3160d5f1c957b8008d650ce0c778d8ffdceab632765a388398`
  - `pcplanner-firefox-android-nightly.xpi`：`3,951,193` bytes（107 文件），SHA-256 `dfc7481a8bf35baf832e9c4726a8874aaec1be62f2e91a8b4ef0977ff76f3101`
  - `pcplanner.user.js`：`7,930,668` bytes，SHA-256 `b7d7fa83cc61ff2540183b04343ad9d09639f6a730e1e9d9ca23c11f4756ebc3`

## 1. 游戏原生渲染提帧与降载引擎（VX579）
改动文件：`chrome/render-mode.js`、`chrome/game.js`、`chrome/vx570-ui.js`、`chrome/app.js`

1. **全量未虚拟化大列表 `content-visibility: auto` 与战斗重排防火墙（`data-pcp-boost579`，默认开启、可一键开关）**：
   - 为游戏原生未覆盖的 9 类长列表补全虚拟渲染与尺寸占位：`#dex-regions .dex-region` / `.dex-cell`（910+ 格图鉴）、`.bag-grid .bag-cell`、`.map-body .mp-row`、`.ev-card` / `.ev-lb-row`、`.fr-list .fr-row`、`.ot-link-row` / `.ot-dr-list > *`、`#shop-grid .shop-item` / `.sh-card`、以及 `#pc-grid` / `#evt-pc` / `#pen-grid` 的 `.pc-cell`。
   - 为每回合高频重写 DOM 的 `#battle-log` 与 `#death-counter` 加上 `contain: layout style paint` 重排防火墙，并为 `#screen-adventure .arena-hud`、`.adv-controls`、`.newsbar`、`#team-rail`、`.statbars` 与插件自身悬浮条 `[data-pcp=minbar]` 加上 `contain: layout style` 隔离。
2. **补齐移动端 GPU 杀手清理与 `#screen-pokedex` 修复**：
   - 修复原 `render-mode.js` 选择器把 `#screen-pokedex` 误写为 `#screen-dex` 导致图鉴页滤镜/动画漏网的问题。
   - 轻量/降载下强制解除 `body::before`、`.mp-row.gym-bg .row-scene`、`.vg-block` 的 `will-change` 离屏合成层，彻底停掉 `.season-fx i` 季节飘落节点，补齐漏网高频 `drop-shadow` 与 `backdrop-filter` 清理。
3. **新增高频祖先 `:has()` 作用域替换**：
   - `hudVisibility540` 增量维护 `#screen-adventure > .adv-side` 的 `data-pcp-advside-empty579` 属性，`raidPanel543` 新增冒险页高频 `:has()` 规则改写并规范化空白匹配。
4. **事件驱动精灵图异步解码与懒加载（`enhanceImages`）**：
   - 对非战斗大列表容器内未设置的 `<img>` 批量补齐 `decoding="async"` 与未加载图 `loading="lazy"`（`WeakSet` 幂等去重、2000ms 节流、单次上限 450 张、不碰战斗主精灵）。
5. **对接游戏原生 `pokecatch-perf` 零空转协同（`syncNativePerf579`，绝不碰 `gachamon-save-v1`）**：
   - 仅合并关闭 5 项纯后台装饰空转项（`weather`/`glint`/`bg`/`glass`/`banner`），保留 `atk`/`capture`/`evo`/`intro`/`reward`/`alive`/`sleep` 原样，同步前将玩家原值备份至 `pcp-perf-backup579`；关闭「🚀 游戏流畅加速」或切回「完整效果」时精确还原。
   - 当前页即时挂载受控原生降载类（`html.no-bg`/`no-glass`/`no-weather`、`body.still-banners`），仅追踪插件自增类、退出时精确还原且不影响地下 `quietCaves()`；刷新后游戏原生 `ShinyGlint` 100ms 强回流扫描与 `WeatherFx` 30fps 粒子循环彻底归零。
   - **合规红线**：零写入 `gachamon-save-v1`，零篡改 `requestAnimationFrame` / `setTimeout` / `setInterval` / `performance.now`（保持 `[native code]`）。
6. **修复设置页渲染模式未同步游戏页的 Bug 并新增「🚀 游戏流畅加速」开关**：
   - 修复 `chrome/app.js` 中 `settingsQuickHub` 点击 `[data-s570-render]` 只写 iframe `localStorage` 未向 `game.js` 发 `postMessage` 导致设置页切换不生效的问题；`pilotCommand7` 支持在读档完成前即时响应 `display` 与 `boost` 指令；`PREF_ALLOWLIST` 纳入 `pcp-game-boost579`。

## 2. 同输入双浏览器 A/B 实测性能（`tests/vx579-game-fps.ui.cjs`，交替两轮均值）
压力场景：390×844 移动端视口，910 格图鉴 + 160 格背包 + 60 行地图 + 80 行好友 + 全屏 `body::before` 动画 + `backdrop-filter` / `drop-shadow` + 48 步高频 `#battle-log` / `#death-counter` 更新 + 模拟 `ShinyGlint` / `WeatherFx` 负载（另单测纯 CSS 60 步布局重排对比）：

| 引擎 | 综合渲染与布局耗时（旧 → 新） | 比率 / 降幅 | 纯 CSS 布局重排耗时（旧 → 新） | 比率 / 降幅 | 后台闪光强回流 / 天气绘制 |
|---|---:|---:|---:|---:|---|
| Chromium | `86.0 → 9.3 ms` | `10.9%`（`-89.1%`） | `16.8 → 1.9 ms` | `11.0%`（`-89.0%`） | `56 → 0` / `56 → 0` |
| Firefox | `84.5 → 22.5 ms` | `26.6%`（`-73.4%`） | `16.0 → 9.0 ms` | `56.3%`（`-43.8%`） | `56 → 0` / `56 → 0` |

## 3. 全量自动化验收结果
- `node tests/vx579-game-fps.test.cjs`：`5/5` PASS（安全红线、`pokecatch-perf` 备份/还原、生命周期与类恢复、设置 UI、消息接线）
- `node tests/vx579-game-fps.ui.cjs`：Chromium + Firefox 双端 PASS（含 `rAF [native code]` 与 `gachamon-save-v1` 未触碰断言）
- `node tests/perf557.ui.cjs`：Chromium + Firefox 双端 PASS（`scoped :has(9)`、装饰画布隐藏、队伍卡零冗余）
- `node tests/lite519.ui.cjs`：Chromium + Firefox 双端 PASS（`sweeps=0`、`changes=0`、`infinite=paused`、`finite=running`）
- `node scripts/qa-core441.cjs` 两轮：**`36/36 × 2` PASS**
- `node scripts/qa-ui443.cjs --jobs 4`：**`20/20` PASS**（Chromium + Firefox，390/820/1280px）
- `node scripts/qa-domain569.cjs --jobs 4`：12 领域 **`27/27` PASS**
- `node scripts/audit-official569.cjs --bundle dist/public-0633-app.js`：`910/910` 物种、`324/324` 相克、`437` 招式、`7` 规则 **0 漂移**
- `node tests/vx575.test.cjs`：`5/5` PASS
- `node scripts/verify-release.cjs`：三端包校验通过

## 4. 明确未测项
- 安卓 / iPad 真机实服长挂整机功耗（mW/℃）、实服刷新后长期帧率稳定性与 AMO 正式签名待真机确认。
