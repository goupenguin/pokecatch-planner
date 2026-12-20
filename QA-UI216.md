# UI216 原生入口与回执索引 · 开发中

对应 UI216 草稿，提交与测试状态见 NATIVE216.md。只用合成宿主及隔离浏览器。不要把检索命中计为操作成功。21 个规划页共有 28 个静态任务，另加一项未在搜索任务中单列的巨人洞窟。动态首领名、各宠物单卡和所有专家开关尚未逐个穷举。

`node src/test-inventory216.cjs --table` 从应用的分组和任务表、游戏端搜索表与提醒表读取索引，核对每个任务的归属、57 个 HUD 搜索标识、测试文件和双浏览器入口。以后增加入口需同步补测试。表内的“操作”只覆盖本行写明的行为，“查看”只验证可见信息，“部分”仍有缺口，“待补”表示没有确认等价的完整入口。分布为操作 14、查看 4、部分 11、待补 0。单项测试在 `src/test-名称216.cjs`，执行结果见 NATIVE216.md。

| 规划入口 | 搜索标识 | 范围 | 已核对与缺口 | 双浏览器用例 |
| --- | --- | --- | --- | --- |
| 糖果工厂先练谁 | candy | 操作 | 单练合练、增益、宝石缺口、重算和停止，奖励档仍待实战核对 | finder raise fold |
| 对战塔先练谁 | tower | 部分 | 可试算、停算和重试，缺 195 层原档 | tower |
| 宝可方块先练谁 | bloc | 操作 | 培养收益、站位、库存变化、停止和重算，待实战对账 | finder raise |
| 练级与升阶顺序 | level training passenger improve | 部分 | 喂糖线、满级时间、到线补位，按地下与首领目标比较练级与升阶，缺宝石预算与超级形态覆盖判定 | training swap swap-multi swap-reload improve |
| 宝可方块配队 | bloc rem-mark | 操作 | 十人应用、停配、关闭自动、冲突撤销、批量档位回放 | events batch-bloc |
| 糖果工厂配队 | candy rem-mark | 操作 | 六人应用、停配、关闭自动、冲突撤销 | events |
| 对战塔配队 | tower | 部分 | 完整名单、三模式重打、本轮战况开关续算和停止，缺实战逐格对账 | tower tower-pair |
| 阿尔宙斯世界首领 | world-team rem-mark | 操作 | 护盾和捕获分开配队、停配，保留开战确认 | world |
| 首领配队和培养 | rem-tip improve | 部分 | 首领换队提示、六人应用与停止、自动配队开关和培养试算，缺全首领实绩对账 | reminders events improve |
| 团体战配队 | raid raid-team | 部分 | 轮换、八首领各十二只备选、六人复测、双人位应用与停止，缺实际战绩对账 | finder raid-list events |
| 地下派遣与收益 | under route | 操作 | 奖励目标、选队与留队冲突拦截，出发需确认 | ug-picker ug-night finder |
| 主线通关 | story story-fill | 操作 | 道馆试算、单练合练、队伍页手动应用和停止，保留禁用项与开战确认 | battle story-fill |
| 联盟精英 | league | 部分 | 地区、档位、六人连战试算、下一档放入队伍和停止，首胜奖励实绩待验 | battle league-fill |
| 闪光亲本补图鉴 | parents | 部分 | 可筛亲本、补缺和核对空位，寄养仍手动 | collection |
| 孵蛋闪光预测 | egg | 查看 | 原生孵蛋预测，特殊形态对账待补 | finder |
| 多久能喂糖和满级 | eta | 查看 | 寄养时间与展开 | finder |
| 闪光狙击 | wild dex-card day | 操作 | 地图锁闪、愿望、队列与撤销 | map dex day |
| 指定狙击与自动重置 | wild stone | 操作 | 指定重置、停刷和取消续刷 | map-reset |
| 狙击战报 | results | 查看 | 最近五十条、按状态筛选、核对捕获和经过，诊断复制仍在规划 | book |
| 刷超级石 | stone dex-card | 操作 | 排石、置顶、移除和停止 | dex map-reset |
| 查图鉴缺口 | dex-card gaps | 操作 | 地图按图鉴、持有和地下形态筛选、改预约，原生详情可排石 | dex gaps |
| 交换 | trade rem-trade | 查看 | 仅统计与提醒，禁止代提交 | finder reminders |
| 游戏城 | slots forecast | 操作 | 六档、预算、复投、预测、停止和未确认防重 | finder casino |
| 我的盒子 | box | 操作 | 名称、编号与占用筛选，按潜力、培养进度或满练提升排序，原生格定位 | collection |
| 挂机与轮班 | shift goal routes | 操作 | 八小时、暂停、继续、停止、重设目标和空档路线 | night quick schedule reload |
| 挂机地点和车头 | passenger training routes carry | 部分 | 换人和切换成本、三模式车头历史回放，缺当前版本实战 | training swap carry |
| 最近收获 | balance | 部分 | 点 HUD 状态查本班收支、在途与到点简报，缺全历史对账 | balance-hud end |
| 设置 | hud-size hud-opacity hud-reset hud-power hud-pause hud-tools opt-trade opt-dock opt-test opt-backup | 部分 | 显示、提醒、交换标注、侧栏、备份页回执。双包无系统通知权限，备份导出仍需本人确认 | view reminders options |
| 巨人洞窟（独立页） | giant carry | 部分 | 历史一拖五前十、果前后、持有和三模式比较，仍缺最新实战 | battle carry |

## 宿主与设置补充

- story-fill 在 #screen-team.active 试算，读取真实 Worker 的 recOrder，真实指针落在 #team-slots 后与合成桥中保存的六人顺序逐格一致。分别核对手动打断、弹窗、搜索复原和 280 / 760 宽度。

- tower-pair 在 #tower-root .tw-body 的实际扩展 Worker 里对比换人策略。演练从头 3×11、本轮与暂停回到第 195 层各 2×11。扣住真实计算回执，在停止、同层 HP 变化和换号后放回。只用合成材料。

- battle 在 #screen-adventure.active 试算主线，在 #screen-map.active 读取 .rg.open.active 的地区并可改区、改档、停算和重试。使用扩展原 Worker 和本地合成输入，核对目标、队伍、到达 80% 的复核结果和联盟六人连战，未点击原生挑战和编队。巨人洞窟共用历史 0.6.232 的 23 车头数据，按榴石果开关和已持有状态比较。不是新版本实测。

- league-fill 在同一地图直接点击「放入联盟队」，只认当前开放地区的 [data-lg-team] 及匹配的 [data-league] 下一档。280 竖屏与 760 横屏测试预览档、错档、取消、首格后跳档、拖动无响应、格子变化未保存。正常路径按 Worker 返回顺序核对每一格和存储，保持滚动位置，挑战计数为零。

- events 使用 #evt-pick-head 和 #evt-team，检查糖厂六格、方块十格、团战和节庆双人、首领六格的应用、停止和自动设置。首领切阶段与跨页关自动在首格后中断。world 另测护盾及捕获。 补测 [data-mr-team] 超级、[data-lz-team] 普通和章节两类。无落格、仅画面更新、延后 850 毫秒保存，分别核对手势数、画面格序和合成只读桥回执。

- raid-list 在 `#screen-raid.active #raid-root` 内，跟随 `[data-raid-draw]`、`[data-raid-reroll]`、超级抽屉或异色页入口挂载。核对八份名单、已有形态和派遣状态。按现有六个位置独立复测两组各 2000 场，取消后不接受迟到答复。未校准本人实战。
- improve 在 `#screen-team.active #team-slots` 旁展开，原始角色和存档由本地夹具生成。实际运行 lv Worker，挂起完整回执后点停止再回送，断言不复活。按水淹洞和传说目标逐行核对名称、升阶或练级、增量以及单只宝石缺口。成员已派后原结果作废，切号后收起，今日记录缺失时拦截。此处沿用六人培养模型，未对十二人团战作推论。
- collection 只读取当前已同步队伍和饲育屋资料。筛选器在 #pc-grid 前，原生搜索内容不变，只标记当前唯一可见的同编号格。格子复用撤下标记。亲本筛选位于 .pen-panel .pen-top 后，和规划共用家族、形态及禁蛋规则。占用、非本区和首领留队成员不作为空闲亲本。仍需手动寄养。
- book 通过 HUD 按需读取本机当前账号战报，不新开轮询。模拟含同一野生序号及形态的迟到捕获、交换来源、异形态、普通、错误记录、手动重试与切号后旧响应。没有改变预约、交换或捕获状态。

- HUD 在 `[data-pcp=minbar]` 与 `#pcp-night216`。view 验证显示密度、透明度、复位和省电、全局暂停、工具三项的定位及独立点击。view-sync 单独验证可选规划页的同步监听，未把它计作浏览器操作。
- 提醒的 13 个标识为 rem-mark、rem-tip、rem-notify、rem-banner、rem-ring、rem-lead、rem-berry、rem-egg、rem-daily、rem-weekly、rem-world、rem-mega、rem-trade。reminders 逐个双向更改开关并核对提前量。通知是否真正送达手机仍待实测。
- 队伍使用 `#screen-team.active` 的 `#team-slots`、`#pc-grid`、`#pc-search`。swap-reload 覆盖未确认后重载，swap-multi 用模拟时钟固定到拖动和落格之间取消，再核实第二席必须等第一席保存。多席换人未核实前不反复拖动。
- 世界首领、糖厂与方块测试进入 `#evt-pick.open` 的 `#evt-team`，逐格核对回执、锁定、撤销、切号及不代开战。卡顿时仍应立即拦截过期面板，不能依赖延迟绘制。
- 地下使用 `#ug-root` 和原生选队框。ug-window 另外复用十次求解进行八小时三方案对照，仅供模拟，不能作为实收凭证。
- 固定安装包、线上 DOM、安卓触屏、真实存档和两设备仍需单列。以上任何一行都不能替代正式两轮全量及整机 CPU 测量。

## 各图车头的历史回放

用 2.1.15 附带的离线引擎，核对三个 JS 文件的 SHA-256 后运行。脚本不接受外部游戏文件。沿用原表满级异色车头、五名 50 级乘客和同一组试验编号 501 至 532。每趟开始关闭换人，同场打满三回合且队列为空、对方还有存活成员时，从下一回合开启至本趟结束。这是本次对“前关后开”的模拟定义，仅在比较页提供，不改游戏开关。相同初始随机样本下战况和经历时间可以不同。

从仓库根目录分别执行 `node scripts/replay-switch216.cjs 0 3 all > /tmp/switch-0.jsonl`，将分片序号与输出文件改为 1 和 2 各执行一次，再运行 `python scripts/pack-switch216.py /tmp/switch-?.jsonl` 只读比对。重建时显式加 `--write`。本次 3 个分片依序为 741、741、702 行，SHA-256 如下。

    7fd295cdd1c0e4fde2ae009759a8888a78a9d406d6ef3623bb897ce9b00791df  switch-0.jsonl
    ed3a0103623cb659c145e137d1a3adeb28e234fcbebc234a9d26eb8d77214806  switch-1.jsonl
    12fe4c2d7a0e37f8c553ca75469380673e0159b1c6b03cfe064203909ae0218b  switch-2.jsonl

56 个地图时段 × 13 个车头 × 3 个策略 × 32 趟，共 69888 趟。旧表全关、全开 1456 行完全匹配。前关后开 728 行中 521 行全胜且车头未倒，654 行的收益或战况和全关不同。23296 趟中 20788 趟触发开关，不代表实际发生换人。漏片、重复、旧表胜数变动和触发数超过 32 均拒绝。

| 首位策略 | 全关 | 全开 | 前关后开 |
| --- | ---: | ---: | ---: |
| 乘客经验加经验糖折算 | 4 | 50 | 2 |
| 原表现金和模拟卖款折币 | 13 | 32 | 11 |

经验榜仅两次由第三策略胜出，较前两者最佳高 0.13% 和 0.14%。短测差异不足以替换原长测排班。折币沿用旧表可比定义，未扣受保护库存和复投时间，不可当作可售清单或净收益。未调用出售、换队或战斗操作。当前游戏、玩家持有情况与实战收益另核。

## QA-2.1.14 清单外八项

在 `scripts/verify-legacy216.py` 中逐个调用原脚本。通用环境问题为原 Chromium 路径缺失，使用测试环境已有 Chromium 和 Firefox，Worker 由本地回环服务供给资源。以下按以往失败记录与本轮回执核对，未放宽超时。a02b539 上的 8 项在两浏览器均通过。后续结果和未通过项单列在 NATIVE216.md。

| 脚本 | 原因和保留的检查 |
| --- | --- |
| detail | 测试页缺样式和只读数据，核对原生详情卡和糖厂行位置、口味弹窗。 |
| market72 | 资源环境与普通、异色心愿分栏变化。保留四个不同心愿的原生手动点击，确认扩展不代点。 |
| mini | 模拟进度和已应用快照不同步。检查六种宽度、时钟、暂停恢复、Mega 进度与真实 HUD 点击处理。 |
| pair81 | 补齐模拟存档原文及拖动后的双向同步，逐格核对双人队、保存顺序和不代开战。 |
| queue | 旧定位和产品问题并存。恢复日程、缺形态加权排序和滚动保持。等待实际选中态，保留三期、七期、跨日和去重清空。 |
| seven | 页面位置和异步重绘时序变更。走完整预设与实际确认，核对八小时、整日和自选轮班。 |
| trade-layout | 补本地 Worker 依赖，查原生页签、稀有标注、退出清理及重新启用。 |
| ug-batch | 补原生活动节点与同步、租约，保留一至四队、取消、变更、慢回执、停止和中途失败九种情形，另核对预计返回时间。 |

## 双包只读核对

在有 Node 22+ 和 Playwright Firefox 的环境中，运行 `python scripts/verify-draft-pair216.py --firefox` 可将同一内存草稿临时装入空白桌面 Firefox 配置。仅在独立目录暂存未签名 XPI，退出时移除。沿用 verify-firefox201 和 verify-ug204 的 150 秒限制。游戏域名的文档请求被拦截并由本地夹具应答，其他网页请求拒绝。测试没有替换 WebExtension API。

安装后先测地下目标跨刷新、首领投球进度和省电切换，再测 280 宽的 HUD 八小时启动、暂停、760 横屏恢复和停机。默认自动补闪可能持有任务，在地图显式关闭后经 HUD 搜索进入队伍，验证 Worker 试算与原生换车头、保存顺序、搜索框复原和没有规划 iframe。最后分别跑地下防重复、派遣和异色中断。桌面临时安装只验证离线扩展行为，不能推断安卓兼容、正式签名或线上宿主匹配。

`python scripts/verify-draft-pair216.py` 核对仓库内的正式版哈希与更新元数据，在内存用相同文件表和各端原 manifest 试装内容，检验脚本源码、归档完整性和双端非 manifest 成员逐字节一致性。试装沿用旧版本号，不写安装文件，不更新通道，不计发布验收。

正式 2.1.15 Chrome 与 Firefox Nightly 各 71 项。SHA-256 分别为 `017711d7b30b8a10a8c4e7f087bad8d557a0e3df910f00691d2ec1c713ca5e9f`、`c190cc2376a9eb34b9b5edd4cd5360b27539b95d5f47fb92b57a51e2df8bf7cd`。Nightly 无签名。仓库内另一个带 META-INF 文件的 XPI 版本是 0.2.9.14，不能代替当前签名版。未做签名链验证、安装、更新或线上下载验收。
