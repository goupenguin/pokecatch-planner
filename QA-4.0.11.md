# 4.0.11　点「换人」才配队

- 基线 8757617，交接 7f39621。以 3.0.15（bf34d82）和 3.1.3（2edfcfb）的原生操作为准，覆盖 4.0.10 的进场自动弹框决定。隔离 Firefox 实装两版，手动点方块都能选满十只并保留窗口。只恢复这个交互，保留新版逐格和保存检查。
- 在隔离页面复现两处争用。普通追闪等地图时持有操作权限，换队超过 1.2 秒放弃。现在进活动、游戏城和选队框时普通追闪不占用，已在等地图的会退出，真实野生异色保护独立。糖厂最后一格已落盘，后台还在读上一步时会发起多余计算。只有当次已验证的六格与游戏保存顺序一致，才容许后台读数追上。切号、手动接管或离开即停。
- 运行 node tests/priority411.test.cjs。用 node tests/picker407.test.cjs 加场景名，Chromium 和 Firefox 分别通过 31 个场景。含慢加载、号码无结果改精确名字、已满队重排、换号、关闭、挂机设置、余次、锁定、手动接管、野生异色、无开战、确认前保持窗口和关闭后不残留。
- 场景名为 candyfullrepeat blocfullrepeat candyreorder blocreorder candyready blocready candywild blocwild candyspent blocspent candyrestore blocreplace candymodal blocrestore candymanual blocmanual candydelay candyoff candychange candyleave candycancel candylocked candyvisible blocvisible blocchange blocoff blocdelay blocleave bloclocked candyfallback blocfallback。
- 新建隔离浏览器配置，载入公开游戏 app.9c5cbb99cb.js 的原生活动页、样式、拖放与保存，禁止开战及联网，使用占位图片，刷新限于活动页。临时安装桌面 Firefox XPI、Chromium 解包扩展、用户脚本各测 390×844、820×1180、1280×800，两项活动共 18 组。浏览时零弹窗，点击后只开一次。核对界面、游戏内存及临时保存三处顺序，再等 850 毫秒不重算，手动关闭后推荐层消失。Firefox 糖厂分别 4.787、5.413、4.020 秒，方块 6.278、4.361、4.024 秒。18 组从点击到核对为 2.652～6.370 秒。改动前部分糖厂已保存仍等过 20 秒，部分方块零移动。仅为本机计时，不推算整机耗电或所有功能耗时。
- 额外复测地下三格、游走入口、追闪、团体战和控制权。旧用例在临时目录补齐引入的脚本、有效解锁徽章、当前菜单层级、截取函数位置和已安装的 Playwright。启动与规划页三端抽查通过。手机和平板是触屏尺寸模拟，未在安卓真机安装、未正式签名或实战。
- 仍有差异。Chromium 后台没有 Worker 时用快速估算，Firefox 当前会做 12 趟复核。原生当前队、培养表和配队还要统一复用。本次没有用玩家刚结束的实战档验证 88 层偏差。首轮 core20 暴露无页面环境未定义 document，已补上环境检查，双轮核心从头重跑。
