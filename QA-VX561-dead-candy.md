# VX561 · 死号异色（≥90%）自动转「抓糖止损」与野闪求解减算

- **编号及改动范围**：`VX561`（关联 `57、67、79`）
  - `chrome/core.js`：新增 `PCP.wildDeadCandy561`（按 0.6.33 真实 `he() -> sr() -> uo()/lo()` 规则筛选 ≥90% 死序号下所有已集齐异色家族的必转糖路线，区分 0 阶同名异色直升等级 vs 1 份同族经验糖与多形态转糖确定率，按实际收益排序）；`wildRescue516` 在死序号下自动输出 `dead_candy` 止损推荐且对 `candy561` 预约免除误报；`wildLockNormalize` / `wildPreflight505` / `wildLockReconcile` 全链路支持 `candy561` 预约、预检（关捕捉或不再重复时安全暂停）与 `🍬` 结算；性能优化：`wildOrdinalInfo556` 按 `R._ord556` 缓存、`wildCatcher505` 暴露 `_share` 复用 `gate/rolls`、`predictWildRegions` 复用 `Intl.Collator('zh')`、独立 `cacheKey` 防缓存驱逐及 `opt.light` 轻量路径。
  - `chrome/app.js`：修正 4.0.85 文案中误将野生重复写为「30 糖」的偏差（对齐 0.6.33 真实规则：1 份同族经验糖 / 0 阶同名异色直升等级）；在 `wildRescueMarkup516` 新增「🍬 死号转糖止损」推荐与一键「预约转糖」；投球预判栏新增「🍬 死号转糖（N）」专用视图与 `wild:candy561` 直达跳转；队列与卡片标示 `🍬 死号转糖` 并不再对预期转糖提示 `⚠️`。
  - `chrome/game.js`：原生冒险页 `[data-pcp="wild-native-guide"]` 精简手机端文案（默认仅展示 2～3 行核心结论与转糖/换图按钮，将 4 摇机制原理收进二级折叠）、修正 30 糖文案、在死序号下优先识别当前路线是否直接转糖并展示最优死号转糖路线及「🍬 预约死号转糖（N 处）」直达键，保持 `[data-pcp-wleft]` 原位更新零子树重建；切图最终确认门禁同步保护 `lock.candy561`。
  - `tests/wild561.test.cjs`、`tests/wild561.ui.cjs`：新增 4 组单测（含 0.6.33 引擎源码规则对齐、排序与多形态边界、`candy561` 预检/结算、`_share` 等价性）与 Chromium / Firefox 双端手机视口 Playwright 联测。
- **基线 SHA / 分支头**：基线 `origin/main` `f1b3636`（`4.0.88`）；资讯入口 `origin/handoff/discord-intel` `6ec2df3`（2026-12-26 09:12，已核对，其中 0.6.331/332 交换/达克莱伊/团战等属独立机制工单，不与本模块冲突）。开发分支 `side/VX561-dead-shiny-candy`。
- **实际测试及结果**：
  - `node tests/wild561.test.cjs`：4/4 通过。
  - `node tests/wild561.ui.cjs chromium` & `firefox`：规划器「闪光狙击」死号转糖视图/一键预约/队列显示 + 原生 `#screen-adventure` 死号转糖指引与倒数零重建全部通过（390×844，0 溢出，0 报错）。
  - 既有交叉回归：`tests/wild556.test.cjs`（3/3）、`tests/wild518.test.cjs`（5/5）、`tests/wild521.test.cjs`（5/5）、`tests/power516.test.cjs`（3/3）、`tests/period479.test.cjs`、`tests/wild556.ui.cjs chromium`（4/4）、`tests/hud539.ui.cjs chromium`（`childList === 0`）全部通过。
- **性能旧值 / 新值**（同输入 6 地区全图鉴 600 只盒宠，预热后 7 轮交替中位数）：
  - 高门槛（78%–88%）`predictWildRegions + wildRescue516 + 重开面板` 冷态：`29.35 ms → 21.21 ms`（**72.3%**，减算 **27.7%**）；热态：`20.83 ms → 8.31 ms`（**39.9%**，减算 **60.1%**），其中重开面板缓存命中耗时 `1.22 ms → 0.56 ms`（45.9%）。
  - 死序号（≥93%）热态（含新增 28 处死号转糖精算）：`2.44 ms → 2.77 ms`（总和 `high + dead`：`23.27 ms → 11.08 ms`，**47.6%**）。
- **未验或阻塞**：
  - 安卓真机长挂耗电、触控及线上实服重复异色转糖回执仍待实机验证。
  - 远端/本机检查发现另一窗口正在 `.git/guide403`（`side/VX560-ug-autoswitch`）实时构建/验收 `4.0.89`（文件持续更新中），按第 0 节先提交并推送 `[ready]` 候选分支交接，严禁抢发或覆盖。
