
# ARC216 游戏厅
基线 5940661，资讯 0ddbf19，COMBAT-POISON55 见 QA-2.1.14，0.6.29 资讯见 main。官网 app.3e8639af06.js 确认转动中 start 触发停轮、倍率锁同步解除。ARC216 · 一键摇在本次下注锁定时使用原生停轮，解锁后核验收益和序列。前台及挂机投珠取消固定 8 秒等待，至少间隔 400 毫秒且须扣币正确、无在途球、界面归零。预算、倍率、复投和异色保护不变。
Firefox 模拟 scripts/test-arc216.cjs 一把两批即时到账，旧版 19447 ms（无停轮），新版 3353 ms。真实飞行、派奖、安卓功耗、签名未验。
仅独立验收包，非正式发布，合并 UG216 后须重新打包。Chrome 2e71f52b686156f5ebf650a7b719618a79feca815d960235510f044d4ef8d5eb
Firefox Nightly a3ae4b5b4c25351d82a823253f5ed0ad2fd590f6576055cb74469086bf0f3ec4

- 6c52f59，side/arc216。脚本 OLD=1 在旧目录运行，FLIGHT=2200 为每批延迟 2.2 秒且画面提前归零。两次旧 20019/19938 ms，新 7865/7883 ms，均一把、两批、余 1 币，锁内原生停轮三次。即时到账复测旧 20443，新 3837/3856 ms。不承诺所有倍率、100 球长批或真实派奖整轮减半。没有缩减飞行时间，停轮期间短时增加检查，长任务真实 CPU 待测。
- 两轮 slots164、slots182、slot-risk213、casino-focus164、casino221/222/224 和本轮延迟、即时场景通过。verify-release --tests --jobs 5 --baseline ../baseline/chrome 已跑，桌面 Firefox 离线安装和地下通过，54 个 case 通过后历史套件中断。035 脚本截取语法、cache94 listener 在上版复现。补 jsdom 后 breed-compact 通过，bloc-search219 明确传上版目录后 192 例一致。其余未全跑。双包按仓库 LF 重新归档。
- 主页 0.7→0.7 ms，复测 0.8→0.6；收益页两次 0.1→0.1 ms，未过全局 80% 门槛。乘客 Windows CPU 读数均 0 无效。页面和乘客代码无变化，需长批量计时再优化。无实机/整机节电结论。4 个远端 draft 延期，PR 空，历史 release/2.0.13 已在 2.0.14 基线覆盖。

6cefa6b 与 UG216 e29927c 合并后，同场景 FLIGHT=2200 两次 7867、7868 ms，均 1 把、2 批、余 1 币。发布时需从 src/game.js 同步 chrome/game.js 并重打双包，正式哈希以统一发布为准。
