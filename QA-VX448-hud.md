# VX448 · 19、20、21 离线核验

共享工作树基线 7f20820。Chromium、Firefox 各跑 390×844、820×1180、1280×800，使用合成页面和模拟存档。未接入真实游戏、私人资料或安卓设备。

- 19 通过。hud408.test.cjs 验证旧组件共存、重绘、独立开关和弹窗收起。其 820 用例实际在旧模块后重新注入 game.js，不能证明首次启动时旧模块先加载。
- 20 部分通过。hud407.test.cjs 的重叠选择框、触摸、键鼠、拖动、重新注入均通过。hud448.ui.cjs 展开后只有一个悬浮条手动重置按钮，无自动启动。工具卡片单独在空白 iframe 加载 app.js 原有 resetCard 和事件处理，正常点击设置与手动重置分别收到 show-autoreset 和 reset。
- **20 新回归失败 6/6**。模拟 rst.why 为活动，重绘后 #pcpreset 已标 aria-disabled=true，按坐标轻触仍收到第二条 reset。仅证明请求发出，未执行游戏端动作。chrome/app.js 约 238 行委托点击取到按钮后，在设置 RESETMSG 前改为 `if(!b||b.getAttribute('aria-disabled')==='true')return;`。仅在内存替换这处判断复测，六组均通过，正常与禁用各点一次合计请求从 2 降至 1。可同时在 resetCard 约 230 行保留 aria-disabled 并加原生 disabled。保留游戏端实时复核。运行文件未改，合入后重跑新测试。
- 21 通过。hud448.ui.cjs 合成详情重绘 40 次，旧口味条隐藏，名字、头像、升阶按钮均在视口内且中心命中。taste430.ui.cjs 的同名、异色、未知来源和 120 次刷新无误点或写档，taste440.ui.cjs 的新版口味展开、三颗预览和窄屏宽度通过。

复跑时将 PCP_PLAYWRIGHT 指向本机匹配浏览器的 Playwright，ENGINE407 分别设 chromium 和 firefox。用 node 运行 tests 下上述五个脚本，taste430.ui.cjs 另依次传宽度 390、820、1280。未测整机功耗、真实扩展跨域通信或长期挂机。

集成复验 4.0.46 已加原生 disabled 和事件委托拦截，双浏览器三宽共 6/6 通过，每组只发一次正常重置。以上失败为修改前记录。
