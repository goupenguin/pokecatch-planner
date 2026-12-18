# 2.0.28 正式维护版 · 2026-12-18

从 2.0.27 预览版合入地下末趟 R2。预设队不可移到目标洞位时重新选合法队伍，符合条件时复核五阶替换。保留老虎机两种收尾策略及原库存保护。没有覆盖正式版已有模块。

本次按用户要求先发布当前合并成果。此前 RC3 手机模拟两轮分别为 34.331 和 30.046 秒，整体降耗 20% 未达标。本版未做两轮全量验收或安卓真机长挂。安卓包为 Firefox Nightly 未签名版，旧签名包不属于本版。

## 本版验证

23 项专项检查全部通过。地下参考战斗 216 例层数和时间一致。桌面 Firefox 临时安装 XPI，离线目标、首领进度、四队派遣、异色中断通过。Chrome 与 Firefox 包内容、清单版本和更新哈希已核对。

- src/compare.cjs 通过
- src/test-casino-focus164.cjs 通过
- src/test-casino-helper.cjs 通过
- src/test-casino221.cjs 通过
- src/test-casino222.cjs 通过
- src/test-casino224.cjs 通过
- src/test-maintenance210.cjs 通过
- src/test-ready210.cjs 通过
- src/test-slots105.cjs 通过
- src/test-slots164.cjs 通过
- src/test-slots182.cjs 通过
- src/test-smart163.cjs 通过
- src/test-tail.cjs 通过
- src/test-tail164.cjs 通过
- src/test-ug-daily-route.cjs 通过
- src/test-ug226.cjs 通过
- src/test-ug252-engine.cjs 通过
- src/test-ug252-route.cjs 通过
- src/test-ug252-ui.cjs 通过
- src/test-ug252.cjs 通过
- test-full225.cjs 通过
- test-quick225.cjs 通过
- test-sequence.cjs 通过
5d0a11f00080c9eed78fe636e9c91dd18524a619e220875f79a0a431b894b263  pcplanner-chrome.zip
bd5775ac23fe9fc51d82c6ca8deb44ca0d6fec1cf92029bd656bd2bc58ee68ca  pcplanner-firefox-android-nightly.xpi
