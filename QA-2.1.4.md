# 2.1.4 · 金色问号 HUD 验收

基线为 2.1.3 的 baf1c80c59edbb1b81484ef3468bae6d8fdfc554。已合入 side/HUD214-spots 的 bc7068052f7a43a101d6f670f977e8b469040bc1。两个既有地下草稿 UG227-tail 和 UG252-predict 保留，未覆盖正式代码。

## 已修

2.1.3 顶部进度条只接收野生掉落，耿鬼石的地图判定在进入绘制前被过滤。用相同场景在修改前复现缺条。现接入耿鬼、电龙、恰雷姆、诅咒娃娃、喷火驼和艾路雷朵。完整条显示重判计数与剩余场数，时钟显示名称和简短计数。已有问号时提示拾取，位置已知时显示格位。

沿用官网游戏 v0.6.26 对应的公开地点表、stoneCheck 和 spotChance。每次重判后从已完成战斗总数与上次记录的差值计数。15/15 表示可以重新进图判定。实际出现仍需满足队伍、地点、时段和天气条件。自动重置期间只按同一训练家、同一目标、已记录的巨人洞窟往返保留跨图进度。手动模式按当前符合条件的地点识别。

## 模拟范围

- [六种目标](src/test-mhud214.cjs) 在 320×740 检查初始、部分、满格、补场、重新判定、可拾取、切号和无关切图。隔离测试固定满足时段条件，禁止新进度计算调用抽取预测。
- [浏览器集成](src/test-hudspots214.cjs) 以 390×844 装入清单内脚本，模拟省电挂机，核对耿鬼 0→7、电龙 8→12、时钟、展开、格位、已集齐清除和进度条实际可见性。
- 额外观察六种目标各 1000 次同状态刷新，MutationObserver 共记录 0 次重复写入。按游戏地点表建立一次索引，沿用存档和绘制事件，未新增定时器。
- 合并后同条件两轮各 57 项核心检查与 5 项补充检查，均为 62/62。包含桌面 Firefox 装入 XPI、野生掉落、雷达、暂停、自动重置、地下派遣、老虎机、复投、团体战和工厂。
- 另在普通模式下重跑手动切图。分别选中耿鬼和电龙的本地重置目标并启动，验证两者均从 7/15 继续到 10/15。均使用本地模拟页面和合成数据。

## 性能

两轮核心完成后单独运行 test-phone-064，主机执行手机调度配置，两次各完成 125/125，分别 23.975 秒和 22.897 秒。此项通过。未测安卓设备速度。

整体降耗 20% 未通过。下列为前版到本版的毫秒读数。页面为 5 次渲染，乘客为 180 次检查。两轮均未达到每项耗时降至 80% 的要求。

| 项目 | 第一轮 | 第二轮 |
| --- | --- | --- |
| 首页 | 1.4 → 1.4 | 1.4 → 1.7 |
| 收益页 | 0.2 → 0.2 | 0.1 → 0.2 |
| 100 只乘客 | 0.223 → 0.285 | 0.621 → 0.954 |
| 721 只乘客 | 0.141 → 0.216 | 0.263 → 0.271 |

这两项基准读取的 core.js、calc.js、app.js 与 2.1.3 逐字节相同，计时波动较大，无法据此估计整机功耗。新增显示位于 game.js。后续需单独测长时存档更新、页面重建与乘客检查，保留 PERF212。

## 未验与不适用

安卓实机、连续长挂、机身功耗、正式签名和真实游戏拾取待验。本版未重跑全部历史脚本。未改自动重置动作、野生掉落、晶洞保底、交换和存档，未添加随机抽取读取。无持久化进度缓存需要迁移。纯值守模式沿用原暂停策略。

## 发布物

- Chrome ZIP SHA-256 `299ae8845634e3e8493df8f1246792f12ec9d4a3bb1d50f71a7ac0799ede4567`
- Android Firefox Nightly 未签名 XPI SHA-256 `8937d5471c4ab8e7c02138218730ce5c2e98d6ff00520968f79191d6b6ebe9d6`

<details><summary>每轮检查清单</summary>

```sh
node src/test-045.cjs
node src/test-047.cjs
node src/test-background-pause.cjs
node src/test-cache224.cjs
node src/test-candy108.cjs
node src/test-casino-helper.cjs
node src/test-casino221.cjs
node src/test-casino222.cjs
node src/test-casino224.cjs
node src/test-economy110.cjs
node src/test-hud201.cjs
node src/test-hudspots214.cjs
node src/test-lifecycle200.cjs
node src/test-maintenance210.cjs
node src/test-market72.cjs
node src/test-mega-dex.cjs
node src/test-mega175.cjs
node src/test-mega252.cjs
node src/test-mhud01.cjs
node src/test-mhud214.cjs
node src/test-mhud29.cjs
node src/test-mhud30.cjs
node src/test-night-058.cjs
node src/test-night29.cjs
node src/test-perf105.cjs
node src/test-races201.cjs
node src/test-raid107.cjs
node src/test-raid108.cjs
node src/test-ready210.cjs
node src/test-reset160.cjs
node src/test-reset185.cjs
node src/test-restore200.cjs
node src/test-rules210.cjs
node src/test-s169.cjs
node src/test-slot-risk213.cjs
node src/test-slots105.cjs
node src/test-slots164.cjs
node src/test-slots182.cjs
node src/test-smart163.cjs
node src/test-stone108.cjs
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
node src/test-w7-hud.cjs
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
