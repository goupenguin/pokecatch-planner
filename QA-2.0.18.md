# 2.0.18 · 首页主队状态增量复用

正式基线 2.0.17 `60169b0`，合并 UI218。详细同输出与性能证据见 [QA-UI218.md](QA-UI218.md)。未改 C05、洛托姆、地下、糖果工厂、云备份或游戏操作。

两轮相关核心回归：UI218 Firefox 同输出基准、CORE20、pilot106、G83、wild-special、collection211、rotom216、C05 rules/target、UPDATE211/B01 半小时、Drive enrollment/client、PERF213、native-compact209、UG252 engine，全部通过。桌面 Firefox Nightly XPI 离线实装另行核对。

Chrome SHA-256 `8df2e92d4775dcfc07590ccadefc5d4c9a4d04cbd1dc9d6001ed036fdda3d2a8`。Firefox Nightly 未签名 SHA-256 `b4a77f17665fa63450681de67f44088fe4f18ba0497078fc9f446cc4d3957933`。

Firefox 页面构建代理达成本轮局部 20% 目标；Chrome 实装环境、安卓真机整机功耗、24/28 小时长跑、正式 Firefox 签名仍待核，不能据此宣称手机整体省电 50%。历史 `side/UG252-predict` 仍是旧草稿，未合入。
