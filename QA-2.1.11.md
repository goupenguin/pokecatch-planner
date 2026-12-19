# 2.1.11 · 原版菜单和配色

基线 main 3fc1646c9939c1c06407f395ddccddf2d3f9f179。核对上版双包、交接、需求、反馈、资料库和资讯摘要。通过 GitHub 接口核对 side、PR、main 和对象。没有登录 Discord 或读取玩家存档，不确定其他对话的即时状态。另有耿鬼石总进度反馈，沿用 M03，未变更掉落或 HUD 规则。

## NAV2111

直接查看 https://pokecatch-online.app/ 英文页面的原版菜单和计算样式。Progress、Team/PC、Collection、Activities、Event 分开。Collection 下含图鉴、超级石等。Activities 下有饲育屋、交换、游戏城、地下和黑市。原版 Event 对应 raid 画面，按插件已有的原生面板绑定整理为「赛事」。进度页承接主线、首领和联盟。闪光归收集，收益与设置归冒险。未为黑市、好友、商店和外观等无独立规划内容的页面制造空按钮。挂机及找功能常驻。游戏城打开动作只点已解锁菜单，交换只显示规划，不操作交易。

背景 #141826，顶部 #1c2030，普通按钮采用 #252a3d 的六成不透明度、#c3c9d8 文本和 10px 圆角。红色主选中、黄色次选中为规划器的强调设计。未选择配色时启用原版风格，已有显式偏好保持。旧 dex:trade 原先依赖未展开的图鉴工具，改为直接到交换页。

## 测试范围

- test-nav2111 在 320、390、760 CSS 像素宽度切换六组，检查按钮边界、二级次序、活动四入口、方块、旧交换链接及挂机。test-theme2111 检查五种配色、三种尺寸、活动搜索和回跳。verify-menu2111 在桌面 Firefox 临时安装实际 XPI，用离线游戏页面模拟已锁与解锁的游戏城按钮。已锁未触发，解锁点击一次并收起面板。以上分别跑两轮。
- 核心分项覆盖 raid107、raid108、w207、bloc219、flow218、flow2110、egg218、guard218、guard2110、world218、hud201、native140、picker161、verify-firefox201、verify-bloc219 和 verify-ug204 三种场景。Firefox 153 离线模拟。沿用上版的 Firefox 测试副本和本地 HTTP 供应 worker。外部游戏图片未联网。没有在安卓实机、登录后服务器或 Chrome 浏览器中运行。XPI 供 Nightly 使用，未签名。
- 旧新新旧交替，每组 6 批，每批连续同步 30 次，第一批预热。两次对照的四组耗时中位数分别为 28、21、33、25 毫秒和 27、20、26、29 毫秒。所有组的导航整栏替换次数均为零。新版不再为导航重复计算主线通关状态。页面构建每五次的首页中位数两轮为 2 → 1、2 → 2 毫秒。收益页低于计时分辨率。乘客基准 100 只两轮为 0.261 → 0.291、0.085 → 0.434 毫秒，721 只为 0.131 → 0.126、0.126 → 0.134 毫秒。乘客计算文件未变，短时间计量不稳定。未达到整体降算 20% 的验证条件，不能推算耗电。
- 双包各 71 文件。执行 verify-release.py 与 check-requests.py --previous，重新生成手册及对照表。Git 直连没有凭据，沿用 GitHub 接口逐文件校验，未运行完整克隆依赖的 check-sides 合并和全仓 --tests --baseline。安卓折叠屏长挂、真实操作与商店签名不在本次离线验收内。

## 合版复验

完成菜单候选后接收 side/HUD2111-eta b7253ed，按共同基线合并 app、game、core 和 farm-worker 源码，并重新生成两个包。耿鬼等地图石头的总进度为依照未命中次数、剩余冷却及后续概率估计的完成比例。预计等待不是固定掉落序号。两轮复验上述专项和 test-047、spot2111、mhud214、hudspots214。每轮覆盖 3728 个冷却及重入组合。首轮 mhud214 的 Firefox 临时副本缺少 core.js，补入原文件后复测通过。前述性能表为菜单候选，合版另测。

合版测量在并行回归期间进行。两次同步旧新新旧分别为 23、31、32、28 毫秒与 24、35、31、23 毫秒，导航替换始终为零。五次首页构建 2 → 2 毫秒，收益页仍低于计时分辨率。乘客 180 次检查分别 0.106 → 1.025 和 0.195 → 0.197 毫秒。放大到每组 18000 次检查，100 只、721 只分别 6.334 → 25.188 和 14.850 → 14.233 毫秒。对调加载顺序，新 → 旧分别 6.747 → 18.403 和 9.904 → 9.573。两份同一新版对照分别 3.006 → 3.367 和 8.465 → 8.284。再次旧 → 新分别 3.437 → 3.717 和 11.508 → 12.133。名单比对通过。存在加载顺序和并发负载干扰，不能宣称性能改善。下一轮需在相同手机上独立测量同步、绘制与后台耗电。

## HUD214 与 M03 合版补验

主线 95f2fa0 的两端包各 71 个文件，分别逐一核对解包内容，与并行集成分支实测包完全相同。保留主线包、版本及更新清单。补全夜间省电的 opening 初始状态和存档测试的函数边界，未改运行脚本。

- 同条件两轮各 53/53 通过。手机调度单独串行各完成 125/125，用时 21.322 和 21.666 秒。桌面 Firefox 用页面拦截模拟时，两个后台脚本请求报网络错误。改用本地 HTTP 提供同一套扩展和模拟页面，保留页面错误断言，耿鬼切到电龙、省电、时钟和可拾取两轮通过。未做安卓实机、长挂与电池测试。
- 以游戏 v0.6.27 客户端的公开递增规则复算。若连续未出 d 次，下一次概率 p(d) 为 min(1, 0.01 + max(0,d−33) × 0.005)。未来失败次数均值 F(d) = (1−p(d)) × (1+F(d+1))。预计剩余战斗场数为本轮剩余场数加 15 × F(d)。按相邻两次判定的预计已用比例平滑更新，问号出现才满格。两次有效判定之间实测的完整往返可计入切图，等待天气及拾取另计。
- 模拟连续未出 23 次，上次判定后又打 7 场，按每场 4 秒，预计还需约 361 场、24 分 1 秒。无速度数据先报场数。独立公式检查 3,728 组。地图模拟中两轮各返回 800 条记录，旧抽取预测函数调用由 800 次降到 0 次。对照中以空函数计数，未读取后续结果。
- 2.1.10 → 2.1.11，页面构建 5 次的毫秒中位数，首页两轮 1.8 → 1.2、1.1 → 1.2，收益页均为 0.2 → 0.2。乘客 180 次检查，100 只 0.256 → 0.255、0.336 → 0.273，721 只 0.124 → 0.273、0.116 → 0.294。两轮均未达到整体降耗 20% 门槛。需延长采样并隔离加载顺序影响。
- 非全仓通过。2.1.10 和本次地图石头分支上，test-slot-risk213、test-rules210、test-quick225、test-reinvest229、test-sequence 仍引用早期老虎机默认倍率、结果或已移走的函数，5 项未过，未列入 53 项。两端现行 scripts/test-slots217.cjs 均通过。旧版地图对照测试缺私有样本，用无账号合成输入另做 1,426 次对照，不计为原样本通过。

<details><summary>合版两轮检查清单</summary>

```sh
node scripts/test-slots217.cjs unpacked/chrome
node scripts/test-slots217.cjs unpacked/firefox
node src/test-045.cjs
node src/test-047.cjs
node src/test-background-pause.cjs
node src/test-bloc219.cjs
node src/test-cache224.cjs
node src/test-candy108.cjs
node src/test-economy110.cjs
node src/test-egg218.cjs
node src/test-farm-worker.cjs
node src/test-farm160.cjs
node src/test-flow2110.cjs
node src/test-flow218.cjs
node src/test-guard2110.cjs
node src/test-guard218.cjs
node src/test-hotfix-farm.cjs
node src/test-hud201.cjs
node src/test-hudspots214.cjs
node src/test-lifecycle200.cjs
node src/test-maintenance210.cjs
node src/test-mega-dex.cjs
node src/test-mega175.cjs
node src/test-mega252.cjs
node src/test-mhud01.cjs
node src/test-mhud214.cjs
node src/test-mhud29.cjs
node src/test-mhud30.cjs
node src/test-native140.cjs
node src/test-nav2111.cjs
node src/test-night-058.cjs
node src/test-night29.cjs
node src/test-picker161.cjs
node src/test-raid107.cjs
node src/test-raid108.cjs
node src/test-ready210.cjs
node src/test-reset160.cjs
node src/test-reset185.cjs
node src/test-restore200.cjs
node src/test-spot2111.cjs
node src/test-stone108.cjs
node src/test-theme2111.cjs
node src/test-trade107.cjs
node src/test-ug252.cjs
node src/test-w207.cjs
node src/test-w7-hud.cjs
node src/test-world218.cjs
node src/verify-bloc219.cjs
node src/verify-firefox201.cjs
node src/verify-menu2111.cjs
node src/verify-ug204.cjs dispatch
node src/verify-ug204.cjs duplicate
node src/verify-ug204.cjs interrupt
```

</details>
