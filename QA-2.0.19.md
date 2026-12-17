# 2.0.19 · 培养评分冷启动减算

正式基线 2.0.18 `d0c62b1f8294e17633056902fa9d17ba61876555`，合并 PERF219。详细逐项一致性与性能证据见 [QA-PERF219.md](QA-PERF219.md)。未改评分公式、样本、洛托姆、对战塔规则、地下、云备份或任何游戏自动操作。

两轮相关核心各16项通过：PERF219、PERF213、CORE20、pilot106、G83、wild-special、collection211、rotom216、C05规则/下一档、UPDATE211、Drive注册/客户端/Firefox、native-compact209、UG252官方引擎216/216。四消费者冷启动两轮下降26.7%–39.0%，输出和计算失效计数与2.0.18一致。桌面 Firefox 153 临时安装正式 XPI，页面加载、地下四队准备/派出、刷新保留目标和临近闪光中断通过。

Chrome SHA-256 `5934de3b8bf1cebb5b4fb5254990f44fa8291eb13af6297bf69f87e3c134a89f`。Firefox Nightly 未签名 SHA-256 `fca1a2791926d89a12a48cefaf57f73c1fbaadbe3bf9886fb01c9e1627a977d9`。

本轮达到的是评分多消费者冷启动局部20%门槛，不代表手机整机下降20%。Chrome 实装环境、安卓新包安装、安卓整机功耗、24/28小时长跑、正式 Firefox 签名及塔实战复核仍待核。历史 `side/UG252-predict` 仍是旧草稿，未合入。
