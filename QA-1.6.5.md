# 1.6.5 乘客轮换、分时挂机与刺刺耳核对

2026-12-16。以 main 的 3bee08e、插件 1.6.4 为基线。使用合成数据，不读取玩家存档。

## 产蛋核对 C02

客户端 0.6.251，脚本 app.242da9ca97.js。使用 node src/verify-pichu165.cjs 加本地脚本路径离线对照。三个模拟训练家，各六种亲本设置，每种一万颗，共 180,000 次。每个训练家的三只闪光雷丘加一只闪光百变怪场景各得到 88、86、105 颗特殊形态，目标序号与本地产蛋函数一致。测试固定候选亲本池，不涵盖实际服务器、满槽补发与真实个案。

形态在入槽前计算，异色另算。奖励蛋入槽占序号。窗口从一开始计数，标明产蛋时间和可孵时间。缺总数、待发、满槽和混养时不报确定到点时间。撤下旧卡片里对目标蛋必出异色或普通的推断。多只百变怪时保守提示。只有留下蛋序的记录可回查。旧版模拟不能说明玩家那颗到底发生了什么。

## A02、C09 挂机

- 收藏组优先，组内用原评分页潜力分 70% 和培养分 30%。这是兼顾长期价值与已有进度的默认权重。检查首位不变、保护、地下和工厂占用、同种冲突、多席轮换及跨区。无人到线时不算候补分。
- 按实际班长、固定切换秒数、至多两套组合比较。1,930 组与 217,587,270 次枚举的最优值一致。优化器检查 33,057 个双段分配，另比较单图。零切换耗时的样例中有 219 组优于旧版四舍五入。切换耗时默认 0，真实收益还受玩家队伍和掉落影响。
- 36 个昼夜样例已重新生成。毒属性日夜间每千币假设实收特大 10、神奇 4 时，卡洛斯第 18 章 44 分和第 10 章 16 分，模型估算 13.69 小时一只。

## F03 性能和限制

三轮各取中位数，单位毫秒。前两项是旧基准的 180 次轮换检查 CPU 时间，未加载评分表，不代表完整换人耗时。后两项用 320 像素 Chromium 测页面构建。样本很短，波动较大。

| 项目 | 1.6.4 | 1.6.5 | 耗时降幅 |
| --- | ---: | ---: | ---: |
| 100 只 | 0.591 | 0.456 | 22.8% |
| 721 只 | 0.313 | 0.266 | 15.0% |
| 首页 | 3.0 | 2.2 | 26.7% |
| 收益页 | 0.6 | 0.3 | 50.0% |

未稳定达到每项至少减算 20%。没有测量真机耗电。用户手机整夜恢复、双设备冲突、地下余次与水淹第二队仍待实机验证。安卓 Nightly 包未签名，原签名包未改。

新增完整评分基准 node src/benchmark-rotation165.cjs。100 只首次 5.287 毫秒，51 次复用中位 0.269 毫秒。721 只首次 5.098 毫秒，复用 0.988 毫秒。第二组已有引擎预热。这是新功能的初始数据。

## 发布验证范围

使用中断前保留的 54 组发布测试及新增的 test-exact165、test-passenger165、test-pichu165，CHROMIUM_PATH 指向本地 Chromium，运行 python src/verify-release.py --tests --baseline 旧版目录。两包各 69 个文件，源文件、摘要、36 个昼夜样本、57 组测试和本次性能检查均通过。此次性能检查四项依次为 1.288 → 0.487、0.658 → 0.410、2.8 → 2.1、1.0 → 0.7 毫秒。与独立复跑有波动，以上表为补充。

仓库还保留早期实验脚本。全目录扫描在 test-034.cjs 缺少 SNAP 时中断，另有旧脚本依赖缺失的 work-042/game.js 等。未对全部历史脚本作通过声明。下列为通过的发布测试范围。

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
- test-decisions106.cjs
- test-earn162.cjs
- test-economy110.cjs
- test-exact165.cjs
- test-farm160.cjs
- test-faults164.cjs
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
