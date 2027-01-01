# SHOP865 · 商店逐项设置、全卖勾选与钱包复核

2027-01-01 北京时间。基线 `2a68192a`（6.5.97），候选版本 6.5.98。

## 已实现

- 商店设置从七个大类改成当前商店商品逐项显示。每项都有独立勾选和“留 N”输入，旧版按类别保存的设置首次读取时自动迁移。
- 新增“全卖（勾选的商品全部卖光）”复选框。开启后当前可售商品按保留 0 生成预览，S/M 经验糖、剧情未满足的化石和未知商品仍由原生商品表保护。
- 钱包核对改按数值解析千位分隔符，不再因语言格式不同误报。原生钱包和只读存档短暂错位时自动请求重新读取当前存档，未完成核对前保持出售按钮禁用。
- 商店重新进入时清空旧商品控制列表，避免上一页的设置混入新账号或新商店。

## 已跑检查

- `node --check chrome/game.js`
- `node --check tests/shop760-native.ui.cjs`
- `node tests/sellqa505.test.cjs`，7/7 通过
- `python "$HOME/.t3/tools/qa-lifecycle/qa_run.py" -- node tests/shop760-native.ui.cjs chromium`，390×844、820×1180、1280×800 通过
- 同一回归在 Firefox 通过，三种尺寸均通过。目录样本 56 个可售项、140 件，全部按原生回执完成，合计 `+6,387,500 ₽`
- `node scripts/build.cjs` 和 `node scripts/verify-release.cjs` 通过，三端包均为 6.5.98
- 主线提交 `5b186931` 已推送，固定包提交 `49a8388d`。`python scripts/check-downloads.py` 回读 Chrome ZIP、Firefox XPI 和用户脚本，版本、大小与 SHA-256 全部一致。
- `git diff --check` 通过

## 尚未跑

- 未使用真实账号、真实存档或实体安卓设备。
- 浏览器回归使用 0.6.41 合成离线存档，不能代替真实账号、真实存档或实体安卓长时运行。
