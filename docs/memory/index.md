# 项目知识入口

从仓库根运行 python scripts/knowledge.py 糖厂 配队。多词取交集，无命中先拆词或换别名。默认只返回少量片段，路径与行号用于核实原件。历史记录不代表当前状态。

|模块|检索词|源码入口|测试入口|
|---|---|---|---|
|糖厂|糖果工厂 糖厂 CF312 TEAM313 CF314 CF315 CF313|src/candy-engine.js src/cf.js src/bg.js|src/test-team313.cjs src/test-cf313.cjs src/test-cf314.cjs src/test-cf314-browser.cjs src/test-cf315.cjs src/test-cf315-picker.cjs|
|挂机|挂机 乘客 车头 轮换|src/drive.js src/drive-auto.js|src/test-training-scores.cjs|
|地下|地下 UG252 挖掘|src/calc.js src/game.js|src/test-ug252.cjs|
|游戏厅|游戏厅 投珠 弹珠 ARC218|src/app.js src/game.js|scripts/test-reels218.cjs|
|传说|传说 游走 换队|src/game.js src/app.js|src/test-roam222.cjs|
|异色|异色 狙击 野生 WILD312|src/app.js src/game.js|src/test-wild-special.cjs|
|存档|存档 换号 冲突 备份|src/vault.js src/save-worker.js|src/test-vault130.cjs|
|首领|首领 BOSS 离线 AWAY306|src/away310.js src/evtworker.js|src/test-away306.cjs|
|方块|方块 扩搜|src/bloc.js src/blocworker.js|src/test-bloc-search219.cjs|
|农场|农场 树果|src/farm150.js src/farm-worker.js|src/test-farm160.cjs|
|对战塔|对战塔 爬塔|src/tower.js|src/test-tower174.cjs|
|培养|培养 经验 喂糖 吃糖线 浮动 candyPlan|src/training140.js src/calc.js src/app.js src/game.js|src/test-training-scores.cjs src/test-candy-float318.cjs src/test-candy-green-line.cjs|
|高科技|高科技 好友 配队 闪光狙击 缩放 平板 手机 跳动|src/hitech319.js src/app.js src/game.js src/hud-health.js src/hud-style.js|src/test-hitech319.cjs src/test-no-jump314.cjs|
|市场|市场 交易|src/market221.js|src/test-market-regions210.cjs|
|性能|性能 缓存 耗时|src/cache.js src/hud-perf.js|src/test-performance-lifecycle.cjs|

- 反馈与进度见 [账本](../../REQUESTS.md) 和 [交接](../../HANDOVER.md)，按编号查询默认优先显示最新账本记录。
- 机制见 [参考](../../AFK-REFERENCE.md) 与 [需求](../../REQUIREMENTS.md)。用 --kind 机制、需求、故障、测试、性能、源码、进度、验收 限定范围。故障与性能为关键词筛选。
- --check 校验入口并刷新，--stats 查看本机累计输出量，--show 生成离线演示页。详见 [操作说明](usage.md)。
