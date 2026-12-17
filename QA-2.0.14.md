# 2.0.14 · 合并免配对自动云同步及评分减算

基线正式2.0.13 992e8d1，合并 side/PERF213-score-cache d4935a8；仅 REQUESTS.md 追加冲突，保留两边。2.0.13账号绑定及原有功能不改；专项数据同2.0.12与2.0.13（calc.js相同）的 [PERF213 验收](QA-PERF213.md)。

Chrome SHA-256 `18f1f5b693142ac34b953d772ba0e313ed80884e8f3ca576a03a27f0bc324b48`。Firefox Nightly 未签名 SHA-256 `ce2a024bb2cbc139ac7b617a7f5b5b5a633b11ac4577180650cc61e1fcaec497`。

真实安卓云回执、塔195层、整机20%、冷评分20%、历史全量和安卓正式签名仍待核。

合并后重跑两轮各17项：PERF213、training-scores、passenger165、passengers163、rotation106、rotation150、W207、CORE20（24/72h 模拟）、pilot106、G83、wild-special、UG252 engine（216/216）、halfhour-update、drive-enroll、drive-auto、manual-drive、collection211，全部通过。Firefox 153 实际 XPI 离线实装：Mega 地下选图重载、首领进度、12 成员、派遣回执、野闪中断均通过；扩展后台模拟私有 IndexedDB、签名上传、重复摘要跳过、中断重试、关闭在320px设置中通过。未对真实账号发测试写入。

双包71文件及 SHA、源代码一致性、机制说明、需求记录校验通过。正式2.0.13由B01窗口先发布，因此原同号评分候选 release/2.0.13 已由本合并版取代，不发布它。历史 side/UG252-predict 未就绪，不混入；发布前复查远端。
