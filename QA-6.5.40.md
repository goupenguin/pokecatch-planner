# 6.5.40 · FEED680 · 喂糖防卡中断、满级升阶按钮、视觉改版、喂糖后拖队重排与全量前端 E2E

北京时间 2026-12-29。基线 6.5.39（fab67da9），基于脱敏主干以干净提交合入 `side/FEED680-feed-rank-drag`（完整保留 6.5.37 `TASTE680`、6.5.38 `PRIV681` 隐私脱敏门禁与 6.5.39 `CF681` 糖厂改动）。发布前再次核对远端交接 37dbca23（官方 0.6.354 无新版本，未合并资讯分支），开放 PR #4、#13 均非就绪改动，不随本次发布。详细定位与同机交替性能对照见 [专项记录](QA-FEED680.md)。

## 玩家会看到什么

- **喂糖不再中途卡顿或被后台计算拖慢**：修复 1,400 只大箱子 `fmt:2` 与数字 `uid` 存档快速回执失效（105 颗糖整箱 `unpack` 从 106 降到 1 次），喂糖期间暂存 `pcp-save-ready` 并暂停胚子快筛、特训工坊与电脑列表重绘（`careTaste` 从 1,107 降到 0 次），Chromium 4× 慢 CPU 下插件主线程 CPU 耗时下降 54.2%（358 → 164 ms）。
- **满级后「升阶」按钮立即可点，原生「提升等阶」不再消失**：重写 `promote` 独立等待路径，不再误走糖果库存核对，遇到官方 500 毫秒异步挂载 `.rk-btn` 时自动监听就绪并立即触发、双击不自取消，宝石不足或徽章等级上限明确提示；同时限制详情弹窗 `.modal-body` 高度不超出 `100dvh`，确保手机/平板/电脑三尺寸都能滚到并点击原生「提升等阶」按钮。
- **按钮与特训工坊改版**：一键喂糖/升阶/取消改为贴近游戏原生的蓝/金/红配色（无点击抖动，保留 ≥44px 触控高度），收紧特训工坊折叠条（46px → 36px）与深蓝金边样式。
- **喂糖回来直接拖队换顺序**：从手指/鼠标触碰 `#team-slots / #team-mini / #team-rail / #pc-grid` 起全程挂起倒计时条与快筛刷新，纯换位保留既有倒计时条不拆不建，下移 `container-type` 并在拖拽时取消 `.pc-cell` 的 `content-visibility`，消除 4× 慢 CPU 关窗 0 毫秒鼠标与触摸长按连续换位的干扰（拖动过程纵向抖动 0 像素）。
- **新增实机交互前端全量 E2E 自检**：新增 `tests/frontend-e2e680.ui.cjs`（双浏览器 × 三尺寸 27 例）与一键汇总入口 `scripts/qa-frontend680.cjs`，覆盖喂糖、升阶、原生按钮、拖队重排、精简模式与冒险侧栏。

## 验收与未测项

- **两轮核心回归与三端产物**：两轮 `scripts/qa-core441.cjs`（每轮 36/36）+ 6 项并行核验、`scripts/verify-release.cjs`、`scripts/privacy-guard.cjs`（0 泄露）、用户脚本一致性 `vx588-userscript-parity`、`knowledge.py --check` 全部通过；三端产物 SHA-256 为 Chrome `f6be7b7ccc3c`、Firefox Nightly `98ce9c706b04`、用户脚本 `99ceb18dba91`。
- **联合前端与跨模块复测**：`tests/frontend-e2e680.ui.cjs`（Chromium 14/14 + Firefox 13/13，含 390/820/1280 截图复核）、`tests/plan680-ui.ui.cjs`（6/6）、`tests/candy514.ui.cjs`、`tests/feed676.ui.cjs`、`tests/feed615.ui.cjs`、`tests/vx636-safety.ui.cjs`、`tests/vx648-team-redline.ui.cjs`、`tests/vx588-game-hygiene.test.cjs`（260 → 0 监听）、`tests/taste680.test.cjs`、`tests/cf681.test.cjs` 与 `tests/plan676-loan-pace.test.cjs` 全部通过。
- **未测项**：安卓实体机触控与耗电、真实在线账号、真实玩家存档及在线好友刷新未在实机验证。
