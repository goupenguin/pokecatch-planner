# QA-PEN-UX834 · 培育屋规划卡信息层级

## 改动范围

- 文件：`chrome/pichu.js`
- 目标：让培育屋规划卡先显示可执行动作，再显示当前判断，最后才看预览和倒计时明细。
- 保留：原生培育屋按钮、寄养和孵化操作、存档只读边界。
- 候选分支：`side/HUD782-boss`
- 候选提交：`ae5ed114`

## 已执行

1. `node --check chrome/pichu.js` → 通过。
2. 静态层级标记检查 → 通过，8/8 个关键选择器存在，未发现写入 `gachamon-save-v1` 的代码。
3. `node scripts/classic-build.cjs` → 通过，910 个形态、71,370 个招式转换和 311 个状态档校验完成。构建产物随后恢复为改动前版本，避免把工作区其他未提交改动一起打包。
4. `python "$HOME\\.t3\\tools\\qa-lifecycle\\qa_run.py" -- node tests/pen734.ui.cjs` → 未进入测试，测试入口报 `Cannot find module 'playwright'`。这是测试环境依赖缺失，不是页面断言失败。

## 未完成

- 尚未完成 Chromium / Firefox 的 390×844、820×1180、1280×800 截图复核。
- 正式三端包未更新，原因是当前工作区还有其他窗口的未提交改动，不能把它们混入本轮包。
