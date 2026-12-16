# 1.6.7 产蛋结果和分时复用

2026-12-16。游戏 0.6.251。所有数据来自公开脚本、本地合成存档与模拟页面。未登录玩家账号，未出售或消耗实际库存。

## C02 产蛋和孵化

公开入口 boot.js 指向 app.242da9ca97.js。该包 SOLO 为真，eggServer 在单机配置下返回假。这个条件和断网不同。按 node src/verify-egg166.cjs 加脚本路径，把客户端异色函数和插件实际输出逐格比较。两位虚拟训练家各 12,000 颗，四种条件共 96,000 项相同。原形态测试 180,000 项通过。异色与特殊形态在同一序号使用不同的判定值。

- 已入槽优先采用保存的 so 或 shiny。缺少可靠序号不下定论。旧蛋特殊亲本倍率也按客户端分支处理。
- 新蛋依次按普通 1/512，普通加靛莓 1/256，异色亲本 1/16，异色亲本加靛莓 1/8。每颗只按实际被选中的产蛋亲本读取一列。
- 第 1 颗表示入槽总序号 1。奖励蛋会占序号。游戏改变结算模式、存档回滚或总序号缺失时必须复核。预读可能违反游戏规则。

## A02、C09 分时

保留上一班次的两段车头和切换点。时间进入下一段直接取计划中对应车头。分时收益模型只在游戏日、时段、实收、目标、班长、解锁、账号或可用车头集合变化时重评。首位变化、队伍变化会重新核对可用性。成员缓存只存位置和资格字段，执行时用当前快照，不复用旧存档的队伍对象。分时计划保留在内存，页面重载会重建。

## F03 计算量

运行 node src/benchmark-reuse166.cjs 上版目录 chrome。与 1.6.5 同一批合成数据交替运行，每轮预热两次，再取七次中位，独立运行三轮。下表耗时是三轮中位数，单位为 CPU 毫秒。降幅按每轮成对计算后取中位数。轮换采用真实评分表，每批 60 次，含 12 份经验变化快照。蛋序是 1,000 次重复读取。

| 路径 | 上版 | 新版 | 降幅中位 | 三轮降幅范围 |
| --- | ---: | ---: | ---: | ---: |
| 100 只分时 | 7.074 | 0.572 | 91.5% | 90.7% 至 91.9% |
| 721 只分时 | 41.934 | 1.390 | 95.8% | 94.4% 至 98.3% |
| 100 只轮换 | 18.912 | 9.098 | 48.9% | 41.1% 至 63.2% |
| 721 只轮换 | 60.489 | 29.863 | 50.6% | 49.9% 至 55.7% |
| 重读同一蛋序 | 10.966 | 0.545 | 95.3% | 94.1% 至 95.4% |

分时每轮 552 次调用中，完整候选名单构建从 552 次降至 1 次。命中时仍逐项比较资格字段，再关联新快照。首次运算、全量变更和整机续航不能套用这些比例。额外测试覆盖换号、成员保护、地下临时占用、解除占用、多个异色判定字段和窄屏展开。

### 合并说明

保留 1.6.6 的专用复投入场、游戏城换币和糖果工厂属性预演。手动操作停转、开销预算与进度检查沿用。新功能不会因打开饲育屋或查看分时而自动启用复投。无自动下注或出售实机测试。修正旧的 test-forecast100.cjs 对计数器对象缺少 frontHits 的断言，新增断言要求该值也必须为 0。历史实验脚本保留，部分依赖旧目录或个人存档，不计入发布测试。

检查命令包括 node src/test-reuse166.cjs、node src/test-egg-ui167.cjs、node src/test-forecast100.cjs 及 node src/test-exact165.cjs。发布检查沿用 1.6.5 的 57 组，增加上述前三项和 test-cycle166.cjs。手机 320 像素模拟页面能展开 24 行结果。不能推断安卓设备后台恢复、双设备冲突和整夜功耗已通过。Firefox Android Nightly 未签名，旧签名包保留。

### 与 1.6.6 合并后复测

另对照 SHA-256 为 fd52335398d75215b7179096938b5bb64c5bf62fb5a2a94898ffcfc2c1d2f93e 的 1.6.6 安装包。沿用相同的三轮测试法，旧值和新值分别为各自三轮耗时中位数，降幅按每轮成对计算后取中位数。

| 项目 | 1.6.6 毫秒 | 1.6.7 毫秒 | 配对降幅中位 |
| --- | ---: | ---: | ---: |
| 100 只分时 | 8.099 | 0.927 | 90.7% |
| 721 只分时 | 31.622 | 1.402 | 95.5% |
| 100 只评分轮换 | 15.718 | 9.477 | 34.9% |
| 721 只评分轮换 | 56.562 | 28.412 | 55.5% |
| 重读同一蛋序 | 8.769 | 0.410 | 95.3% |
| 100 只旧版无评分路径 | 0.377 | 0.411 | -9.0% |
| 721 只旧版无评分路径 | 0.180 | 0.168 | -11.7% |
| 首页构建 | 2.1 | 2.2 | 9.5% |
| 收益页构建 | 0.4 | 0.4 | 0% |

旧版无评分基准检查 180 次，未载入评分表。该路径和两个页面没有稳定达到 20% 的目标。页面构建只测 Chromium 中同一批五次 HTML 更新，不能当成耗电量。100 只双评分轮换有一轮只降低 7%，不保证每次都达到中位数。
### 本次打包结果

对照 1.6.6 运行 python src/verify-release.py --tests --baseline 旧版解包目录。Chrome 与 Firefox Nightly 各 69 项，文件和摘要一致。61 组通过后，旧版无评分性能检查返回未通过，100 只 0.087 → 0.317 毫秒，721 只 0.364 → 0.281 毫秒。页面用独立基准补测，见上表。另对照 0.6.251 的 108 组糖工候选池和 6,480 场条件战斗，结果一致。未做用户真机安装或实测。

下列为实际运行的 61 组脚本。

- test-103.cjs
- test-104.cjs
- test-bays161.cjs
- test-breed107.cjs
- test-budget106.cjs
- test-cache150.cjs
- test-candy108.cjs
- test-casino-focus164.cjs
- test-cockpit162.cjs
- test-coverage107.cjs
- test-cycle166.cjs
- test-decisions106.cjs
- test-earn162.cjs
- test-economy110.cjs
- test-egg-ui167.cjs
- test-exact165.cjs
- test-farm160.cjs
- test-faults164.cjs
- test-forecast100.cjs
- test-gates140.cjs
- test-idle164.cjs
- test-inbox164.cjs
- test-mobile110.cjs
- test-native140.cjs
- test-navigation105.cjs
- test-pages130.cjs
- test-passenger165.cjs
- test-passengers163.cjs
- test-perf105.cjs
- test-perf107.cjs
- test-perf108.cjs
- test-pichu165.cjs
- test-picker161.cjs
- test-pilot106.cjs
- test-pilot108.cjs
- test-plan105.cjs
- test-power130.cjs
- test-priority105.cjs
- test-progress130.cjs
- test-raid107.cjs
- test-raid108.cjs
- test-replay130.cjs
- test-rescue102.cjs
- test-reserves109.cjs
- test-reset160.cjs
- test-reuse166.cjs
- test-rotation106.cjs
- test-rotation150.cjs
- test-slots105.cjs
- test-slots164.cjs
- test-smart163.cjs
- test-stone108.cjs
- test-strategy108.cjs
- test-tail164.cjs
- test-tower140.cjs
- test-trade107.cjs
- test-trade140.cjs
- test-ug108.cjs
- test-vault130.cjs
- test-wild107.cjs
- test-window110.cjs
