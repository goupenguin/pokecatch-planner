# 6.5.8 · VX648 · 队伍倒计时条与详情卡红黄线双向同步

## 背景与范围

北京时间 2026-12-28。基线 `5facb073`（`6.5.7` + `VX647`），代码 `9af353bc`，远端资讯核对 `51558a37`（无新规则变更），开放 PR `#13`、`#4` 及本地 `side/CF654-unify`、`side/PLAN657-guard`、`side/VX647-load` 均无新的 `[ready]` 运行代码待合入。

此前 6.1.5（`VX615`）仅在宝可梦详情卡顶部增加了黄线/红线切换，队伍页上方的倒计时条始终按黄线计算。本版让队伍页倒计时条、展开详情表及悬浮条练级行与详情卡共用同一份按训练家隔离的 `pcpCardLine615-<owner>` 偏好：
- 在宝可梦详情卡顶部点击「吃糖策略 切换 ⇄」切到红线或切回黄线时，外面的队伍倒计时条与展开详情表立即同步更新；
- 展开队伍倒计时表后，也可直接点击表头「黄线 ⇄ / 红线 ⇄」按钮双向切换，详情卡同步生效；
- 黄线维持 0～5 阶 `98/91/85/79/73/67` 级不变，规划面板与后台 `save-worker` 默认黄线路径零改动；
- 红线 0～1 阶不喂糖，折叠条仍展示到 100 级的完整倒计时并标为「满级 · 不喂」，展开表红线列标为「不喂」；2～5 阶按 `96/89/83/77` 级估算倒计时与同队红线分糖，遵守神奇糖预留 `pcpReserve429-<owner>`；
- 切换全程只读不扣糖、不写入 `gachamon-save-v1`，跨训练家账号严格隔离。

## 性能与零侵入设计

- 不修改 `chrome/save-worker.js` 返回结构，保持 `worker547` 与 `vx639-worker` 逐字段零漂移；
- 默认黄线模式零新增计算与零新增数据加载；
- 切到红线时在主线程仅针对队伍最多 5 只乘客按需懒加载基础表并按 `(saveSnapshot, saveLv, reserve)` 记忆化缓存，沿用 `prepareLv465` 实测挂机经验速率校准，切换时无需重启或等待后台重算；
- 全部监听复用既有 `onWin` / `__pcpOnCh` 生命周期，离页与重载后全局监听归零。

## 验证结果

- 新增专项双端 UI 测试 `tests/vx648-team-redline.ui.cjs`：按玩家队伍配置（车头 100 级 + 2/5/3/4/0 阶乘客）验证默认黄线、详情卡切红线即时联动、切回黄线还原、表头反向切换、Lv.88 跨线边界、低库存红线分糖与 `reserve429` 预留、跨训练家隔离、零写存档与零横溢；Chromium 与 Firefox 在 `390×844`、`820×1180`、`1280×800` 共 6/6 全通过并截图核对排版。
- 原生喂糖与倒计时回归：`feed615.ui.cjs`（0～5 阶全 6 阶 × 双端）、`eta465.ui.cjs`、`candy429.ui.cjs`、`line-switch441.ui.cjs`、`perf557.ui.cjs`、`plan657-scope.ui.cjs`、`yellow554.test.cjs`、`feedcost554.test.cjs`、`doses550.test.cjs`、`worker547.test.cjs`、`vx639-worker.test.cjs`、`visible498.test.cjs`、`vx588-game-hygiene.test.cjs` 全部通过。
- 核心与全套发布门禁：两轮 `qa-core441.cjs`（36/36 × 2）、`qa-ui443.cjs`（20/20）、`knowledge.py --check`、三端构建与 `verify-release.cjs`、`vx588-userscript-parity.test.cjs` 全部通过。
- 未验项：未连接真实玩家存档与真实游戏服务器，安卓 Firefox / Chrome 真机实测与 AMO 正式签名待确认。
