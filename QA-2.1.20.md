# 2.1.20 · 长挂 HUD
基线 753f2c3，资讯 84d32c8。PEN-EGG-SOURCES 已在 2.1.19，UG218 与 ARC218 继续保留实机缺口。H220、R220、PERF220 修改 game、HUD 和三份清单。test-health220 模拟 320px 放电、充电断开、下降、卡住、保护、换号、自定义。test-resume220 复核已有管家，11 项排除通过，不重放动作。捕捉球外观不影响概率，无已核实库存。模拟无法证明手机可用电池接口、真实掉电或安卓签名。
时钟任务周期 1→5 秒，连续前台一小时调度理论 3600→720；性能行复用已有计数，每20秒额外 fastSave 1→0。样式从 game.js 移出约 3.2 万字符，合并写入。新增监测有成本，不等同于整体耗电降低。

候选 4a380e2，集成 762cbeb。两轮各 11 项通过（resume220、health220、hud201、mhud214、economy110、recovery20、roam219、background-pause、pilot108、night29、performance-lifecycle）。另验 mhud01/29/30、hudspots214、w7-hud、night-058、pilot106。035 和 pilot7 的截取测试补齐依赖后通过。桌面 Firefox 实装、地下 duplicate/dispatch/interrupt 通过。两包各 73 文件，指南核对 36 阶段、6 方案和 95 行，哈希见 AFK-GUIDE。无开放 PR，四项 draft 延期。
verify-release --tests --baseline 全量未通过，重跑记录 49 个 case，默认 old/bloc.js 缺失及 jsdom 未安装，另用上一版目录跑 bloc-search219 共 192 例、隔离安装 jsdom 后 breed-compact 通过。w7-perf 仍缺私人 save/save-real.json，未索取。安卓真机、长挂、签名未验。
性能门槛未过。首页/收益页各 5 次短测 0.7→0.7 / 0.1→0.2 ms；扩大到各 500 次交替顺序，78.1→83.6 / 14.3→14.6，反序 82.8→82.3 / 12.3→13.5 ms。乘客 18 万次 100/721 只墙钟 17.22→16.55 / 56.49→57.49 ms，CPU 15→0 / 15→16 ms 粒度不足。app/core/calc 与基线相同，后续单独剖析构建与轮换。game.js 净减 220 行，新增两个独立模块，功能增加后双包各增 4061 字节。
