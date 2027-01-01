# QA-UX885

## 目标

闪光狙击按期页面在队列展开或详细面板收起时，仍显示 1～7 期入口，并显示当前与未来 48 小时内的异色预约。测速未知时保留预约并明确提示，不把普通预约或过期预约混入。

## 实测

- `node --check chrome/app.js` 通过。
- `node tests/ux883-shiny-trade.test.cjs` 通过，包含 UX885 常驻入口源代码门禁、未来 48 小时筛选、测速未知保留和交换状态分组。
- `git diff --check` 通过。
- 未读取或写入 `gachamon-save-v1`。

## 未测与阻塞

- 当前环境没有 Playwright npm 包，尚未完成 Chromium、Firefox 的 390×844、820×1180、1280×800 截图验收。
- 本候选基于 `side/UX883-shiny-period-trade`，未进入 6.5.102 正式发布分支。
