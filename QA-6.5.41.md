# QA-6.5.41 · UPD682 旧版顶部升级指路与三端直链补齐

- **版本**：`6.5.41`
- **日期**：2026-12-29（北京时间）
- **目的**：确保已安装旧版（≤ 6.5.37）的 Chrome、油猴脚本与安卓 Firefox Nightly 用户打开规划器后，均可在最顶部 `#pubbanner` 直接看到可点击的新版下载链接与升级说明。

## 改动清单

1. `updates.json`：保留主 UUID `{b527ddfa-b202-4855-9cf2-3094e3c1ab10}` 完整更新链，同时补齐旧版 Firefox 扩展 ID 的单条过渡指针，指向当前 `6.5.41` `.xpi` 及一致 SHA-256。
2. `scripts/classic-build.cjs`：每次构建与 `--check` 自动同步并校验 `updates.json` 下所有扩展 ID 键的最新版本条目，不再遗漏旧版过渡指针。
3. `README.md`：在仓库首页最顶部新增 Chrome / 安卓 Firefox Nightly / 油猴脚本三端直链与升级说明。
4. `tests/legacy-update-bridge682.test.cjs`：自动化验证旧版与新版 Firefox 客户端均触发 `checkPublicVersion` 更新检测并在顶部 `#pubbanner` 渲染直链下载按钮。

## 验收结果

- 真实提取旧版 `6.5.37` 的 `chrome/bg.js` + `chrome/app.js` + 原始旧 Firefox manifest 对照本版 `updates.json` + `version.json` 离线回放：Chrome、用户脚本、旧版 Firefox、新版 Firefox 4 种客户端全部返回 `update` 并在 `#pubbanner` 渲染 `v6.5.41` 可点击直链。
- `node tests/legacy-update-bridge682.test.cjs`、`node tests/update431.test.cjs`、`node scripts/privacy-guard.cjs --self-test`、`python scripts/knowledge.py --check`、`node scripts/classic-build.cjs --check --require-pin` 与两轮 36/36 核心回归全部通过。

## 未测项

- 未在安卓实体机实测点击顶部链接下载安装流程。
