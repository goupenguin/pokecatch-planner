# 6.5.31 发布验收记录（PLAN678）

北京时间 2026-12-29。基线为 6.5.30（`17926727`）及远端资讯交接 `436f718a`。详细技术与对照记录见 [QA-PLAN678.md](QA-PLAN678.md)。

## 发布内容

- 糖果工厂自动配队加入克制属性与高频双属性非超级专精候选（`F.specialists678`）、毕业表缺员/未满练补位与全闪光升级试探；全 18 系糖厂毕业表改用多日筛选与真实 `candy-engine.js` 复核重算。
- 糖果工厂在忙队员处理：培养列表保留培育屋与地下已有宝可梦并标注去向，严禁混入可用对照组 `before`；原生选队弹窗（含手机窄屏与折叠态）和培养页分别展示地下等待提示（含预计北京时间）及培育屋授权取出按钮，用户允许后经原生界面取出并核对只读回执，再返回选队，绝不自动开战。
- 原生培育屋页新增「🧬 一键放百变怪」（优先闪光，按图鉴号 `132` 检索）与「⬆️ 一键放升级怪」（终极核心/高阶/口味/闪光/家族去重预览与一键放入），附「停止」键与只读回执核对；培育屋为空时正常展示。

## 回归与打包

- 知识索引校验 `python scripts/knowledge.py --check` 通过。
- 两轮核心回归 `node scripts/qa-core441.cjs` 均 36/36 通过。
- 专项与关联回归：`tests/plan678-candy-pension.test.cjs`、`tests/endgame565.test.cjs`、`tests/cf654.test.cjs`、`tests/grad440.test.cjs`、`tests/vx641-camp-proof.test.cjs`、`tests/vx588-game-hygiene.test.cjs`、`tests/vx588-userscript-parity.test.cjs` 全部通过；双浏览器（Chromium / Firefox）三尺寸（`390×844`、`820×1180`、`1280×800`）UI 验收 `tests/plan678-pension.ui.cjs`、`tests/pension529.ui.cjs`、`tests/cf654-hub.ui.cjs`、`tests/cf654-picker.ui.cjs` 全部通过。
- 三端打包与固定提交校验：`node scripts/build.cjs`、`node scripts/verify-release.cjs`、`node scripts/classic-build.cjs --pin` 与 `--check --require-pin` 全过，并核验线上 `version.json` 与三端下载链接 SHA-256 一致。

## 未测项与限制

- 安卓实体机（Firefox Nightly）尚未实机点击与长时挂机验证。
- 本轮因新增糖厂专精候选（短名单约 35～40 队），未达到整页降耗 20% 目标。
