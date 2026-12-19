# UI216 原生入口与回执索引 · 开发中

对应开发代码 a02b539。只用合成宿主及隔离浏览器。不要把检索命中计为操作成功。21 个规划页共有 28 个静态任务，另加一项未在搜索任务中单列的巨人洞窟。动态首领名、各宠物单卡和所有专家开关尚未逐个穷举。

`node src/test-inventory216.cjs --table` 从应用的分组和任务表、游戏端搜索表与提醒表读取索引，核对每个任务的归属、42 个 HUD 搜索标识、测试文件和双浏览器入口。以后增加入口需同步补测试。表内的“操作”只覆盖本行写明的行为，“查看”只验证可见信息，“部分”仍有缺口，“待补”表示没有确认等价的完整入口。分布为操作 9、查看 3、部分 11、待补 6。单项测试在 `src/test-名称216.cjs`，执行结果见 NATIVE216.md。

| 规划入口 | 搜索标识 | 范围 | 已核对与缺口 | 双浏览器用例 |
| --- | --- | --- | --- | --- |
| 糖果工厂先练谁 | candy | 部分 | 原生培养提示，增益与奖励分档待校准 | finder |
| 对战塔先练谁 | tower | 部分 | 可试算、停算和重试，缺 195 层原档 | tower |
| 宝可方块先练谁 | bloc | 部分 | 本页提示，培养增益仍需对账 | finder |
| 练级与升阶顺序 | level training passenger | 部分 | 喂糖线、满级时间、到线补位，缺完整升阶排序 | training swap swap-multi |
| 宝可方块配队 | bloc rem-mark | 操作 | 十人应用、停配、关闭自动、冲突撤销 | events |
| 糖果工厂配队 | candy rem-mark | 操作 | 六人应用、停配、关闭自动、冲突撤销 | events |
| 对战塔配队 | tower | 部分 | 完整名单与试算，尚无原生 24 人逐格回执 | tower |
| 阿尔宙斯世界首领 | world-team rem-mark | 操作 | 护盾和捕获分开配队、停配，保留开战确认 | world |
| 首领配队和培养 | rem-tip | 部分 | 首领换队提示开关，未覆盖全部首领培养入口 | reminders |
| 团体战配队 | raid | 部分 | 轮换预告，缺十二人实战校准 | finder |
| 地下派遣与收益 | under route | 操作 | 奖励目标、选队与留队冲突拦截，出发需确认 | ug-picker ug-night finder |
| 主线通关 | — | 待补 | 通关模拟及禁用技能完整入口待核实 | — |
| 联盟精英 | — | 待补 | 联盟阵容和重打收益待核实 | — |
| 闪光亲本补图鉴 | — | 待补 | 亲本补缺到寄养的完整路径待核实 | — |
| 孵蛋闪光预测 | egg | 查看 | 原生孵蛋预测，特殊形态对账待补 | finder |
| 多久能喂糖和满级 | eta | 查看 | 寄养时间与展开 | finder |
| 闪光狙击 | wild dex-card day | 操作 | 地图锁闪、愿望、队列与撤销 | map dex day |
| 指定狙击与自动重置 | wild stone | 操作 | 指定重置、停刷和取消续刷 | map-reset |
| 狙击战报 | — | 待补 | 完整狙击战报未索引 | — |
| 刷超级石 | stone dex-card | 操作 | 排石、置顶、移除和停止 | dex map-reset |
| 查图鉴缺口 | dex-card | 部分 | 单卡愿望与排石，缺全图鉴筛选 | dex |
| 交换 | trade rem-trade | 查看 | 仅统计与提醒，禁止代提交 | finder reminders |
| 游戏城 | slots forecast | 操作 | 六档、预算、复投、预测、停止和未确认防重 | finder |
| 我的盒子 | — | 待补 | 完整盒子筛选未索引 | — |
| 挂机与轮班 | shift goal routes | 操作 | 八小时、暂停、继续、停止、重设目标和空档路线 | night quick schedule reload |
| 挂机地点和车头 | passenger training routes | 部分 | 换人和切换成本，缺三模式跨图车头对照 | training swap |
| 最近收获 | balance | 部分 | 本班收支与在途，缺全历史对账 | balance-hud |
| 设置 | hud-size hud-opacity hud-reset hud-power hud-pause hud-tools | 部分 | 悬浮条和提醒，未覆盖测试通知、侧栏、备份和交换专家选项 | view reminders |
| 巨人洞窟（独立页） | — | 待补 | 巨人洞窟独立配置和完整对比待核实 | — |

## 宿主与设置补充

- HUD 在 `[data-pcp=minbar]` 与 `#pcp-night216`。view 验证显示密度、透明度、复位和省电、全局暂停、工具三项的定位及独立点击。view-sync 单独验证可选规划页的同步监听，未把它计作浏览器操作。
- 提醒的 13 个标识为 rem-mark、rem-tip、rem-notify、rem-banner、rem-ring、rem-lead、rem-berry、rem-egg、rem-daily、rem-weekly、rem-world、rem-mega、rem-trade。reminders 逐个双向更改开关并核对提前量。通知是否真正送达手机仍待实测。
- 队伍使用 `#screen-team.active` 的 `#team-slots`、`#pc-grid`、`#pc-search`。swap-reload 覆盖未确认后重载，swap-multi 用模拟时钟固定到拖动和落格之间取消，再核实第二席必须等第一席保存。多席换人未核实前不反复拖动。
- 世界首领、糖厂与方块测试进入 `#evt-pick.open` 的 `#evt-team`，逐格核对回执、锁定、撤销、切号及不代开战。卡顿时仍应立即拦截过期面板，不能依赖延迟绘制。
- 地下使用 `#ug-root` 和原生选队框。ug-window 另外复用十次求解进行八小时三方案对照，仅供模拟，不能作为实收凭证。
- 固定安装包、线上 DOM、安卓触屏、真实存档和两设备仍需单列。以上任何一行都不能替代正式两轮全量及整机 CPU 测量。
