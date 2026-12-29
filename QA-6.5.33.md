# 6.5.33 发布验收记录（PLAN680）

北京时间 2026-12-29。基线为 6.5.32（`e1bf54156dab84af4c57054f039eacdc05846e75`）及远端资讯交接 `436f718a`。本次调研主流中外 Poke'Catch 插件与脚本后，筛除倍速篡改（如 `×1M` 加速）、直接写存档与自动挂单等高危违规功能，把真正实用的四个模块增量接入现有规划器与原生界面，并确保零旧功能回退。

## 发布内容

1. **后期活体闪光仓管 × 闪光狙击联动（`chrome/core.js`、`chrome/vx570-ui.js`、`chrome/app.js`）**：
   - 新增 `PCP.livingShiny679`（按 `WeakMap(snap)` 缓存），严格对齐游戏 `0.6.354` `fitsFamily` / `isDup` 仓位上限：支持「每形态留 1 只」「单段与最初形态 `+1` 余位留 2 只 + Mega 位塞满」「家族留 1 只冲图鉴」三档目标。
   - 自动检出「闪光图鉴曾点亮、但进化后包里剩 0 只」的空缺形态，并在野生狙击中标出「包里二三阶已满、直接抓野生二三阶必变糖（需抓最初形态）」的防踩坑提醒；新增 `keep2`（双份/余位可+1）狙击筛选器。
2. **多余重复闪 → 反向查 120 分钟必成交换目标（`chrome/core.js`、`chrome/vx570-ui.js`、`chrome/app.js`）**：
   - 新增 `PCP.surplusShinyTrade679`，先按当前留包目标锁住保留个体，并自动排除在队、培育屋、地下派遣、收藏、达保护阶位（默认护 `≥1` 阶，可切 `≥3` / `5` 阶）及已喂口味个体。
   - 按 `WORLD_SHINY563` 全 721 物种身价与个体值修正系数反查未齐异色目标，拆分 `≥2.5×`（120 分钟必成档）与 `0.8×～2.5×`（有需求档），同时给出「进化升值（如鲤鱼王进化暴鲤龙跨档提身价）」与「勿进化直接换（如妙蛙种子进化妙蛙草反而贬值）」双向提醒。全程只读，绝不自动提交挂单。
3. **原生详情卡像素风「⚡ 特训工坊」与原生队伍页「⚡ 胚子快筛 & 口味角标」（`chrome/game.js`）**：
   - 在原生 `.mon-card` 的 `.dc-candies` 下方挂载像素金边红纹折叠栏 `[data-pcp="workshop679"]`（保持上方 `[data-pcp="feed503"]` 与 `.dc-head [data-pcp="candy-green"]` 原位不动），集中展示升级红黄线、进化条件与道具库存、升阶所需同系宝石库存与满 5 阶累计缺口、推荐口味（严格区分 `spa`=涩/`taste-dry` 与 `spd`=苦/`taste-bitter`）及对应方块库存，按钮仅触发原生点击。
   - 在原生 `#screen-team` 搜索栏下方挂载 `[data-pcp="pc-quick679"]` 快筛胶囊（`可升阶`、`5阶缺口味`、`有阶未满`、`多余闪` + 可选 `口味标` 开关），点选芯片通过原生 `#pc-search` 输入事件驱动 `VGrid` 过滤并高亮目标 UID，生命周期全部走 `observe588` / `cleanup588`。
4. **图鉴与我的宝可梦全招式反查 + 全进化链检索（`chrome/core.js`、`chrome/app.js`）**：
   - 新增 `PCP.searchHelper679`，合并 `PCP.skills98`（453 招式，含暗黑洞、催眠粉、剧毒等变化招式）与 `D.moves` 及进化/Mega 家族图谱；在图鉴与我的宝可梦搜招式名直接命中可学物种并标注学习等级，搜任一形态名可命中整条进化链与 Mega 形态，我的宝可梦新增「多余重复闪」筛选与「进化家族归拢」排序。

## 回归、性能与打包

- **单测与生命周期检查**：`tests/plan680-shiny-craft.test.cjs`、`tests/vx588-game-hygiene.test.cjs`（`256 -> 0` 监听器零泄漏）、`tests/vx588-app-hygiene.test.cjs`、`tests/vx588-userscript-parity.test.cjs`、`tests/wild556.test.cjs`、`tests/trade566.test.cjs` 全部通过。
- **双浏览器三尺寸 UI 验收**：`tests/plan680-ui.ui.cjs` 在 Chromium 与 Firefox 的 `390×844`、`820×1180`、`1280×800` 六组视口全部通过并留存截图，核实零遮挡、零水平溢出、原生好友按钮原样不动、`gachamon-save-v1` 零写入；回归 `tests/feed676.ui.cjs`、`tests/taste430.ui.cjs`、`tests/vx648-team-redline.ui.cjs`、`tests/plan678-pension.ui.cjs`、`tests/plan679-pension-loop.ui.cjs` 全部通过。
- **面板缓存与性能基准（`tests/vx638-panel.test.cjs --bench`，1,544 只大箱子）**：12 轮金钱/经验/战斗跳动下 DOM 复用 `12/12`；对比基线 `317827da`，二次切页耗时 `dex` `61.4 → 23.1 ms`（`-62.4%`）、`box` `35.4 → 27.6 ms`（`-22.0%`）、`home` `27.9 → 25.6 ms`（`-8.2%`），满足同输入重复打开减算 ≥20% 目标。
- **两轮核心回归与三端核验**：`python scripts/knowledge.py --check` 通过；`node scripts/qa-core441.cjs` 连续两轮 36/36 通过；`node scripts/build.cjs`、`node scripts/verify-release.cjs`、`node scripts/classic-build.cjs --pin` 与 `--check --require-pin` 通过。

## 未测项与限制

- 安卓实体机（Firefox Nightly）尚未做真机触控与长时挂机实测。
