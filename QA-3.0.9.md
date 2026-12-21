# AWAY309 · 3.0.9

基线 7f07d21，接续 AWAY308。官网 app.34dfb8a4eb.js，合成队伍，chrome 下 node ../src/replay-capture305.cjs session-模式 官网脚本路径。cold 取保存时刻，team（模拟队尾移出复原，不含界面事件）、reenter（两次重进地图）、pause 均取保存前 1234ms，advance 改为前 321ms。visibilitychange 与 beforeunload 均可调用 Ht 重写 lastTick。两个起点的旧回放复测各 100 次。不能据此承诺线上锁定。RULE-PLUGIN-027 维持观察，不自动操作队伍或关页。

Chromium 独立扩展 verify-away309.cjs 验证两档、刷新、模拟到点与返回。test-away306.cjs 验证四档切换。计时页可见每秒刷新，隐藏停止刷新，恢复按绝对时刻计算。无新增游戏轮询。安卓后台冻结、真实游戏账号和签名未验。

## 集成记录

cec007f 与 EGG308 / UG308 合入 bd14fb3。交接 7f39621，RULE-PLUGIN-027 未见新许可。官网脚本 natural 下 control 两次、order 一次均第 48 球，time 提前 1ms 第 2 球。只读合成回放，不代表用户实战。

两轮 verify-away309、away306、benefit308、catch305、egg305、egg308、shiny306、ug302、ug308 通过。手机配置 125 项各 19.644 / 19.511 秒。Firefox 桌面 XPI 安装及地下中断回执通过，未单独验证 Firefox 计时页。旧 boss-stage 使用 cx.won，按 calc.js 和 core.js 改为 cx.caught 后两轮通过。旧 0413 文案断言改核对 50% 和 90% 球数通过。两项在 3.0.8 同样失败。全历史重跑停于 bloc-search219 缺 old/bloc.js，已接入 --baseline 参数并单独指定 3.0.8 复测 192 组通过，未跑完其余历史项。

方块调用 132288 → 132288，CPU 1121000 → 1113000。乘客重复检查 0 → 0。首页 0.5 → 0.6ms，收益页 0.1 → 0.1ms。三次复测首页比 1.29、0.67、0.67，收益页均 1。计时未启用时无新定时器。未证实整体减算 20%，后续需累积多次页面构建测量以减少时钟量化误差。复核挂机默认开关、车头、轮换、任务恢复、兑换和游戏日规则未改。
