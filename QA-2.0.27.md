# 2.0.27 预览版
以 2.0.26 为基线，合并 2.1 RC3、地下末趟配队和老虎机收尾策略。手动安装，非正式版。上一候选两轮各 260/261，手机档超时，整体降耗 20% 未达标。合并后的版本没有两轮全量通过结论。未做安卓真机长时间验证，XPI 未签名。2.1.0 验收记录仅属于上一候选。

本次合并版 23 项专项检查通过。地下固定战斗 216 例层数和耗时与参考一致。桌面 Firefox 临时安装 XPI 并在离线样例中验证目标、首领进度、四队派遣和野生异色中断。未操作线上存档。

请使用本分支的 pcplanner-chrome.zip 或 pcplanner-firefox-android-nightly.xpi。沿用的 pcplanner-firefox-android.xpi 属于旧版，不能用作本版安装包。正式自动更新仍指向 main。

Chrome SHA-256 2ddf08865ea331fec14f117d0932e6d835a66774116806442f5eebd07072f2ac

Firefox Nightly SHA-256 bdef3fe13dc893656c6a83ba43451a70ded83e8e3a7364a378ccf531a184ca82

## 专项检查
- compare
- test-casino-focus164
- test-casino-helper
- test-casino221
- test-casino222
- test-casino224
- test-full225
- test-maintenance210
- test-quick225
- test-ready210
- test-sequence
- test-slots105
- test-slots164
- test-slots182
- test-smart163
- test-tail
- test-tail164
- test-ug-daily-route
- test-ug226
- test-ug252
- test-ug252-engine
- test-ug252-route
- test-ug252-ui
