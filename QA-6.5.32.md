# 6.5.32 发布验收记录（PLAN679）

北京时间 2026-12-29。基线为 6.5.31（`1757e503`）及远端资讯交接 `436f718a`。详细技术与对照记录见 [QA-PLAN679.md](QA-PLAN679.md)。

## 发布内容

- 糖果工厂死因定向破关（`F.wallbreakers679`）与全 18 系毕业表深度重算（14 日筛选 + 双人互换 + 官方 `candy-engine.js` 8 日 × 4 趟共 32 趟复核 + 首发位轮换择优）。
- 培养建议新增 5 阶未满级候选的背包库存阶梯临界点实机评估，明确告知喂到几级（占库存比例）即可上场涨层，或当前库存尚不涨奖励建议先放培育屋。
- 培育屋与糖厂闭环联动：从培育屋授权借出主力打完今日糖厂后自动提示「一键放回培育屋」；一键放升级怪接入当日/已同步近期日程与缺闪蛋优先级；培育屋新增「🥚 一键配缺闪亲本」（优先 `1/16` 闪光亲本并自动搭配百变怪）；修复选队浮层按钮在 Firefox 桌面端偶发被 `pointerdown` 刷新打断的问题。
- 闲置调度器预热结果同步携带在忙队伍对照与拦路诊断，并在充电或桌面闲置末尾复用 12 趟缓存自动补齐至 32 趟深算证明。

## 回归与打包

- 知识索引校验 `python scripts/knowledge.py --check` 通过。
- 两轮核心回归 `node scripts/qa-core441.cjs` 均 36/36 通过。
- 专项与关联回归：`tests/plan679-deep-candy-pension.test.cjs`、`tests/plan678-candy-pension.test.cjs`、`tests/endgame565.test.cjs`、`tests/cf654.test.cjs`、`tests/vx588-game-hygiene.test.cjs`、`tests/vx588-userscript-parity.test.cjs` 全部通过；双浏览器（Chromium / Firefox）三尺寸（`390×844`、`820×1180`、`1280×800`）UI 验收 `tests/plan679-pension-loop.ui.cjs`、`tests/plan678-pension.ui.cjs`、`tests/pension529.ui.cjs`、`tests/cf654-hub.ui.cjs`、`tests/cf654-picker.ui.cjs` 全部通过。
- 三端打包与固定提交校验：`node scripts/build.cjs`、`node scripts/verify-release.cjs`、`node scripts/classic-build.cjs --pin` 与 `--check --require-pin` 全过，并核验线上 `version.json` 与三端下载链接 SHA-256 一致。

## 未测项与限制

- 安卓实体机（Firefox Nightly）尚未实机点击与长时充电闲置验证。
- 本轮新增破关候选与阶梯临界点校验，未达到整页降耗 20% 目标。
