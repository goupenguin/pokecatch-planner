# 项目知识入口

从仓库根运行 python scripts/knowledge.py 糖厂 配队。多词取交集，无命中先拆词或换别名。默认只返回少量片段，路径与行号用于核实原件。历史记录不代表当前状态。

|模块|检索词|源码入口|测试入口|
|---|---|---|---|
|VX449|首领 满队 换队 火焰鸟 回执 洛托姆 游走 天气 糖厂 结算 减算 11 13 17 25 27 52 58 59 68|chrome/cf.js chrome/core.js chrome/game.js chrome/worker.js|QA-4.0.47.md QA-VX449-status.md tests/footer451.ui.cjs tests/filled449.ui.cjs tests/nonbattle449.test.cjs tests/pay449.test.cjs|
|VX448|糖厂 逐位比较 洛托姆 换队 结算 差分 1000 省电 09 11 13 17 20 25 27 58 68|chrome/app.js chrome/candy-worker.js chrome/cf.js chrome/core.js chrome/game.js chrome/grad-view403.js chrome/graduation403.js chrome/idle416.js scripts/qa-diff448.cjs docs/memory/randomness.md docs/memory/parallel.md|QA-4.0.46.md tests/away441.test.cjs tests/idle416.test.cjs tests/receipt447.test.cjs QA-VX448-hud.md QA-VX448-legend.md QA-VX448-material.md QA-VX448-roster.md QA-VX448-status.md tests/candy448.test.cjs tests/hud448.ui.cjs tests/index448.test.cjs tests/legend448.ui.cjs tests/material448.test.cjs tests/reading448.ui.py tests/roster448.test.cjs tests/rotom448.test.cjs tests/settle448.test.cjs|
|VX445|VX446 VX447 自动换队 糖厂 方块 进页 保存 慢帧 野生异色 图鉴 育种 弹珠 天气 宝石 减算 恢复 检索 07 11 17 18 26 27 55 56 59 60 68 74 77 78 79 80 81 87 89|chrome/app.js chrome/calc.js chrome/compute.js chrome/core.js chrome/game.js chrome/grad-view403.js chrome/pichu.js chrome/save-worker.js scripts/classic-build.cjs scripts/data445.cjs scripts/knowledge.py scripts/qa-parallel.cjs scripts/qa-ui443.cjs docs/memory/parallel.md docs/memory/randomness.md|QA-4.0.45.md QA-VX445-status.md QA-VX445-data.md QA-VX445-gems.md QA-VX445-ledger.md QA-VX445-menu.md QA-VX445-perf.md QA-VX445-throughput.md QA-VX445-weather.md QA-VX445-wild.md QA-VX446-clean.md QA-VX446-dex.md QA-VX446-eggs.md QA-VX446-pachi.md QA-VX446-raid.md QA-VX446-runner.md tests/archive/test-rescue102.cjs tests/archive/test-stone108.cjs tests/archive/test-w31.cjs tests/breed446.test.cjs tests/data445.test.cjs tests/dex446.ui.cjs tests/gems445.bench.cjs tests/gems445.official.cjs tests/gems445.test.cjs tests/ledger445.py tests/menu445.test.cjs tests/menu445.ui.cjs tests/pachi446.test.cjs tests/pachi446.ui.cjs tests/perf445.test.cjs tests/perf445.ui.cjs tests/picker441.ui.cjs tests/raid446.test.cjs tests/raid446.ui.cjs tests/runner446.ui.cjs tests/throughput445.test.cjs tests/weather445.perf.cjs tests/weather445.test.cjs tests/weather445.ui.cjs tests/wild445.bench.cjs tests/wild445.official.cjs tests/wild445.test.cjs tests/breed446.ui.cjs tests/crew440.test.cjs tests/entry447.ui.cjs tests/receipt447.test.cjs tests/picker407.test.cjs|
|VX444|需求 89 交换 培养 差值 推币 机台 化石 晶洞 塔蛋 详情 09 17 22 25 65 71 73 75 76 80 82 85|chrome/game.js chrome/core.js chrome/grad-view403.js chrome/push425.js chrome/trade428.js docs/memory/randomness.md|QA-4.0.44.md QA-VX444-status.md tests/nav444.ui.cjs tests/eggs444.test.cjs tests/fossil444.test.cjs tests/rewards444.ui.cjs tests/picker441.ui.cjs tests/receipt444.test.cjs tests/receipt444.ui.cjs tests/slots444.test.cjs tests/priority444.test.cjs tests/priority444.ui.py tests/push444.ui.cjs tests/trade444.ui.cjs tests/trade428.test.cjs|
|VX443|提速 并行 乘客 首领 悬浮条 误触 换队 平板 11 17 25 27 44 68 84 87|chrome/app.js chrome/calc.js chrome/game.js scripts/qa-core441.cjs scripts/qa-ui443.cjs scripts/qa-release443.cjs docs/memory/parallel.md|QA-4.0.43.md tests/press443.test.cjs tests/panel443.test.cjs tests/ups443.test.cjs tests/riders443.test.cjs tests/hud443.ui.cjs tests/boss443.ui.cjs tests/pages443.ui.cjs tests/qa-release443.test.cjs tests/qa-ui443.test.cjs tests/picker441.ui.cjs|
|VX442|省电 降耗 超级石 绿线 喂糖 每日 统计 接管 43 44 68 84 87 89|chrome/app.js chrome/core.js chrome/calc.js|QA-4.0.42.md tests/candy442.compare.cjs tests/mega442.ui.cjs tests/panel442.test.cjs tests/summary442.test.cjs tests/owner441.test.cjs tests/owner441.ui.cjs|
|DEV440|并行 开发 协作 索引 交接 87 复发 提速|scripts/qa-parallel.cjs docs/memory/parallel.md|tests/qa-parallel.test.cjs QA-UX440-status.md QA-UX440-parallel.md|
|RULE440|原版 改版 游戏差异 概率 预告 随机 掉落 56 66 72 73 74 75 76 77 78 79 80 81|scripts/game-diff.cjs docs/memory/randomness.md|tests/game-diff.test.cjs QA-UX440-diff.md|
|VX441|红线 黄线 绿线 喂糖 乘客 寄养 43 44 备份 推币 今日待办 地下奖励|chrome/calc.js chrome/app.js chrome/game.js chrome/save-worker.js chrome/pichu.js|QA-4.0.41.md tests/lines441.test.cjs tests/line-switch441.ui.cjs tests/hidden441.test.cjs tests/reuse441.test.cjs tests/idle441.test.cjs tests/roster441.test.cjs tests/backup441.test.cjs tests/owner441.test.cjs tests/rewards441.test.cjs|
|UX440|原生入口 换队 平板 触摸 六档 胜率 逐轮 糖果工厂 方块 投币 过期 版本差异 负载 好友 地下 喂糖 禁用技能 合练 NPC 10 17 25 26 27 29 30 31 33 34 35 43 45 54 56 61 62 65 66 68 83 87 89|chrome/game.js chrome/push425.js chrome/bg.js chrome/core.js chrome/calc.js chrome/grad-view403.js chrome/graduation403.js chrome/market221.js chrome/raid417.js chrome/compute.js chrome/app.js|tests/picker441.ui.cjs tests/crew440.test.cjs tests/grad440.test.cjs tests/road441.test.cjs tests/raidboss440.test.cjs tests/raid440.ui.cjs tests/lend440.ui.cjs tests/hud440.ui.cjs tests/under440.ui.cjs tests/feed440.ui.cjs tests/taste440.test.cjs tests/aim427.test.cjs tests/fold441.test.cjs tests/moves440.test.cjs tests/npc440.test.cjs tests/update431.test.cjs QA-4.0.40.md|
|PERF439|糖厂 工厂 缓存 战斗 对手 单线程 速度 20秒 禁招 复算 技能 12 13 14 17 68|chrome/candy-engine.js chrome/candy-worker.js chrome/grad-view403.js|tests/perf434.test.cjs tests/replay415.test.cjs tests/replay404.test.cjs tests/order408.test.cjs QA-4.0.39.md|
|CASH438|游戏厅 商店 兑换 代币 差额 余额 推币 净收益 石头 进化石 24 37 67 70 72|chrome/push425.js chrome/save-worker.js chrome/game.js|tests/shop438.ui.cjs tests/push437.ui.cjs tests/push426.ui.cjs QA-4.0.38.md|
|UI437|推币机 手机 按键 遮挡 接管 奖励 空格 回车 单枚 24 34 67 69 84|chrome/push425.js chrome/game.js|tests/push437.ui.cjs tests/push425.ui.cjs tests/push426.ui.cjs QA-4.0.37.md|
|COIN436|推币机 逐枚 落盘 瞄准 中线 飞行时间 扣款 暂停 34 35 36 69 70 71|chrome/push425.js|tests/push425.ui.cjs tests/aim427.test.cjs tests/push426.ui.cjs QA-4.0.36.md|
|TIME435|存档 日期 昨天 时间 挂机 更新时间 备份 读取时间 13 48 50 67|chrome/core.js chrome/save-worker.js chrome/game.js chrome/glue.js chrome/app.js chrome/grad-view403.js|tests/time435.test.cjs tests/backup421.test.cjs QA-4.0.35.md|
|PERF434|糖果工厂 复算 加算 合练 缓存 逐回合 20秒 性能 05 12 13 14 17|chrome/candy-engine.js chrome/candy-worker.js chrome/cf.js|tests/perf434.test.cjs tests/replay415.test.cjs tests/replay404.test.cjs QA-4.0.34.md|
|SKILL433|方块 技能 禁招 选招 禁用技能 当前 全开 通用 调招 收益 09 12 67 68 89|chrome/bloc.js chrome/graduation403.js chrome/grad-view403.js|tests/moves433.test.cjs tests/combat432.test.cjs QA-4.0.33.md|
|SKILL432|形态 招式 禁招 禁用技能 学习等级 学招 彩粉蝶 花洁夫人 樱花儿 阿尔宙斯 选招 12 17 54 68 89|chrome/bloc.js chrome/core.js chrome/calc.js chrome/tower.js chrome/giant-engine.js scripts/combat-table432.cjs|tests/combat432.test.cjs QA-4.0.32.md|
|UPDATE431|更新 自动更新 油猴 浏览器 版本 下载 固定地址 Firefox Chrome 53 54 56|chrome/bg.js chrome/app.js scripts/classic-build.cjs|tests/update431.test.cjs QA-4.0.31.md|
|TASTE430|口味 彩虹 方块 预览 重抽 剩余 动态 45 46 67|chrome/game.js chrome/calc.js chrome/core.js chrome/app.js|tests/taste430.test.cjs tests/taste430.ui.cjs QA-4.0.30.md|
|CANDY429|绿线 喂糖 分配 库存 升阶 挂机 练级 车头 41 42 43 44 67|chrome/calc.js chrome/game.js chrome/app.js chrome/save-worker.js|tests/candy429.test.cjs tests/candy429.ui.cjs tests/feed413.test.cjs QA-4.0.29.md|
|NPC428|交换 NPC 确认窗 挂单 成交 概率 预报 时间 61 65 67|chrome/trade428.js chrome/game.js chrome/save-worker.js chrome/core.js|tests/trade428.test.cjs tests/trade428.ui.cjs tests/npc409.test.cjs tests/npc-ui409.test.cjs QA-4.0.28.md|
|PUSH427|推币机 时机 逐枚 落点 3D 代币 返还 省电 投币口 35 69 70 71|chrome/push425.js|tests/aim427.test.cjs tests/push425.ui.cjs tests/push426.ui.cjs QA-4.0.27.md|
|PUSH426|推币机 游戏厅 逐枚 空投 奖励 台面 净收益 胡地进化石 36 69 70 71 72|chrome/push425.js chrome/game.js chrome/core.js chrome/save-worker.js|tests/push426.ui.cjs tests/push425.ui.cjs tests/arc424.ui.cjs QA-4.0.26.md|
|PUSH425|推币机 游戏厅 逐枚 自动 投币 回收 停止 原生 扣款 34 36 69 84|chrome/push425.js chrome/game.js chrome/core.js|tests/push425.ui.cjs tests/arc424.ui.cjs tests/slot423.ui.cjs QA-4.0.25.md|
|ARC424|游戏城 金币 预算 重复面板 推币机 弹珠 模拟本金 连转 38 40 24 13 73|chrome/game.js|tests/arc424.ui.cjs tests/arc424.test.cjs tests/slot423.ui.cjs QA-4.0.24.md|
|SLOT423|游戏厅 游戏城 一键老虎机 预算 结算 追闪 巨人洞窟 停轮 39 40 23 58 73|chrome/game.js|tests/slot423.test.cjs tests/slot423.ui.cjs tests/archive/test-casino-money312.cjs tests/archive/test-slots182.cjs QA-4.0.23.md|
|EGG422|孵化屋 培育屋 亲本 图鉴 长按 搜索 蛋序 皮丘 88 60 67 13|chrome/game.js chrome/pichu.js|tests/nursery422.test.cjs tests/nursery422.ui.cjs tests/archive/test-egg316.cjs QA-4.0.22.md|
|SAVE421|Google Drive 存档 备份 半小时 训练家 断网 本机 48 49 50 51 13|chrome/vault.js chrome/game.js chrome/app.js|tests/manual421.test.cjs tests/backup421.test.cjs tests/archive/test-drive-auto.cjs QA-4.0.21.md|
|HUD420|喂糖残留 平板 安卓 火狐 省电 换队 胜率 13 25 27 43|chrome/game.js|tests/hud420.test.cjs tests/hud413.test.cjs tests/feed413.test.cjs tests/picker407.test.cjs QA-4.0.20.md|
|LIST419|方块 糖厂 培养排序 选中 合练 奖励 17 08 04 05|chrome/grad-view403.js chrome/app.js|tests/list419.test.cjs tests/reward406.test.cjs tests/list408.test.cjs QA-4.0.19.md|
|IDLE418|15分钟 空闲预计算 11 13 15 16 17 23 24 25 62 63 68 地下十场 对战塔 同速胜率 火狐 培养对比|chrome/game.js chrome/idle416.js chrome/tower.js chrome/turn-order.js chrome/view140.js chrome/training140.js chrome/hud-style.js chrome/evtworker.js chrome/core.js chrome/app.js|tests/idle418.test.cjs tests/tower418.ui.cjs tests/order408.test.cjs QA-4.0.18.md|
|RAID417|超级团队战 团体战 六档 预告 首领 胜率 缓存 33 15 24 29 32 64 67 68|chrome/raid417.js chrome/game.js chrome/evtworker.js chrome/core.js chrome/calc.js chrome/app.js|tests/raid417.test.cjs tests/raid417.ui.cjs QA-4.0.17.md|
|IDLE416|离开模式 15分钟 预计算 缓存 低电 让路 15 13 14 17 23 25 27 39 活动页遮挡 休眠 抢地图 关闭键|chrome/idle416.js chrome/game.js chrome/grad-view403.js|tests/idle416.test.cjs tests/picker407.test.cjs tests/raid-clock416.test.cjs QA-4.0.16.md|
|CF415|糖厂 实战层数 88 90 逐趟奖励 换队复用 20秒|chrome/candy-worker.js chrome/candy-engine.js chrome/cf.js chrome/grad-view403.js chrome/game.js|tests/replay415.test.cjs tests/order408.test.cjs QA-4.0.15.md|
|HUD414|喂糖后残留、平板胜率窗、后台恢复和手动顺序|chrome/game.js|tests/hud413.test.cjs tests/feed413.test.cjs QA-4.0.14.md|
|HUD413|胜率悬浮窗、遮挡、喂糖与长按|chrome/game.js|tests/hud413.test.cjs tests/feed413.test.cjs QA-4.0.13.md|
|FAST412|换队提速、锁定暂停、详情与触屏回归|chrome/game.js|tests/fast412.test.cjs tests/picker407.test.cjs QA-4.0.12.md|
|PICK411|换人 原生 方块 糖厂 追闪 27|chrome/game.js chrome/hud-style.js|tests/picker407.test.cjs tests/priority411.test.cjs QA-4.0.11.md|
|PICK410|自动换队 27 方块 糖厂 恢复页面 手动接管 22 25|chrome/game.js chrome/hud-style.js chrome/core.js|tests/picker407.test.cjs tests/hud408.test.cjs QA-4.0.10.md|
|NPC409|世界交换 挂单 接单 行情 异色 订单 65 66 67|chrome/core.js chrome/save-worker.js chrome/market221.js chrome/game.js|tests/npc409.test.cjs tests/npc-ui409.test.cjs QA-4.0.9.md|
|培养单表|OWN406 GAIN406 HUD405 HUD408 SIM408 未开放 联合培养 同速 弹窗|chrome/grad-view403.js chrome/graduation403.js chrome/candy-worker.js chrome/candy-engine.js chrome/hud-style.js chrome/game.js|tests/list408.test.cjs tests/order408.test.cjs tests/hud408.test.cjs QA-4.0.8.md|
|进场配队|PICK406 PICK407 HUD405 时钟 误触 搜索|chrome/game.js chrome/core.js|tests/picker407.test.cjs tests/hud407.test.cjs QA-4.0.7.md|
|培养收益|GAIN406 ORDER406 PERF406 免费换位 库存 换下 冲突|chrome/graduation403.js chrome/grad-view403.js chrome/bloc.js|tests/reward406.test.cjs QA-4.0.6.md|
|今日收益|GAIN405 NAV405 PERF405 糖厂 逐只 层数 材料 换机|chrome/grad-view403.js chrome/graduation403.js chrome/candy-worker.js chrome/candy-engine.js|tests/daily405.test.cjs QA-4.0.5.md|
|逐趟复核|SIM404 CANDY026 糖厂 断点 缓存 复核|chrome/cf.js chrome/candy-worker.js chrome/bg.js chrome/grad-view403.js|tests/replay404.test.cjs QA-4.0.4.md|
|今日培养|GUIDE403 DELIVERY403 合练 方块 糖厂 普通 异色 当前实包|chrome/graduation403.js chrome/grad-view403.js chrome/cf.js chrome/evtworker.js scripts/classic-build.cjs|tests/graduate403.test.cjs QA-4.0.3.md|
|引擎|战斗引擎 统一引擎 麻痹免疫 僵局 预计算 v0631|src/engine/engine-core.js scripts/precompute-static.cjs|tests/m0-m2.test.cjs|
|糖厂|糖果工厂 糖厂 平均最优解 今日最优解 主队 保闪|src/core/solvers/candy-factory.js src/workers/sim-worker.js|tests/m0-m2.test.cjs tests/batch-b-m3-m7.test.cjs|
|地下|地下 好友借用 掉落加成 晶洞 石板 化石|src/core/solvers/underground.js src/core/save-slim.js|tests/m0-m2.test.cjs tests/batch-b-m3-m7.test.cjs|
|团战首领|异色团战 首领 好友借用 大比鸟 胜率 一队通吃|src/core/solvers/raid-boss.js src/core/solvers/team-legality.js|tests/m0-m2.test.cjs tests/batch-b-m3-m7.test.cjs|
|异色|异色 狙击 全自动 默认模式 洛托姆 南瓜精 天气对比|src/core/solvers/shiny-snipe.js src/core/pichu.js|tests/m0-m2.test.cjs tests/batch-b-m3-m7.test.cjs|
|存档|存档 换号 备份 三槽 本地快照 热更新 FriendLend|src/core/save-slim.js src/storage/local-vault.js src/core/remote-config.js src/workers/save-worker.js|tests/m0-m2.test.cjs tests/batch-b-m3-m7.test.cjs|
|方块|方块 红蓝优先 16首领 cardStats 神秘糖 口味狙击|src/core/solvers/pokeblock.js|tests/m0-m2.test.cjs tests/batch-b-m3-m7.test.cjs|
|对战塔|对战塔 爬塔 后备 最少经验糖 四周前瞻|src/core/solvers/battle-tower.js src/core/solvers/forecast.js|tests/m0-m2.test.cjs tests/perf-benchmark.test.cjs|
|培养|培养指南 先培养谁 糖果预算 满级接力 一宠多用 绿线|src/core/solvers/cultivation.js src/core/stats-candy.js|tests/m0-m2.test.cjs tests/batch-b-m3-m7.test.cjs|
|老虎机与前瞻|老虎机 极速停轮 弹珠 推币 前瞻 megaNext|src/core/casino-slot-planner.js src/content/slot-turbo.js src/core/solvers/forecast.js|tests/perf-benchmark.test.cjs tests/batch-b-m3-m7.test.cjs|
|界面架构|高科技 面板 悬浮条 原生卡片 精灵图标 经典原版 构建|src/content/bootstrap.js src/content/hud.js src/content/sidebar-nav.js src/content/native-cards.js src/ui/mon-icon.js src/panel/panel-app.js src/panel/legacy-app.js scripts/build.cjs|tests/m0-m2.test.cjs tests/batch-b-m3-m7.test.cjs|
|市场交换|市场 交易 交换建议 NPC上架|src/core/trade-advisor.js src/core/decisions.js|tests/batch-b-m3-m7.test.cjs|
|性能缓存|性能 缓存 指纹 闲时深算 Worker|src/core/result-cache.js src/core/idle-scheduler.js src/bridge/actions.js src/background/bg-service.js|tests/m0-m2.test.cjs tests/perf-benchmark.test.cjs|

- 反馈与进度见 [账本](../../REQUESTS.md) 和 [交接](../../HANDOVER.md)，按编号查询默认优先显示最新账本记录。
- 机制见 [参考](../../AFK-REFERENCE.md) 与 [需求](../../REQUIREMENTS.md)。用 --kind 机制、需求、故障、测试、性能、源码、进度、验收 限定范围。故障与性能为关键词筛选。
- --check 校验入口并刷新，--stats 查看本机累计输出量，--show 生成离线演示页。详见 [操作说明](usage.md)。

## 三端更新和发布校验（4.0.31 起）

- 照常构建并验收安装包，候选包在 side 分支单独提交一次 `[draft]`。随后运行 `node scripts/classic-build.cjs --pin`，核对该提交里的三份文件和已测安装包完全一致后再写入 `version.json` 的固定下载路径。补交清单和验收记录到 `[ready]`。不要把安装包换掉再沿用旧提交号。
- 正式合并前后运行 `node scripts/verify-release.cjs --require-pin`。完整克隆会比较指向的提交内的文件，无历史的源代码副本仍可复核本地包及清单。发布后再用 `python scripts/check-downloads.py` 逐个检查固定地址。旧版 Firefox 仍查原来的 updates.json 和主线 XPI，浏览器使用 SHA-256 校验。新面板核对同一版的清单后给出固定地址。脚本管理器的两个自动更新地址继续跟随主线。
- 运行版本取浏览器或已载入的脚本。解压版只重新载入已替换且版本更高的目录，脚本版在游戏页活动时检查。Firefox Nightly 的未签名包不保证浏览器自动安装。参见 [Firefox 更新](https://extensionworkshop.com/documentation/manage/updating-your-extension/)、[签名和分发](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/)、[Chrome runtime](https://developer.chrome.com/docs/extensions/reference/api/runtime) 和 [脚本管理器元数据](https://www.tampermonkey.net/documentation.php#meta:updateURL)。
