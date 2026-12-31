# QA-PEN-UX834 · 培育屋规划卡信息层级

## 改动范围

- 文件：`chrome/pichu.js`
- 目标：让培育屋规划卡先显示可执行动作，再显示当前判断，最后才看预览和倒计时明细。
- 保留：原生培育屋按钮、寄养和孵化操作、存档只读边界。
- 候选分支：`release/PEN-UX834-6.5.86`
- 候选版本：`6.5.86`

## 已执行

1. `node --check chrome/pichu.js` → 通过。
2. 静态层级标记检查 → 通过，8/8 个关键选择器存在，未发现写入 `gachamon-save-v1` 的代码。
3. `node scripts/build.cjs`、`node scripts/verify-release.cjs` → 6.5.86 三端包通过，910 个形态、71,370 个招式转换和 311 个状态档校验完成。Chrome SHA-256 `5d01ba7c519e6f53c1309d6993056ad57f068ef3418eca1d5e543deb5bcdbcab`，Firefox SHA-256 `e367176ffad4f592927ddc6a75bfa056403ef131f648d8ad6685bcfd90226a8c`，用户脚本 SHA-256 `66b0f9047f3ff246e66bd443cb12fcadd3668ccda9020cb7a772aec941d5f8fe`。
4. `python "$HOME\\.t3\\tools\\qa-lifecycle\\qa_run.py" -- node tests/pen734.ui.cjs` → 未进入测试，测试入口报 `Cannot find module 'playwright'`。这是测试环境依赖缺失，不是页面断言失败。
5. `node tests/pen734.official.cjs` → 未进入官方离线测试，当前仓库缺少固定夹具 `dist/public-0640-app.js`。

## 未完成

- 尚未完成 Chromium / Firefox 的 390×844、820×1180、1280×800 截图复核。
- 正式发布等待 6.5.85 后的 60 分钟窗口。当前候选未推送到 `main`。
