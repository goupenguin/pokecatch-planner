# 2.1.3 · 游戏城倍率修复

基于 main 的 f42b9b0。复现使用模拟预算，不读取玩家未来抽取，不代办交换，不修改游戏存档。

## 为什么总推最大

在 2.1.2 上，62.5 万、75 万、100 万、200 万、500 万、1000 万的首个倍率都是 ×250。2.1 RC4 改用公开期望值后，单档展示选取最后一个买得起的倍率，组合从大到小分配，原生按钮则展示组合首项。历史工具按后续抽取排序，口径不同。还发现有账本时折叠区显示净收益方案，按钮却执行代币方案。现已统一为按钮实际采用的策略，收益估算另列。

复核官网游戏 v0.6.26 客户端公开的六地区底注、三个 20 格转轮、五条线、中奖表与倍率关系。每个底注 2500 ₽。公开组合的总派彩 18485，平方和 1242951，其中 5189 种为零。倍率同时放大支出与派彩，同本金的期望回报不随倍率变化。实际单批不保证达到期望。

## 具体改动

- 默认分散。单把不超过本轮预算 10%，上限 ×100，最低 ×1。可单独指定最高 ×10、×50、×100 或切回少摇优先。上限是规划器的策略选择。保留原有快速收尾、榨干、复投、保护与预算开关。
- 62.5 万原来 ×250 一把，现在默认 ×10 共 25 把。两者期望均为 577.65625 枚。按独立同分布转轮模型，后者方差是前者的 1/25，标准差是 1/5。没有把估计换成下一把保证结果。
- 设置按账号保存。展示、预估与一键摇、挂机新批次、复投共用同一上限。过期批次作废。已有回执先核对，策略变化后不沿用原计划继续下注。高亮仅表示首档。只有选择少摇时优先最大可用倍率。
- 仅复用相同账本条件下的最优底注数量。缓存只保留预算单位数、代币余数、现金与折价合计、付费币数和最优数量，不保存玩家身份、抽取或操作队列。切换倍率时按现行策略重建。

## 验收

合并后两轮各 45/45 通过，包括桌面 Firefox 装入 XPI、三种地下场景、原生老虎机、挂机、复投及中断。新增的前版性能对照另跑两次。未对本版重跑 2.1.2 全部历史脚本。

新增 [倍率回归](src/test-slot-risk213.cjs)，先在 2.1.2 复现 250 与 10 不符，再验证 8000 种公开组合、25 组预算各 5 档策略、切号、陈旧方案拦截和只读。另核对 270 个净收益取整边界。Firefox 模拟新默认、五档切换不触发下注、野生异色中断。旧复投测试显式选少摇，保留原点击次数和保护品断言。

## 发布边界

无开放 PR。历史草稿 UG227-tail 和 UG252-predict 未合入。Chrome 与安卓 Firefox Nightly 未签名包同步。安卓真机与整夜运行未验证。仅本专项复测，上一版全周期性能目标、无评分乘客和整页构建门槛仍待优化。

### 性能与对照

- 原可选基线测试把所有旧版本的未来抽取次数写死为 1299，实际 2.1.2 已经为零。保留旧算法的原断言，为公开均值版本增加零次断言及 96 组总支出和估值一致性检查。两次对比均通过，2.1.2 与 2.1.3 的未来抽取次数都为零。
- 临界账本重复估算 200 次，先预热再交替 7 次取中位数，毫秒分别为 396.72 → 2.87、393.87 → 2.59。复现条件为预算 2000 万，已有 8 枚代币，账本 8 枚付费币、现金 8656、折价 0，仅变动 ×10 进度。此处只复用临界搜索结果。
- 常规账本 100 次查询分别为 2.98 → 3.35 和 4.23 → 3.45 毫秒。两次均未稳定达到节省 20% 的目标。没有据此推算整机功耗。

### 包校验

- Chrome ZIP 共 71 项，SHA-256 为 `d26e30effbae6f6245841d8d5e38d24103ef395fed4725966a204cf9932e622a`。
- Firefox Android Nightly 未签名 XPI 共 71 项，SHA-256 为 `ed104f678e63802c536d0191251610daa7ac894a627b8bf016e8514b7a41962c`。

<details><summary>两轮相同的 45 项命令</summary>

```text
node src/test-cache224.cjs
node src/test-candy108.cjs
node src/test-casino-helper.cjs
node src/test-casino221.cjs
node src/test-casino222.cjs
node src/test-casino224.cjs
node src/test-lifecycle200.cjs
node src/test-maintenance210.cjs
node src/test-market72.cjs
node src/test-mega252.cjs
node src/test-night29.cjs
node src/test-perf105.cjs
node src/test-races201.cjs
node src/test-raid107.cjs
node src/test-raid108.cjs
node src/test-ready210.cjs
node src/test-restore200.cjs
node src/test-rules210.cjs
node src/test-s169.cjs
node src/test-slot-risk213.cjs
node src/test-slots105.cjs
node src/test-slots164.cjs
node src/test-slots182.cjs
node src/test-smart163.cjs
node src/test-sync169.cjs
node src/test-tail164.cjs
node src/test-trade107.cjs
node src/test-trade140.cjs
node src/test-ug-daily-route.cjs
node src/test-ug226.cjs
node src/test-ug252-engine.cjs
node src/test-ug252-route.cjs
node src/test-ug252-ui.cjs
node src/test-ug252.cjs
node src/test-w202.cjs
node src/test-w207.cjs
node src/test-w7-cache.cjs
node src/verify-firefox201.cjs
node src/verify-ug204.cjs dispatch
node src/verify-ug204.cjs duplicate
node src/verify-ug204.cjs interrupt
node test-full225.cjs
node test-quick225.cjs
node test-reinvest229.cjs
node test-sequence.cjs
```

</details>
