# 4.0.10　糖厂与方块进场换队

- 基线 main 1c376c9，资讯交接 7f39621。4.0.9 只有点击活动按钮才启动，恢复原生页面、重建活动根节点、短暂弹窗四次复现均没有打开选队框。已有队伍和直接点击在离线游戏里也有正常完成的情况，未取得玩家设备运行日志。
- 复用活动页观察器与同一套队员选择、拖放和保存检查。临时占用等待，手动改队、离开或换号即停。换队完成显示「已换好」，已核对且同队时显示「已是推荐队」。不按挑战。隐藏时重新测量悬浮条尺寸，手机高科技菜单避让，保留偏好。
- 两个浏览器分别运行 29 个场景。运行方式为 `node tests/picker407.test.cjs candyrestore`，可替换最后一项为下列场景之一。设置环境变量 ENGINE407 为 firefox 切换浏览器。覆盖已有满队、形态冲突、调序、重绘、手动接管、锁定、余次用完和野生异色。旧测试的空白格子替换为分层活动面板，加入移出和互换回执。
- 场景名为 candyfullrepeat blocfullrepeat candyreorder blocreorder candyready blocready candywild blocwild candyspent blocspent candyrestore blocreplace candymodal blocrestore candymanual blocmanual candydelay candyoff candychange candyleave candycancel candylocked candyvisible blocvisible blocchange blocoff blocdelay blocleave bloclocked。
- 在隔离浏览器加载当日游戏公开脚本 app.9c5cbb99cb.js、真实样式和原生编队，隔离副本的重新渲染只刷新活动页。离线图片占位，使用临时浏览器存储，阻断外网与开战。新用户脚本无缓存恢复活动页，两浏览器各 390×844、820×1180、1280×800，12 组都只打开和关闭一次，原生队员、格子顺序与保存回执一致。核对改队按钮命中、退出活动和高科技菜单展开。另通过时钟、双 HUD、交换回归、Chrome 包和脚本规划页检查、桌面 Firefox 临时安装。手机平板是触屏尺寸模拟，未在玩家设备安装或开战，未做正式签名。
- 页面已有完整本地快照时，换队从扩展存储取 5 个键，原为 7 个。使用相同样本、空方案缓存做 24 次结构化复制，中位 1.4421 毫秒降至 0.0018 毫秒。仅说明减少一次重复搬运，不代表整体耗电下降。两轮核心回归在 release/4.0.10 集成后执行。
- 需求 27 复修。17、24、33、65 补充三种尺寸、逐页合并、团体战档位、交易发布前预测。87、88 登记工程交接和孵化屋，尚未随本版交付。
