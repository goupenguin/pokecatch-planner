# 6.5.96 · 2027-01-01 北京时间

基线 `098a66cd`（6.5.95），接入 UX861 `ab4d2fc0` / `5c46f6d7`。闪光狙击在名称、编号、全角编号、空结果和清空后，晚出发的「全部 / 新增 / 会错过」数量与当前列表使用同一份筛选结果。原预约、地点分列和无测速提示保留。

## 已跑检查

- `node --test tests/period479.test.cjs tests/wild690.test.cjs`：11/11 通过。
- `PCP_PLAYWRIGHT=... node tests/wild858.ui.cjs`：Chromium 390/320/820/1280 共 5 组通过，Firefox 同样 5 组通过，覆盖有测速、无测速、搜索、空结果、清空、切换时段、重复点选和布局溢出。
- `node scripts/verify-release.cjs`：6.5.96 三端包、103 个文件、源码一致性和经典用户脚本检查通过。
- `node scripts/qa-release443.cjs --all 4`：86/89 通过。剩余 3 项是历史测试引用本地不存在的 `e55029c` 或 `8939c39`，没有指向本次改动的失败。

## 包信息

- Chrome ZIP：`652b0fc58515463d7b7cccf7a057cc3e44ba399dc2057e7b05097fd968e3dd7f`
- Firefox Nightly XPI：`7d5454a703824441167d47cadd401cb48e23ea16b1e23253c232ae69a2cd394e`
- 用户脚本：`6361b4e87dce09161e89ca96f0849b9ea7077bf68d6fce3e21328bdce9add19c`

## 未测范围

本轮使用离线页面和合成数据。实体安卓手机、平板、真实存档、线上实服回执、正式签名和真实交易仍未验证。发布脚本的真实存档哈希门禁使用占位值，未用假存档绕过。
