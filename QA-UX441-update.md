# UX441 更新检查（54、56）

基线 `c920622`。仅更新检查与测试，合并后随正式包发布。本记录不代表已经安装或发布。

## 问题与验证

- 旧版三端先读到 4.0.39，再读到 4.0.38，就会把提示降到 4.0.38。返回运行版时还会清空提示并误报最新。新增断言在旧代码报 `stale release 4.0.38`。新代码为仍高于运行版、带固定提交号的结果保留记录。若清单倒退，换查询参数复查一次，仍旧就显示检查失败并保留此前结果。实际升级到相应版本后照常清除。历史无固定提交号的提示仍按原流程处理。
- Firefox 定时检查沿用已核对的版本和 XPI 哈希。手动检查通过原有频率限制后，再核对更新说明与哈希，能读到同一包修订过的说明。旧清单没设更新地址时沿用本仓库的 Firefox 清单。响应流超过 256 KiB 即停止读取，不靠服务器声明大小。
- `node tests/update431.test.cjs` 验证 Chrome、Firefox、脚本三端的过期清单、再次核实恢复、后台重启、暂停、断网、超限、说明修订、升级后清除与解压版重载。归档 `test-halfhour-update.cjs` 和 `test-background-pause.cjs` 仅在内存把旧文件路径映射到现用清单和 chrome 目录，旧提示撤回、定时、断网和暂停回归通过。
- 同一组三端模拟，五次正常定时检查每端前后都是 5 次版本请求、0 次重复写入。收到持续倒退的清单时，Chrome 和脚本从 1 次请求增至 2 次，Firefox 同为 2 次。此时仅首次记录失败。这里没有证明整机减负 20%。

## 线上对照与边界

2026-12-24 13:27 北京时间读到三份线上清单同为 4.0.39，固定下载指向 `6826dc4`。三份本地已发布文件哈希与线上清单一致。主线 JSON 响应缓存时长 300 秒。现场没有观察到版本倒退，倒退由隔离测试复现。

- [Firefox 签名与自行分发](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/)和[更新清单](https://extensionworkshop.com/documentation/manage/updating-your-extension/)允许不公开上架的分发方式，仍有签名与审核要求。现有 Nightly XPI 未签名。
- [Chrome 分发限制](https://developer.chrome.com/docs/extensions/how-to/distribute)和[手机添加到桌面](https://support.google.com/chrome_webstore/answer/2664769?hl=en)不支持把普通安卓 Chrome 当成桌面解压版。此改动不新增权限，不安装扩展，不下载执行远程代码。
- 未测安卓真机、正式签名分发、商店更新或脚本管理器代装。55 的首领库、奖励、样式等远程更新未接入。现有游戏机制差异工具由独立测试覆盖，本项未改。
