# AWAY309 · 3.0.9

基线 7f07d21，接续 AWAY308。官网 app.34dfb8a4eb.js，合成队伍，chrome 下 node ../src/replay-capture305.cjs session-模式 官网脚本路径。cold 取保存时刻，team（模拟队尾移出复原，不含界面事件）、reenter（两次重进地图）、pause 均取保存前 1234ms，advance 改为前 321ms。visibilitychange 与 beforeunload 均可调用 Ht 重写 lastTick。两个起点的旧回放复测各 100 次。不能据此承诺线上锁定。RULE-PLUGIN-027 维持观察，不自动操作队伍或关页。

Chromium 独立扩展 verify-away309.cjs 验证两档、刷新、模拟到点与返回。test-away306.cjs 验证四档切换。计时页可见每秒刷新，隐藏停止刷新，恢复按绝对时刻计算。无新增游戏轮询。安卓后台冻结、真实游戏账号和签名未验。
