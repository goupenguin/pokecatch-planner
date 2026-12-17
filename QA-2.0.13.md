# 2.0.13 · 评分和乘客轮换优化

PERF213 见 [专项验收](QA-PERF213.md)。基线 2.0.12，保留 B01、COL211、G83、UPDATE211；UG252 历史未完成草稿不混入。

Chrome SHA-256 `e685e6dcf0075b5ad00c8b3e8e420f2a735c3e1da162e23a3594aec00e72b94f`。Firefox Nightly 未签名 SHA-256 `eff69f306628722677b57952134ddb2e0e6039e31c2c05f8f65aa6ab7dd9245e`。

整机20%未验证，冷评未达20%；真实195层、私有云首次设备配对/回读、历史全量测试、安卓真机持续运行和正式签名仍待核。

两轮核心回归通过：training-scores、passenger165、passengers163、rotation106、rotation150、W207、CORE20（24/72h 模拟）、pilot106、G83、wild-special、UG252 engine（216/216）。第二轮另复查 UPDATE211 五分钟检查及 PERF213。桌面 Firefox 153 临时安装实际 XPI，地下四队配队、收据、距离野闪保护；首领进度、重载通过。包验证 71 文件、源代码一致、哈希、需求表与机制文档通过。历史旧全面测试及真实安卓安装不等同本轮实装。

发布前检查 main 仍是 2.0.12；PERF213 已就绪，历史 side/UG252-predict 为草稿，未混入。没有开放 PR。B01/C05 另窗工作未在本次重复。
