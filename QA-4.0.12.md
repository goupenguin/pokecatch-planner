# 4.0.12　活动换队提速

- 对照基线 cf8ffb9、3.0.15 和 2.1.23 的拖放实现。资讯交接 7f39621。旧版 3.0.15 对照 17 次移动，3.1.3 本轮一次被其他操作占用。保留点换人才选队、保留窗口、不开战和逐格确认。
- 拖放改按原生插入语义计算最长有序子序列，兼容交换式页面。仅在原生方块和糖厂、目标格未锁且整队仍合法时直接替换冲突原成员。原生流程自己保存，插件读回核对。过程中只显示进度，结束后集中测量、绘制粉绿框。修正省电下接管后文字不消失和糖厂成员锁定后被重新计算盖住的问题。
- 同一份 1577 个体的隔离备份，游戏 app.9c5cbb99cb.js，390×844。4.0.11 和 4.0.12 临时安装包连续测试，Firefox 点换人到保存核对从 5.677 秒到 1.790 秒，17 次拖放降至 11 次，搜索输入从 7 次到 0 次。Chromium 人工放慢 CPU 六倍，从 57.923 秒到 18.125 秒。不同轮有波动。早期中间稿出现等窗口超时以及 21.187 秒的慢例，调整直接替换后两次为 14.172 和 18.125 秒。三倍限速分析定位到交替测量和写标记的样式重算。未据此推断整机性能或其他计算时长。
- node tests/fast412.test.cjs 对照空队、已满、首尾轮转和 8000 次混合插入或交换。分别以 Chromium、Firefox 执行 node tests/picker407.test.cjs 加以下参数，每种场景一次。candyfullrepeat blocfullrepeat candyreorder blocreorder candyready blocready candywild blocwild candyspent blocspent candyrestore blocreplace candymodal blocrestore candymanual blocmanual candydelay candyoff candychange candyleave candycancel candylocked candyvisible blocvisible blocchange blocoff blocdelay blocleave bloclocked candyfallback blocfallback bloccancel blocrepeat candyfullslow blocfullslow。核对关闭、延迟、重复渲染、切号、离页、野生异色、次数用尽、锁定、关闭自动、重排、搜索、手动接管和详情开合。
- 使用实际桌面 Firefox 临时 XPI、Chromium 解包版和用户脚本，390×844、820×1180、1280×800 各测方块、糖厂。隔离游戏原生界面，图片用占位，网络和开战隔离，刷新限定活动页。18 组在 1.717 至 3.715 秒内完成，Firefox 方块分别 2.566、2.127、2.103 秒。浏览零弹窗，点换人才开一次，最终格子、游戏内存和临时保存三处顺序一致，等待 850 毫秒没有重算，手动关框后无悬浮残留。三尺寸截图已查。真机、正式签名、实际开战未验。
- 增测地下、传说、游走、团体战、追闪和控制权，沿用 4.0.11 隔离适配。未修改模拟器、喂糖或游戏厅。后续按 43、11、09、15、17、89 分项验收。
