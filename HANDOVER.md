## 6.3.5 · VX635 · 自选对战塔目标和锁定 S、M 经验糖

对战塔默认取最近保存的纪录加 10 层，可手填、加减 10 层或恢复默认。按目标列出培养顺序、达标趟数和糖、宝石缺口。对战塔和糖果工厂按自动换人开启估算，游戏关闭时单独提醒。S、M 经验糖禁止出售，仍可喂。基线 769eb8a7，改动 b15b699c。游戏未单列最后一次失败的楼层，优先周纪录与正在打的已过层数，无周纪录才用历史最高。修改目标复用逐趟成绩。桌面 Chromium、Firefox 三尺寸离线通过，安卓实机未测。VX636 喂糖提速另验。见 [验证记录](QA-6.3.5.md)。

## 6.3.4 · VX634 · 结冰洛托姆自动重置不再卡在第 1 步

6.3.3 已经把假暴风雪改成等待。真暴风雪夜里，进度页还开着时会停在第 1 步：这一轮已经刷出结冰洛托姆也不关进度页，这一轮没有目标也不再点重新开始。6.3.4 在等待时先关掉进度详情再回冒险；重开时进度页开着也继续点游戏自己的「重新开始」。大约四轮出现一轮的重开还在，假暴风雪仍等待。闪光让路、换训练家停下、抓到后回巨人洞窟没改。模拟见 `tests/vx634-frost-step.test.cjs`。安卓真机未测。未增加自动挂机。见 [QA-6.3.4.md](QA-6.3.4.md)。

## 6.3.3 · VX633 · 全游戏 12 处换队全量修复与双浏览器矩阵实测 + 「💖 锁定优先好友（刷好友度）」全玩法支持 + 结冰洛托姆 0.6.35 暴风雪降级无限重置根治
在 `6.3.2`（`0c1fd27`）基线上响应玩家三项实操反馈（每日闪光团战截图 `5662.jpg` 不自动换队也不出「一键换队」钮、要求全量测试所有带换队的地方、新增锁定 2–3 位优先好友刷好友度，以及实测结冰洛托姆进本无限重置），完成两路零冲突升级（`VX633A/B`）：① **全游戏 12 处换队修复与双浏览器 100% 矩阵实测（`VX633B`：`chrome/game.js`、`tests/vx633-all-teamswitch-matrix.test.cjs`）**：根治 `validEntry411(s)` 在弹窗 `#evt-pick.open` 已打开后因背后 `#chroma-root`/`#raid-root`/`#map-root` 随后台战斗存盘重绘导致 `entry447` 断连而静默取消换队的真 Bug；修齐每日闪光团战 `split` 6 格（2 自有＋4 好友）在 `pickerStatus`/`preparePicker`/`fillOpenPicker` 中与 2 只自有队数量不匹配导致无「一键换队」按钮和离线无法换 2 只自有成员的问题；补齐 `fightOf` 区域匹配与超时重试钮；新增覆盖全部 12 处换队入口（每日闪光团战 84 好友真 Worker、15000 庆典、地下单槽 12 主题、地下多槽批量、传说区/精英 V、章节超级、传说超级、精英联盟、糖厂、方块、阿尔宙斯护盾/捕获、主线队伍页）的双浏览器手机/电脑矩阵测试全部 0 错全绿；② **「💖 锁定优先好友（刷好友度）」全端闭环（`VX633A/B`：`chrome/core.js`、`raid417.js`、`compute.js`、`joint-loans.js`、`worker.js`、`bg.js`、`vx570-ui.js`、`app.js`、`game.js`）**：纯本地私密保存于 `storage.local.pcpPriorityFriends633`（绝不进 `pcpSync` 或偏好导出），支持在游戏原生选队窗「好友借出的」列表点卡片角落 `☆/💖` 一键锁定（阻止穿透绝不误触上下场）及规划器设置页读取在线好友列表查看友好度等级与差几点满级；提供「优先刷这几位（默认）」与「只借这几位（严格锁定）」两档，完整接入每日闪光团战（4 好友槽优先填满并守住胜率底线）、地下单槽与联合排班（`jointLoans535` 优先分配锁定好友名额）及首领/联盟（`≥95%` 或 `≤2%` 胜率差优先借锁定好友，难关不强送）；③ **结冰洛托姆 0.6.35 暴风雪降级无限重置根治（`VX633A/B`：`chrome/core.js`、`app.js`、`game.js`）**：直核官方 `0.6.35` `MegaChapters.calm`，通关卡洛斯后 217 号道路非暴雪王超级团战整点的自然暴风雪会被游戏强制降级为普通下雪（`0%` 刷出结冰洛托姆，同步覆盖 120 号道路 `absolite` 雷暴降级），`rotomWeatherAt`/`eventOpen104`/`firstEventPlan`/`rotomSchedule` 与官方 `WEATHER.current` 逐小时 672 组 100% 零差异；另在 `firstEventTick` 增加静态事件连续重开 25 次未见目标自动停下提醒的保险丝。全套门禁：`vx633-priority-friends-rotom`、`vx633-all-teamswitch-matrix`、`vx632-team-switch-realworld`、`vx630-team-switch-rewrite`、`vx588-userscript-parity`、`vx600-soak-cdp`（常规 + `--stale-replacement`）、`audit-official569`（`0.6.35b` 20/20 规则 0 漂移）、`qa-domain569`（27/27）、`qa-ui443`（20/20）与双轮 `qa-core441`（36/36 × 2）全绿。未增加自动挂机。见[验证记录](QA-6.3.3.md)。基线 `0c1fd27`（`6.3.2`）。安卓 Firefox 真机实服复测与 AMO 签名待确认。

## 6.3.2 · VX632 · 根治真机换队卡「借用标签已变化」与 7 项隐藏换队缺陷（隐藏标签栏残留、地下记录页签、手机弹窗滚动虚表、收藏筛选与借宠顺序保护）
在 `6.3.1`（`238d792`）基线上响应用户安卓 Firefox 真机实测截图 `5660.jpg`（精英 V 对代欧奇希斯卡死「换队暂停 · 借用标签已变化」）及「换队问题太多能不能多修修」反馈，逐行对照官方 `0.6.35`（`dist/public-0635b-app.js`）`EventTeam`/`VGrid`/`Screens.team` 源码，一次性根治 **8 项已证实的真实换队 Bug**（`chrome/game.js`、`chrome/team-switch630.js`、`tests/vx632-team-switch-realworld.test.cjs`）：① **根治截图 `5660.jpg` 必现死循环**：官方 `EventTeam.F()` 在无借宠编队窗（精英首领/传说区/糖厂/方块/世界首领）仅把 `#evt-seg.hidden=true` 而不清空之前打开地下/团战时残留的 `<button data-tab="pc" class="on">`；`doSetEventTeam` 原来漏写 `:not([hidden])` 读到过期 `previousTab='pc'`，导致每次 `switchTab('pc')` 调 `friendTab472` 必抛「借用标签已变化」；现全部改为 `#evt-seg:not([hidden])`，且无可见标签栏且 `#evt-pc` 可见时直接放行；② **清扫 `game.js` 其余 11 处漏写 `:not([hidden])` 的 `#evt-seg` 查询**：彻底消除先看好友标签再进其他编队窗导致 `preparePicker` 被静默跳过、或误读隐藏好友计数的问题；③ **支持 `0.6.35` 地下手机版「记录（`log` / Carnet）」页签**：补齐 `friendTab472` 对 `#evt-log` 的校验，换队时从记录页切回电脑页、换完自动还原；④ **修复手机弹窗滚动与 `VGrid` 异步渲染漏找怪**：`findCell` 补齐按真实滚动容器（`#evt-pc` / `.evt-pick` / `#screen-team` / `document.scrollingElement`）步进扫描并派发 `scroll`，步进等待由 `22ms` 放宽至 `70ms`（命中即刻通过 `MutationObserver` 返回，防安卓 `rAF` 掉帧跳过卡片），`tapEl` 点击前若目标在视口外自动 `scrollIntoView`；⑤ **主线队伍页自动清掉 `#pc-fav.on` 收藏筛选**：避免手机端隐藏收藏胶囊导致找不到非收藏成员；⑥ **修复 `planEventOps` 借宠保护连带误伤自有队员**：仅保护已借好友 `f:` 成员，不再让乱序自有成员被迫走拖动或撞超级/传说上限；⑦ **放宽 `runEvent` 步后校验以兼容官方合法原位替换**（如拖到占用格或 `pe()` 自动顶替同种/超级位），同时继续拦截外部意外变队；⑧ **点「继续换队」立即清 `press416` 防手机 500ms 触摸延迟**，并补齐章节超级团战手动点继续换队的 `zone:9000000+bid` 目标键。全套门禁：`vx632-team-switch-realworld`（双端 390/1280px 5 大真实场景全绿）、`vx630-team-switch-rewrite`（双端全绿，拖动减至 11）、`vx620-game-0635`、`vx617-joint-watchdog`、`vx611-stale-replacement`、`vx600-slot-registry`（4 空 catch）、`visible498`、`autoswitch565.ui`、`vx582-pusher-teamswitch.ui`、`vx600-soak-cdp`（常规 + `--stale-replacement`）、`audit-official569`（`0.6.35b` 0 漂移）、`qa-domain569`（27/27）、`qa-ui443`（20/20）与双轮 `qa-core441`（36/36 × 2）全绿。未增加自动挂机。见[验证记录](QA-6.3.2.md)。基线 `238d792`（`6.3.1`）。安卓 Firefox 真机复测与 AMO 签名待确认。

## 6.3.1 · VX631 · 地下 12 主题升级为 36 只互不重复专属主力（覆盖每天 10 趟）+ 每区第 2/3 替补队与前 15 名替补池
在 `6.3.0`（`5ae85fb`）基线上响应玩家实操反馈（地下每只怪每天只能出战 1 次、一天要派 10 趟 = 30 只，旧版 12 主题反复共用原始固拉多/原始盖欧卡失去培养指导意义），完成两路零冲突升级（`VX631A/B`）：① **36 只全局互不重复 12 区联合排班 + 每区 3 队与前 15 名替补池（`VX631A`：`scripts/precompute-endgame565.cjs`、`chrome/data/endgame565.json`、`tests/vx631-ug-36-disjoint-bench.test.cjs` 及同步 `vx621`/`vx630` 测试）**：按官方 `0.6.35` 引擎、严格把普通/异色、本体/Mega 当成独立个体，联合跨图优化算出 12 主题共 **36 只零重复专属首发**（开放档合计预计 `4,266.3` 层、每图 `334.6–389.8` 层；全 Mega 档合计 `4,279.5` 层；全部纳入终极核心，开放档 127 核心 / 全 Mega 档 132 核心，原有 313 条全局口味 100% 保持不变）；每个主题再产出同图 9 只互不重复的 **1/2/3 队**（覆盖同区连出 2–3 次）以及 **前 15 名强力替补池**（12×15 = 180 个替补位，`precompute --check` 实测 `6.87s`）；② **终极培养与地下页直观展示（`VX631B`：`chrome/endgame-view565.js`、`chrome/app.js`、`chrome/style.css`、`tests/vx631-ug-bench-ui.test.cjs`）**：在「终极培养 → 地下通道」顶部新增「每天 10 趟不撞车 · 36 只总毕业进度」及可展开 36 只总名单，每个主题卡片显示预计层数、3 只专属主力、可展开的第 2/3 替补队和 15 只强力替补池（按展开惰性渲染零首屏拖慢），并同步接到地下页「分区模拟」和一键直达按钮。全套门禁：`vx631-ug-36-disjoint-bench`、`vx631-ug-bench-ui`（双浏览器 320/390/820/1280px 零溢出）、`vx630`/`vx621`/`vx610`/`endgame565`、`vx600-soak-cdp`、`audit-official569`（`0.6.35b` 0 漂移）、`qa-domain569`（27/27）、`qa-ui443`（20/20）与双轮 `qa-core441`（36/36 × 2）全绿。未增加自动挂机。见[验证记录](QA-6.3.1.md)。基线 `5ae85fb`（`6.3.0`）。安卓/iPad 真机实服验收与 AMO 签名待确认。

## 6.3.0 · VX630 · 换队模块从头重写 + 地下 12 主题新毕业队全齐 + 8 只传说超级最后一档闪光省钱冲关攻略 + 全插件文案「说人话」大通刷
在 `6.2.1`（`87d4bbc`）基线上响应用户四项核心点菜，完成四路零冲突大版本升级（`VX630A/B/C/D`）：① **换队引擎独立重写（`VX630A`：`chrome/team-switch630.js`、`chrome/game.js`、`chrome/manifest.json`、`manifests/firefox-classic.json`、`tests/vx630-team-switch-rewrite.test.cjs`）**：直读官方 `0.6.35` `EventTeam`/`Screens.team` 源码后抽离独立干净模块 `PCTeamSwitch630`；活动选队（地下/团战/首领/联盟/糖厂/方块）优先走官方原生同步单击上下场（彻底规避手机滚动、视口裁剪与 `Ae=16px` 短距离拖动误判删怪），保留拖动兜底（起终点强制 `≥32px`、中止前先移出落点防 `pointercancel` 误删）；修复 `0.6.35` 队员在地下/培育屋/交换时原位 `.slot.empty.evt-gone` 导致 `队伍尚未同步` 报错；主线换队保留加固拖动、`#team-mini` 适配与存档核对；双浏览器手机/电脑实测 42 次单击 + 12 次拖动 + 55 次存档校验全绿；② **地下 12 主题全部补齐新毕业队（`VX630B`：`scripts/build-ug-guides630.cjs`、`chrome/data/guides.json`、`scripts/precompute-endgame565.cjs`、`chrome/data/endgame565.json`、`chrome/compute.js`、`tests/vx630-ug-12-graduation.test.cjs`）**：用 `0.6.35` 引擎重写全部 12 主题毕业队表（每区 10 支含传说 + 6 支无传说，共 192 支合法队），同步刷新 `endgame565.json`（双档 92 合法队、120/126 核心、313 口味稳定一致）并修复 `theoUgPlan`/`theoRun` 在新主题空 `cand` 下只能凑 11 队的坑；③ **8 只传说超级最后一档闪光最低成本冲关攻略（`VX630C`：`chrome/mega-shiny-guide630.js`、`chrome/planner.html`、`chrome/style.css`、`tests/vx630-mega-shiny-guide.test.cjs`）**：在「首领与团战」新增 `🔥 传说超级闪光攻略` 子页与首领详情直达钮，按当前真实存档与 `0.6.342`/`0.6.35` 重调后异色捕获战参数，按性价比逐步算出「借 1 只好友主力 + 最少经验糖/口味方块/传说宝石」冲上 35% 勉强过线 / 60% 较稳的路线（打不过会诚实提示别乱花材料并给替补建议），并精确列出缺的传说宝石对应**尚未领取的精英首通清单**及地下拆晶洞/推币机/方块/糖厂刷取路线，支持一键带队跳转胜率计算器继续微调；④ **全插件文案通刷「说人话」（`VX630D`：`chrome/app.js`、`view140.js`、`vx570-ui.js`、`endgame-view565.js`、`boss-calc584.js`、`trade428.js`、`grad-view403.js`、`push425.js`、`tests/vx630-plain-chinese.test.cjs`）**：系统替换八大界面文件里的工程黑话与晦涩表述，零破坏现有功能与交互。全套门禁：`vx630` 四项、`vx621`/`vx620`/`vx617`（`-78.0%`）/`vx581`（64 文件 LF 语法）、`vx600-soak-cdp`（常规 + `--stale-replacement` 双过，监听零漂移）、`audit-official569`（四版本 0 漂移）、`qa-domain569`（27/27）、`qa-ui443`（20/20）与双轮 `qa-core441`（36/36 × 2）全绿。未增加自动挂机。见[验证记录](QA-6.3.0.md)。基线 `87d4bbc`（`6.2.1`）。安卓/iPad 真机实服换队体感、真实存档攻略效果与 AMO 签名待确认。

## 6.2.1 · VX621 · 终极培养补齐 0.6.35 全部 12 地下主题（双档 92 合法队）+ 登记官网新 0.6.35 构建 `443c0fff1a`/`4683d5b759` + 对战塔异色蛋异形态家族判定对齐
在 `6.2.0` + 资讯 `0ff01b7`（`0.6.35`）基线上完成两路零冲突收尾升级（`VX621A/B`）：① **终极培养补齐 0.6.35 新增 6 个地下主题（`VX621A`：`scripts/precompute-endgame565.cjs`、`chrome/data/endgame565.json`、`tests/endgame565.test.cjs`、`tests/vx610-endgame-mega.test.cjs`、`tests/vx621-endgame-12ug.test.cjs`）**：保留原有 6 主题参考队与全部 313 条全局唯一口味不变，按 0.6.35 真引擎确定性求解繁茂/工业/冰封/骸骨/巢穴/陨石 6 个新生态双档 3 人毕业队（`已开放` 125 核心、`含全传说 Mega` 129 核心，双档共 92 支合法队，严格维持本体与 Mega 分离；`precompute --check` 仅 `4.18s`），双端 390/820/1280px 零溢出零报错；② **登记线上最新 0.6.35 构建 + 对战塔异色蛋形态归家族（`VX621B`：`chrome/core.js`、`tests/vx621-tower-egg-0635.test.cjs`）**：核对官网最新脚本 `app.443c0fff1a.js`（`BUILD=4683d5b759`，仅增 `DevWord`，`audit-official569` 20/20 规则 0 漂移）并正式登记入 `AUDITED_BUNDLES558`/`auditClient558`（保留 `cd5ebdd3b7`，未知哈希仍安全降级）；同步 0.6.35 官方 `Tower.eggList` 逻辑，按 `d.forms`/`d.megas` 缓存映射把南瓜精大小、花蓓蓓颜色、彩粉蝶花纹等 178 个异形态/Mega 还原到原种参与家族与缺种优先判定，容量判重保留独立槽位。全套门禁：`vx621-endgame-12ug`、`vx621-tower-egg-0635`、`vx620` 三项、`vx610-endgame-mega`、`vx600-soak-cdp`（常规 + `--stale-replacement`）、`audit-official569`（四版本 0 漂移）、`qa-domain569`（27/27）、`qa-ui443`（20/20）与双轮 `qa-core441`（36/36 × 2）全绿。未增加自动挂机。见[验证记录](QA-6.2.1.md)。基线 `0ff01b7`（`6.2.0` + `0.6.35` 资讯）。安卓/iPad 真机实服回执与 AMO 签名待确认。

## 6.2.0 · VX620 · 完整同步官方 0.6.35 地下通道大改版（12 主题生态、30s/阶梯/≥250层 5s 挖墙计时、边际分布精确降算、原生选人器灰格与起点下拉兼容及 `#56` `cd5ebdd3b7` 登记）
在 `6.1.7`（`9ea476d`，完整保留正在合排/自动组队看门狗与 `81.2%` 缓存减算、官方 `0.6.342` 全机制、终极培养双档 Mega 与全局深靛紫暗夜 UI）基线上，直读官网线上 `0.6.35` 公开脚本（`app.cd5ebdd3b7.js`）与官方中文更新日志，完成三路零冲突并行升级（`VX620A/B/C`）：① **地下 12 主题引擎数据与加速挖墙计时（`VX620A`：`chrome/data/ug.json`、`chrome/calc.js`、`chrome/engine-data570.js`、`scripts/audit-official569.cjs`）**：原 6 主题逐字节保留，新增 6 大生态（`lush` 繁茂、`industrial` 工业、`frozen` 冰封、`ossuary` 骸骨、`hideout` 巢穴、`meteor` 陨石，总体积仅增 `2,573 B`，含 151/251/386/721 全阶段官方野怪/守护者与巢穴百变怪规则），同步 `0.6.35` 挖墙计时提速（基础 `WALL_MS=30000`、起点阶梯 `WALL_FROM={25:28000,50:25000,75:22000,100:18000,150:10000}`、`≥250` 层 `WALL_DEEP=5000`）；`audit-official569` 新增 5 条 `0.6.35` 地下核验规则，三版本官方脚本（`0.6.35` `rules=20`、`0.6.342` `rules=15`、`0.6.332` `rules=7`）全部 `drift=0`；② **12 主题多端展示、`#56` 构建登记与动态边际分布降算（`VX620B`：`chrome/core.js`、`chrome/app.js`、`chrome/endgame-view565.js`、`chrome/view140.js`、`chrome/compute.js`）**：补齐全部 12 主题中文名、图标、今日地下识别与新版挖墙估时，`AUDITED_BUNDLES558` 登记线上 `0.6.35` 构建 `cd5ebdd3b7`；在 `compute.js` `dispatchSlots` 中引入 `dispatchMarginals` 边际分布精确约简（并加陌生主题回退守卫），彻底根治 12 主题多槽排程状态爆炸 OOM（`vx587` 恢复 4/4 全绿，`vx602` 10 趟固定起点由 `10,255 ms` 压降至 `345.8–412.8 ms` / `146.8–165.4 ms` / `71.4–76.5 ms`，降幅 `-96%`）；③ **游戏页 12 主题多语识别、`busyCell` 灰格防误拖与选队窗内置起点联动（`VX620C`：`chrome/game.js`）**：地下 12 主题全覆盖中（简/繁）/法/英/西四语及旧版别名；按官方 `.ug-out`、`data-out`、`.evt-gone` 实施 `busyCell620` 占用保护，虚表与寻卡零灰格误拖；固定起点同步大厅与选队窗内置 `<select>` 并尊重手动覆盖与自动模式，空 `catch` 保持 4 个、离页全局监听归零。全套门禁：`vx620-ug-0635`、`vx620-ui-0635`（双端 390/820/1280px）、`vx620-game-0635`、`vx587`、`vx602-ug-fixed-start`、`vx610-endgame-mega`、`vx611-official-06342`、`vx611-stale-replacement`、`vx616-intel-06342-closure`、`vx617-joint-watchdog`、`vx600-soak-cdp`（常规 + `--stale-replacement`）、`audit-official569`（三版本 0 漂移）、`qa-domain569`（27/27）、`qa-ui443`（20/20）与双轮 `qa-core441`（36/36 × 2）全绿。未增加自动挂机。见[验证记录](QA-6.2.0.md)。基线 `9ea476d`（`6.1.7`），官方实包 `app.cd5ebdd3b7.js`（`0.6.35`）。安卓/iPad 真机实服联机回执与 AMO 签名待确认。

## 6.1.7 · VX617 · 根治「正在合排 / 自动组队」卡死、编队弹窗残留堵锁、`solve161` 等待态无超时及浏览界面误停 + 修复 `reqId582` 合排缓存失效与 `-81.2%` 无损减算
在 `6.1.6`（`4a646f9`，完整保留官方 `0.6.342` 构建审计登记、玛纳霏双任务蛋进度、地下双基线及全部既有功能）基线上，逐条对照用户提交的《「正在合排」卡住问题分析与修改说明》与当前 `6.1.6` 真实运行链路完成五项闭环根治（`chrome/game.js`、`chrome/boss-calc584.js`、`chrome/bg.js`）：① **好友借宠在线桥接加固与零监听泄漏（`boss-calc584.js`、`game.js`、`bg.js`）**：修复 `requestLiveFriends` 超时未解绑 `window` `message` 监听的泄漏，手动点「↻ 刷新好友借宠」透传 `force: true` 强制刷新 `refreshFriendBridge570(true)`（放宽 MV3 冷唤醒桥接窗口），父窗无在线列表时自动回退 `readFriendsAnyTab584` 且后台按活跃页签优先扫描全部已开游戏页；② **自动化异常必关 `#evt-pick.open` 防堵死全局租约（`game.js`）**：`doSetEventTeam`（无外部 `picker` 或批量 `closing566` 异常时）、`fillRaid88`（去除 `guard(picker)` 豁免）、`openBay566`/`visitBay535`/`batch8` `finally` 均确保自动打开的 `#evt-pick.open` 必被关闭，杜绝残留弹窗卡死 `huntBlocked()`；玩家手动打开的选队窗异常暂停时保留窗口供点「继续换队」，并修复 `finally` 先调 `check()` 抛错导致 `#evt-search` 搜索词与好友标签未还原的问题；③ **`solve161` 8 秒等待看门狗 + 根治两处真「正在合排」死锁（`game.js`）**：`solve161` 的 `wait()` 新增 8 秒看门狗 `waitWatch161`（首次等待主动触发 `offerSave` 拉取存档，超时穿透手机省电 `economy110` 翻转为明确超时文案与「重试」按钮，关窗零定时器残留）；修复 `stopFriend472()` 被临时弹窗/切页 `clearMarks()` 中断时遗留 `opening.running=true` 导致永久卡死「正在合排 · 好友可借 N 只」且不出「继续换队」按钮的真死锁（同步处理 `ug` Worker `idle` 空回包）；修复 `previewUnified568` 失败/早退未清理 `ugUnifiedTask568` 或未触发重绘导致卡在「正在同步好友合排…」的问题（引入 `ugUnifiedFailSig617` 零死循环重试）；④ **取消策略区分取消动作与普通浏览（`game.js`）**：地下 `interrupt514` 仅响应取消按钮、`Escape`、`[data-evt-close]`、非地下切屏页签及原生出发/召回钮，滚动页面、展开奖励详情或按普通修饰键不再误停 `busy8`；`takeOverPicker` 在后台纯算合排阶段（`!filling617`）触摸选队窗空白处/滚动列表不再误杀合排；⑤ **修复 `friendKey507` `reqId582` 缓存击穿与 `-81.2%` 无损减算**：剥离 `friendKey507` 中递增的 `reqId582`（恢复重开首领/团战/联盟选队窗 `memo507` 0ms 缓存命中，`friendcache507.ui` 6/6 全绿），并对 `snap.mons` 做 `WeakMap` 预序列化及 `boss-calc584` 6 槽选单记忆化，600 宠 9 轮 A/B/B/A 交替中位耗时 **`34.05 → 6.42 ms`（`18.8%`，`-81.2%`，逐字符 100% 一致）**。全套门禁：`vx617-joint-watchdog`（5/5 含双端 E2E + A/B/B/A 基准）、`friendcache507.ui`（6/6）、`friends472.ui`（11/11）、`vx584-boss-calc`（单测 5/5 + 双端 UI 6/6）、`vx582-pusher-teamswitch.ui`、`ug-turbo566.ui`（22/22）、`autoswitch565.ui`、`abort456.ui`（24/24）、`vx600-slot-registry`、`vx611-stale-replacement`、`vx600-soak-cdp`（常规 + `--stale-replacement`）、`audit-official569`（双版本 0 漂移）、双轮 `qa-core441`（36/36 × 2）、`qa-domain569`（27/27）与 `qa-ui443`（20/20）全绿。未增加自动挂机。见[验证记录](QA-6.1.7.md)。基线 `4a646f9`（`6.1.6`），资讯 `e901c17`。安卓/iPad 真机实服联机回执与 AMO 签名待确认。

## 6.1.6 · VX616 · 闭环官方 `0.6.342` 资讯交接（`e901c17`：`#56` 构建登记 + 玛纳霏双任务蛋规划页与培育屋固定颜色提示 + 地下 `0.6.34` 双基线标注）
在 `6.1.5`（`c8c2dee`，完整保留原生卡片黄/红线切换、战斗预测复核、对战塔独立 11 趟模拟、地下水晶队容错及 `6.1.1` 全部 `0.6.34–0.6.342` 核心机制）基线上，逐项核对远端资讯分支最新交接 `e901c17` 并关闭剩余 3 项明确缺口：① **`BUILD-DRIFT #56`（`chrome/core.js`）**：基于 `audit-official569` 实测 `app.9cd34683c1.js`（`910/910` 物种、`324/324` 相克、`437` 招式、`15` 规则，0 漂移）与 `6.1.1` 全机制同步，将 `9cd34683c1` 正式登记入 `AUDITED_BUNDLES558`（`0.6.342`），消除真实线上 `0.6.342` 玩家的「未登记构建」误判；未知构建仍保持安全降级；② **`MANAPHY-634`（`chrome/core.js`、`chrome/app.js`）**：`PCP.slim` 仅在存档存在 `adv.questFrom['egg:490'|'egg:490:shiny']` 时按需透传 `manaphy616`（旧存档 0 字节增量，100% 保持 `worker547` 连续性一致）；规划页 `questProgress` 新增玛纳霏首颗蛋（20 蛋）与第二颗任务蛋（100 蛋 + 玛纳霏入队 + 220/223/226 水道）独立进度卡与进度条，培育屋「现在的蛋」对玛纳霏蛋显式标明固定颜色无需消耗异色树果；③ **`UG223`（`chrome/app.js`）**：当 `under.top > 0` 且 `under.best < under.top` 时，在地下通道固定起点行并列标明「新纪录 X 层（0.6.34 前历史最高 Y 层 · 已保留起点）」，清晰区分 12 月 7 日深层改版前后基线；④ **顺带修复 `6.1.4` 对战塔昼夜缓存误失效回退（`chrome/tower.js`）**：`clockKey614` 仅保留 UTC 日历日（移除 `0.6.33+` 对战塔不生效的本地昼夜时段，恢复 `v0633_559` 与 `qa-domain569` 27/27 全绿且避免每日 3 次多余 11 趟重算）。全套门禁：`vx616-intel-06342-closure`（单测 + 双端 390/820/1280px UI）、`audit-official569`（`0.6.342` & `0.6.332` 双 0 漂移）、`vx600-soak-cdp`（常规 + `--stale-replacement`）、`vx588-app-hygiene`、双轮 `qa-core441`（36/36 × 2）、`qa-domain569`（27/27）与 `qa-ui443`（20/20）全绿。未增加自动挂机。见[验证记录](QA-6.1.6.md)。基线 `c8c2dee`（`6.1.5`），资讯 `e901c17`。安卓/iPad 真机实服回执与 AMO 签名待确认。

## 6.1.5 · VX615 宝可梦卡片顶部黄线、红线切换。按训练家保存，切换不扣糖，红线 0、1 阶禁用一键喂糖。 见 [QA](QA-6.1.5.md)。

## 6.1.4 · VX614 战斗预测复核与减算。对战塔按日期和时段缓存，首领多核对一胜之差，每日借队接近时复算，方块复用当天结果。 见 [QA](QA-6.1.4.md)。

## 6.1.3 · VX613 / C05 对战塔重打默认全程自动换人，11 趟逐趟从第 1 层独立模拟，移除跨趟复制战况，旧预测缓存失效。保留本轮续算与换人开关对照。模拟通过，安卓实战待验。见 [QA](QA-6.1.3.md)。

## 6.1.2 · VX612（VX567 复发，#32）地下第 2 队水晶选队遇到线程中断、数据或消息失败、无响应时，在原 18 秒内自动改用内置后台算法一次。保留取消、锁定、起点和实际选队核对，不自动出发。官方 0.6.342 脚本离线双浏览器 10/10，核心两轮 36/36，安卓真机待验。见 [QA](QA-6.1.2.md)。

## 6.1.1 · VX611 · 同步官方 0.6.34–0.6.342 全部核心机制（8 只传说超级异色首领重调、地下 `under.top` 迁移防误锁、玛纳霏第二颗蛋、异色交换放宽与实付撤单费）+ 彻底根治 `--stale-replacement` 监听与节点泄漏
在 `6.1.0`（`812d2a5`，完整保留终极培养双档 Mega 严格分离与全局深靛紫暗夜 UI 翻新）基线上，直读官网线上 `0.6.342` 公开脚本（`app.9cd34683c1.js`）完成三路零冲突升级（`VX611A/B/C`）：① **传说超级团体战「异色捕获战」0.6.341/0.6.342 重调同步（`VX611A`：`chrome/calc.js`、`scripts/audit-official569.cjs`）**：同步官方 `Le` 表 8 只传说超级异色首领倍率（`71501` `[0.8, 0.965]`、`71502`/`73801` `[0.8, 0.97]`、`73811` `[0.8, 0.98]`、`73821`/`73831`/`73841`/`77191` `[0.8, 0.96]`），精英 I–V 与基础参数 100% 保持不变，`C.bossWin` 与胜率计算器 `PCBCalc584.simulateTeam` 自动同步新胜率（原始固拉多 `73831` 异色血量 `27,742 → 22,194`、原始盖欧卡 `73821` `30,054 → 24,043`）；`audit-official569` 新增 8 条官方异色倍率自动校验（`0.6.342` `rules=15`、`0.6.332` `rules=7` 均 0 漂移）；② **官方 0.6.34–0.6.342 地下、玛纳霏与交换三项适配（`VX611B`：`chrome/core.js`、`chrome/compute.js`、`chrome/strategy.js`、`chrome/trade428.js`、`chrome/vx570-ui.js`、`chrome/app.js`）**：`PCP.slim` 补传 `S.under.top` 并新增 `PCP.ugPeak611(under) = max(best, top)`，彻底修复 0.6.34 地下清零迁移后 `best=0, top=150` 把已解锁 25–150 起点误判为未解锁的实时线上 Bug；补齐玛纳霏第二颗任务蛋 `egg:490:shiny`（`after: 490`、`eggs: 100`、`team: [490]`、神奥 220/223/226 水道及独立 `questFrom['egg:490:shiny']` 计数）；`market72()` 与 `game.js` 同步移除异色交换心愿的普通图鉴前置限制（保留百变怪与任务种保护），`tradeLedger107`/`trade428.js` 区分挂单实付撤单损失与未知状态（绝不拿当前报价充数）；③ **根治强制重载 `--stale-replacement` 元素级监听与 DOM 节点泄漏（`VX611C`：`chrome/game.js`、`chrome/hud-health.js`）**：离页与旧实例替换时彻底销毁自建 HUD/悬浮条/工具栏/样式根节点并经 `AbortSignal` 解绑全部元素级监听，`vx600-soak-cdp --stale-replacement` 实测监听器由 `360 → 411 → 462 → 513` 压平为 **`360 → 360 → 360 → 360`**、DOM 节点由 `586 → 1895` 压平为 **`586 → 588`**、堆内存由 `19.71 MB` 降至 `9.96 MB`，5 次连续强制替换每轮零漂移，同步完成 `game.js` 全部 `under.top` 消费端与缓存适配（空 `catch` 保持 4 个）。全套门禁：`vx611-mega-shiny-06342`、`vx611-official-06342`、`vx611-stale-replacement`、`vx600-soak-cdp`（常规 + `--stale-replacement` 双过）、`audit-official569`（`0.6.342` & `0.6.332` 双 0 漂移）、双轮 `qa-core441`（36/36 × 2）、`qa-domain569`（27/27）与 `qa-ui443`（20/20）全绿。未增加自动挂机。见[验证记录](QA-6.1.1.md)。基线 `812d2a5`（`6.1.0`），资讯 `4f78cab` + `news-zh.json`（`0.6.342`）。安卓/iPad 真机实服回执与 AMO 签名待确认。

## 6.1.0 · VX610 · 终极培养全面补齐 Mega（双档 + 本体/Mega 严格分离）与全局深靛紫暗夜 UI 视觉翻新
在 `6.0.2`（`80a7f4d`，完整保留地下通道全局固定起始层设置、`6.0.1` 每日闪光团体战可 +1/变糖精准提示与 `6.0.0` 72h CDP 零泄漏压测成果）基线上，完成三路零冲突并行升级（`VX610A/B/C`）：① **终极培养全面补齐 Mega 且严格双种分离（`VX610A`：`scripts/precompute-endgame565.cjs`、`chrome/data/endgame565.json`、`chrome/data/obtainable.json`、`chrome/graduation403.js`、`chrome/endgame-view565.js`）**：严格按用户要求将未 Mega 本体与 Mega 形态当成两只完全不同的宝可梦独立计算、匹配与展示（拥有本体+进化石绝不计为拥有 Mega）；`obtainable.json` 放行已实装的 `73801` 超级拉帝亚斯与 `73821` 原始盖欧卡；`graduation403.js` `open408` 放行已官宣 2026-12-29 登场的 `73831` 原始固拉多并新增 `openAllMega610` 放行全部 8 只传说 Mega + 42 只普通 Mega；重算 `endgame565.json` 双档表（`已开放终极` 125 核心、`含全传说 Mega` 128 核心，313 条全局唯一口味稳定一致，并同步修复旧地下火山参考队盖欧卡与原始盖欧卡同队非法项，80 队 100% 合法）；`endgame-view565.js` 新增持久化双档切换芯片与紫色 `MEGA` 徽章，严守 `vx581` 单统一 ROI 卡不变量；② **规划面板全局深靛紫暗夜 UI 视觉翻新（`VX610B`：`chrome/style.css`）**：统一深空蓝紫卡片层次、柔和边框高光、分段式导航与芯片、异色温润金辉底托、地下全局起点行与折叠细节视觉，兼容 5 套配色皮肤且绝不向滚动大列表引入 `backdrop-filter`/`will-change`，双浏览器 64 个页面场景（`320/390/820/1280px`）零溢出、触控区合规、对比度达标；③ **游戏原生注入卡片视觉统一融入本体（`VX610C`：`chrome/game.js`）**：每日闪光团体战卡、地下顶栏与路线卡、悬浮条及选队推荐条统一为贴合游戏本体的深靛紫磨砂风格，零新增监听器、空 `catch` 保持 4 个、双端三尺寸对比度 ≥4.5 零溢出。全套门禁：`vx610-endgame-mega`、`vx610-ui-polish`、`vx610-native-ui`、`precompute-endgame565 --check`、`endgame565`、`audit-official569`（0 漂移）、双轮 `qa-core441`（36/36 × 2）、`qa-domain569`（27/27）、`qa-ui443`（20/20）与 `vx600-soak-cdp`（72h CDP 零泄漏）全绿。未增加自动挂机。见[验证记录](QA-6.1.0.md)。基线 `80a7f4d`（`6.0.2`），资讯 `4f78cab`。安卓/iPad 真机实服视觉帧率与 AMO 签名待确认。

## 6.0.2 · VX602 · 地下通道全局固定起始层设置（长期持久化有效）
在 `6.0.1`（`b120ca7`）基线上响应用户新需求（地下增加全局起始层选择并长期有效固定）：① **持久化偏好与安全解锁降级（`chrome/core.js`、`chrome/vx570-ui.js`）**：新增 `PCP.ugStartFloors602`（`0` 自动起点及官方 `START_FLOORS` `1/25/50/75/100/150`）、`PCP.ugStart(snap)`（若切到低进度小号 `under.best < 固定层` 自动安全降级至已解锁最高层，不破坏原持久化偏好）及跨页冲突保护同步 `PCP.ugStartSelection602`（同时持久化至 `storage.local.pcpUgStart`、`localStorage['pcp-ug-start']` 与 `PREF_ALLOWLIST` 偏好导入导出，跨日/刷新/重启长期固定）；`ugRoster.stamp()` 在自动模式保持逐比特不变、固定起点严格隔离缓存；② **排班引擎严格锁定起点（`chrome/compute.js`、`chrome/cache.js`）**：`dispatchDay` 在 `fixedStart > 0` 时全链路（初排、换人、固定序列、顺序矩阵、局部降算与终报）仅在 `[fixedStart]` 上求解并跳过其余起始层模拟（10 趟固定 150 层仅 `76.4ms`）；③ **双端界面直出与原生下拉联动（`chrome/game.js`、`chrome/app.js`）**：游戏原生地下页顶栏与规划面板地下目标卡同步提供「全局固定起点」下拉框（未解锁层置灰），原生页切换固定起点时同步刷新空闲槽原生 `select[data-ug-from]`，一键配队与派出按 `r.start` 自动切换并核对生效。全套门禁：`vx602-ug-fixed-start`（4/4，含 `1/75/150` 实跑及双浏览器重载持久化与 0 溢出）、`vx588-app-hygiene`、`vx600-slot-registry`、`vx600-solver-turbo`、`vx600-soak-cdp`、`audit-official569`（0 漂移）、双轮 `qa-core441`（36/36 × 2）、`qa-domain569`（27/27）、`qa-ui443`（20/20）全绿。未增加自动挂机。见[验证记录](QA-6.0.2.md)。基线 `b120ca7`（`6.0.1`），资讯 `4f78cab`。安卓/iPad 真机实服地下派出回执与 AMO 签名待确认。

## 6.0.1 · VX601 · 每日闪光团体战「可 +1 多拿一只 vs 拿不了变糖」精确判定与重抽建议升级
在 `6.0.0`（`8c7d629`，已合入 `news-zh.json` 0.6.34–0.6.342 资讯）基线上，响应真实玩家闪光图鉴将齐时的实战反馈（截图 `5613.jpg`：六区水系御三家二阶全标「家族已齐 / 补缺价值相同」，无法分辨卡咪龟/沼跃鱼可留给超级位 `+1` 而蓝鳄/波皇子/双刃丸/呱头蛙会直接变糖）：① **按官方 `Game.isDup` / `fitsFamily` / `unplaced` 精准实现 `PCP.shinyKeep601`（`chrome/core.js`）**：严格计入箱子/队伍/培育屋/地下及在途交换挂单 `capture505.trades`、开放地区（含卡洛斯 Mega 位开关 `Ws()`）、分区联结 `link89` 与 `ONE_ONLY`（`489`/`17201`），与官方 `0.6.332` `isDup` 5 场景 × 721 物种 **`3605/3605` 零差异**；精准输出 `可+1·留超级`、`可+1·箱0只`、`可+1·可进化`、`可+1·余位` 或 `拿不了·变糖`；② **升级 `PCP.raids8` 评分与重抽建议**：保持「补空白家族 > 补缺失本体 > 家族未齐」原优先级不变，当家族已齐时自动将「可 +1」排在「会变糖」之上，直出 `建议保留 · 本次可+1（重抽会变糖）` / `建议重抽 · 可+1多拿一只（本次会变糖）` / `两侧均可+1` / `两侧均已满会变糖`；③ **双端界面一致直出与缓存精确失效（`chrome/game.js`、`chrome/app.js`、`chrome/raid417.js`）**：游戏活动页原生卡片（复用已加载 `wild` 缓存零额外请求）与规划面板同步在每张地区小卡高亮 `可+1·…` / `拿不了·变糖`，并在折叠区底部给出 1 行 `可+1（X/6）：…` 汇总，同步补齐 `raid417.daily` 对实体异色/交换/开放地区缓存键。全套门禁：`vx601-raid-keep`（5/5，含 3605/3605 官方对拍与双浏览器 390/820/1280px UI）、`audit-official569`（0 漂移）、双轮 `qa-core441`（36/36 × 2）、`qa-domain569`（27/27）、`qa-ui443`（20/20）与 `vx600-soak-cdp` 全绿。未增加自动挂机。见[验证记录](QA-6.0.1.md)。基线 `8c7d629`（`6.0.0` + 资讯），资讯 `4f78cab`。安卓/iPad 真机实服回执与 AMO 签名待确认。

## 6.0.0 · VX600 · 72 小时 CDP 零泄漏压测封板大版本（单所有权插槽 + 根治两处历史 `ReferenceError` + 切页 -53% + 求解器编排 -48% + 油猴瘦身 876 KB + 跨玩法 ROI 与 18 队互斥沙盘）
在 `5.9.0`（`702fcea`，完整保留 `5.8.0` 面板/游戏零泄漏与油猴实时借宠桥及 `5.9.0` 73 好友预筛修复、三引擎提速 56%、面板冷启 -29% 与全门禁脱钩 `src/`）基线上，完成终极收官 6 路零冲突集成与 2 处真实历史 `ReferenceError` 根治（`VX600A–F`）：① **单所有权原生插槽注册表 + `game.js` 空 `catch` 清扫 + 根治两处潜伏 `ReferenceError`（`VX600A`：`chrome/game.js`、`chrome/vx570-ui.js`）**：上线 `pcpSlotRegistry600`（10,000 次同签名挂载仅 1 次渲染、0 DOM 变更，离页 6 项资源计数全部归零）与只读 `window.__pcpHealthSummary600()`；`game.js` 残余空 `catch` 由 `198 → 4`（`-98%`，34 个新增静态诊断标签全部注册至 `diagTags590`）；经新诊断系统当场捕获并根治 `game.js:1502` `stGet('pcpRender74')` 跨作用域未定义（导致启动从未同步渲染模式）与 `game.js:13258` `clearMarks()` 幽灵 `btn.style.bottom` 两处长期被静默吞掉的真实 `ReferenceError`；② **规划页切页深度提速（`VX600B`：`chrome/app.js`）**：9 组交错 Chromium 480 宠实测，重复四次切页含排版 **`22.80 → 10.70 ms`（`-53.07%`）**、完整会话（首切+5 次回访）**`218.20 → 149.40 ms`（`-31.53%`）**，225 组 DOM 与表单状态 100% 一致，并暴露只读 `window.__pcpPanelHealth600()`；③ **油猴单文件包无损瘦身 876 KB（`VX600C`：`scripts/classic-build.cjs`、`scripts/classic-user.template.js`）**：去重 20 份共享脚本并逐字节 SHA-256 还原，严守无 `eval` CSP 兼容，`pcplanner.user.js` 由 `7,895,235 → 7,018,853 B`（**`-876 KB / -11.10%`**），Chromium 启动 `-18.0%`、Firefox 启动 `-22.6%`；④ **求解器编排层无损提速 48.5%（`VX600D`：`chrome/compute.js`、`chrome/tower.js`、`chrome/cf.js`、`chrome/graduation403.js`）**：18 次全结果零差异对拍全过，9 轮 A/B/B/A 合计墙钟 **`4820.33 → 2483.36 ms`（`-48.48%`）**、CPU **`-37.53%`**（首轮冷启 `-7.25%`、`grad_bloc -81.25%`、`raid_73831 -17.18%`、`ug_day -10.11%`）；⑤ **跨玩法 Top 3 ROI 优先引擎 + 18 队互斥备战沙盘（`VX600E`：`chrome/planner-store569.js`、`chrome/endgame-view565.js`）**：上线只读 `PCStore569.dailyPriority600`（折叠嵌于现有统一卡，严守 `vx581` 合并卡片不变量）与 `PCStore569.planDisjointTeams600`（18 队无重复 UID、含 Mega/同种规则与 1-swap 改进及缺口报告，为后续多队首领/阿尔宙斯活动做好数据驱动框架）；⑥ **真实 Chromium CDP 72 小时加速压测门禁（`VX600F`：`tests/vx600-soak-cdp.test.cjs`、`scripts/qa-tier590.cjs`）**：双页各跑 288 周期（模拟 72h + 3 次巴黎跨日 + 4 次换号 + 60 次切页 + BFCache + 重复注入），24h→72h 堆内存几乎持平（规划页 `15.03→15.34 MB`、游戏页 `8.33→8.71 MB`）、DOM 节点与监听零漂移、稳态长任务 `0`、静默异常 `0`、离页全局监听 `25→0` / `247→0`；全套 `audit-official569`（910/910、0 漂移）、双轮 `qa-core441`（36/36 × 2）、`qa-domain569`（27/27）、`qa-ui443`（20/20）与全部 VX600/VX590/VX588 专项回归全绿。未增加自动挂机。见[验证记录](QA-6.0.0.md)。基线 `702fcea`（`5.9.0`），资讯 `4f78cab`。安卓/iPad 真机 72h 实服耗电、联机回执、AMO 签名与强制旧实例 `--stale-replacement` 极端故障路径待后续跟进。

## 5.9.0 · VX590 · 修复 73 好友借宠漏强克制 Bug、三引擎逐比特提速 56%、规划页冷启 -29%、0.6.332 经济与健康胶囊直出界面及全门禁脱钩 `src/`
在 `5.8.0`（`5a072b3`，完整保留规划页/游戏页零泄漏与热点 DOM 缓存、油猴实时借宠桥、后台/读档缓存减算及 0.6.332 经济算法核心）基线上完成 7 路零冲突深度升级（`VX588G` + `VX590A/B/C/D/E/F`）：① **修复 `friends472` 大名单借宠预筛漏强克制真 Bug 与 `calc.js` 热路径减算（`VX590A`：`chrome/calc.js`）**：借宠超过 32 种不同战斗配置时按已选借宠 + 首领属性克制 + 异常状态手 + 各亲密度档位 + 高战力代表综合保留，`73` 借宠真实引擎找回 `g111` 勾魂眼（胜率 `6.84% → 15.04%`，`loans503` 5/5 恢复全绿），热路径 `friends472` `-32.2%`、`bossWin` `-38.9%`、`ugDepthFast` `-70.5%`；② **三引擎公共核去重与 100% 逐比特零 GC 提速（`VX590D`：`chrome/combat-core569.js`、`giant-engine.js`、`candy-engine.js`、`tower-engine.js`）**：下沉 `rankScale590`/`chapterIndex590`/`levelCap590` 等共享原语，19 场 / 12,759 步逐回合 100% 逐比特一致，A/B/B/A 9 轮中位墙钟 **`-56.02%`**（`1102.0 → 484.7 ms`）、CPU **`-58.06%`**（`242.0 → 101.5 ms`）；③ **规划页冷启动减负与四视口 `style.css` 打磨（`VX590C`：`chrome/app.js`、`chrome/style.css`）**：延迟解析非首屏大表 `atlas`/`special` 并优化首屏渲染，480 宠冷启首页 DOM 就绪 `-48.8% ~ -53.2%`、含首排 `-24.6% ~ -29.2%`，双浏览器 320/390/820/1280px 零溢出且关键触控区 ≥44px；④ **0.6.332 经济对照与诊断健康胶囊直出界面（`VX590B`：`chrome/view140.js`、`chrome/vx570-ui.js`、`chrome/trade428.js`）**：地下视图新增策略 A/B 碎片购传说对照（至尊不可拆/商店未知清晰标注、不改默认目标），交易助手分层展示 30/120 分钟高需求承诺、暂占/已扣/到期退费，设置页上线白名单标签零隐私 `后台静默异常` 胶囊；⑤ **全辅助模块空 `catch {}` 清零（`VX590F`：`boss-calc584`、`idle416`、`raid417`、`grad-view403`、`render-mode`、`worker`）**：空 `catch` `35 → 0`（37 处全部接入脱敏 `PCPD.swallow` 且全部白名单标签同步注册至 `diagTags590`）；⑥ **全活跃门禁脱钩旧 `src/` + 重写真实 `ARCHITECTURE.md` + 三层 QA 门禁（`VX588G` + `VX590E`）**：`audit-official569` 与 `qa-domain569` 全部切向 `chrome/`（910/910、0 漂移），`skillview496` 修复提速至 25.5s，上线 `scripts/qa-tier590.cjs`（`smoke` 3.4s / `core` / `deep`）。全量门禁：`audit-official569`（0 漂移）、双轮 `qa-core441`（36/36 × 2）、`qa-domain569`（27/27）、`qa-ui443`（20/20）及全部 VX590/VX588 专项回归全绿。未增加自动挂机。见[验证记录](QA-5.9.0.md)。基线 `5a072b3`（`5.8.0`），资讯 `4f78cab`。安卓/iPad 真机功耗、联机回执与 AMO 签名待确认。

## 5.8.0 · VX589 · 根治长挂监听器与 Worker 泄漏、热点 DOM 缓存(-91.3%)、后台/缓存减算(-46%/-52%)、油猴实时借宠桥拉齐与 0.6.332 三项经济 P1 闭环
在 `5.7.2`（`10105b6`，完整保留推币机胡地零折扣双/三连中线提速、`5.7.1` 八大战斗模拟器算法偷懒降算至 ≤30%、`5.7.0` 交互式首领与借宠胜率计算器、`5.6.2` 夜间/常规挂机 ~10% 降载与补车头 23 只榜、`5.6.1` 全场景换队提速/73 好友防卡死、`5.5.0` 架构大收敛、`5.4.1` 14 处防闪烁与 `5.4.0` 原生渲染提帧）基线上，完成多路零冲突根治升级（`VX588A/B/C/D/F/H`）：① **规划页事件总线 + 统一 Worker 池 + 脱敏错误诊断（`chrome/app.js`、`chrome/diag569.js`）**：141 处全局监听收敛至 6 处根委托（`document` 点击根监听 `69 → 2`、10,000 次点击分发 `229.9 → 104.0 ms` **`-54.8%`**）、13 处 `new Worker` 收口至统一 `pcpWorkerPool588`（离页/换号/BFCache 剩余监听与 Worker 均为 `0`）、99 处空 `catch {}` 全部接入 `PCPD.swallow`（仅录静态标签与错误类名、30 秒/标签限频、64 条环形缓冲、零隐私泄漏）；② **游戏页生命周期对称清理 + 实连 DOM 缓存（`chrome/game.js`、`chrome/hud-health.js`）**：引入 `pcpGameLifecycle588`（`AbortController` + `onGlobal588`/`observe588`/`rawTimer588`），离页/重复注入/BFCache 全局监听 `246 → 0`；新增实连校验 DOM 缓存 `pcpDomCache588`（Chromium 5 万次混合查询 `52.80 → 4.40 ms` **`-91.7%`**、50,000/50,000 变更一致）与 98 处关键吞错显性诊断；③ **后台与读档缓存减算加固（`chrome/bg.js`、`chrome/cache.js`、`chrome/save-worker.js`）**：`bg.js` 补 64 条脱敏错误记录与 Worker 全生命周期清理，`cache.schedule` 复用同次调度指纹（`-46.1% ~ -50.3%`），`save-worker` 复用未变异色精英计数（`-52.4% ~ -60.5%`，100% 字节一致）；④ **油猴版（`pcplanner.user.js`）三端能力拉齐（`scripts/classic-user.template.js`）**：补齐 `api.scripting.executeScript` / `api.tabs.executeScript`、WebIDL `Storage.prototype.setItem` 存档只读护栏及 `request-friends584` / `readFriends570` / `readFriendsAnyTab584` 匿名借宠实时桥与离线回退，让 iPad/油猴端完整支持 `5.7.0` 胜率计算器实时借宠；⑤ **官方 0.6.332 三项经济 P1 闭环（`chrome/calc.js`、`chrome/core.js`）**：新增只读 `C.ugSalvageCompare`（低档晶洞拆碎片换传说宝石对比，并经异构盲审修正策略 B 计入 `final[3]` 升档传说）、`PCP.tradeDemand107`/`PCP.tradeLedger107`（高需求 30/120 分钟承诺与 active/completed/expired/cancelled 记账）及 `C.leagueMoneyMult`（联盟首通 `1.8×` vs 重复 `0.5×`）；⑥ **修复 7 套失灵历史回归门禁**：固定 `vx585-lead503`（`a9f4851`）与 `vx582-push-smart`（`50ed1ff`）真基线并恢复 `vx578`/`resume498`/`visible498`/`forecast472`/`combat432` 全绿。全量门禁：`audit-official569`（910/910、0 漂移）、双轮 `qa-core441`（36/36 × 2）、`qa-domain569`（27/27）、`qa-ui443`（20/20）及 18 项专项/双端 UI 回归全绿。未增加自动挂机。见[验证记录](QA-5.8.0.md)。基线 `10105b6`（`5.7.2`），资讯 `4f78cab`。安卓/iPad 真机长挂功耗、联机实服回执与 AMO 签名待确认。

## 5.7.2 · VX588 · 推币机胡地最省币零折扣极限提速（×1 对称双连中线 2.3×/41.3% 回币与三连 3.3×/38.8% 高回币）+ 投前漂移拦截
在 `5.7.1`（完整保留八大战斗模拟器算法偷懒降算至 ≤30%、`5.7.0` 交互式首领与借宠胜率计算器、`5.6.2` 夜间/常规挂机 ~10% 降载与补车头 23 只榜、`5.6.1` 推币机零偏边锁中线与全场景换队提速/73 好友防卡死、`5.6.0` 智能变速、`5.5.1` 无损减算及 `5.5.0`/`5.4.1`/`5.4.0` 全部成果）基线上，基于官方 `0.6.332` `CoinPusher` 稳态帕累托前沿实测（预热 60 投 + 4 种子 × 150 稳态投 = 600 稳态投/方案）完成胡地最省币模式零折扣极限提速（`chrome/push425.js`）：① **新增零折扣极限速 `alakazite`（🏆 胡地极限省币 · 双连中线 ×1）**：利用官方 `li[1]=260ms` 合法双击，在每次 `1.60s` 摆扫按 `leadDelay582(136, 20.6)` 对称落币 `X=115.4 / 156.6`（跨中央柱 `(136,160)` 分流双绿槽且 100% 留在 `[112, 160]` 内廊、无 `ZMAX=4` 后排叠层侧溢），取消 `760ms` 串行空等，速度提升 **2.0–2.3×**（`0.63 → 1.26 枚/秒`，2 颗胡地石耗时 `180 → 89 分钟`）且稳态回币率 **41.33%** 零折扣（对比单投 `40.22%` 反升、对比 `×5` `33.50%` 与 `×10` `20.50%` 省 `5,300–14,000` 币）；② **新增高速省币 `alakazite3`（⚡ 胡地三连省币 · 三连中线 ×1）**：每扫对称三连 `X=94.7/136.0/177.3`（`1.89 枚/秒` = **3.0–3.5×**，耗时 `59.5 分钟`，稳态回币 **38.83%**），后排拥堵自动降双连；两档均无视进化石与普通/少见/稀有低档宝石，仅遇传说/超级宝石在 `[112, 160]` 单点抢救，距胡地石 `≤ 20` 投或尾盘 `≤ 3` 投自动降单发串行零过冲；③ **投前提前量实帧拦截与求解器再减算**：新增 `aimClock427.verifyLead582` 实帧拦截掉帧漂移与 `change()` 同帧多扣款容错，`pushAim474` 跳过低价项写回并用无原型对象缓存（较 `5.5.1` `-89.8%`，`63.66 → 6.47 ms`；同步固定 `vx582-push-smart.test.cjs` 基线 `50ed1ff`）。全量门禁：`audit-official569`（0 漂移）、`qa-release443 --core 4`（双轮 36/36 × 2 + UI 20/20）、`qa-domain569`（27/27）及双端 12 项专项回归（含双端 `alakazite 2-tap=20/20`）全绿。未增加自动挂机。见[验证记录](QA-5.7.2.md)。资讯 `4f78cab`。安卓/iPad 真机千枚长局、无个人档 `picker441` 与 AMO 签名待确认。

## 5.7.1 · VX587 · 八大战斗模拟器算法偷懒与全链路降算至 ≤30%（墙钟 29.8% / CPU 16.9%），含对战塔安全检查点分叉与 `bossPoolHash` 域名去重
在 `5.7.0`（`e2a4d0b`，完整保留规划页交互式首领与借宠胜率计算器、`5.6.2` 夜间/常规挂机 ~10% 降载与补车头 23 只榜、`5.6.1` 推币机零偏边锁中线与全场景换队提速/73 好友防卡死、`5.6.0` 智能变速、`5.5.1` 无损减算与多首领 0 ms 预热及 `5.5.0`/`5.4.1`/`5.4.0` 全部成果）基线上完成八大战斗模拟器算法偷懒与缓存域名去重升级（`chrome/compute.js`、`chrome/calc.js`、`chrome/tower-engine.js`、`chrome/tower.js`、`chrome/graduation403.js`、`chrome/cf.js`）：① **地下求解器（`ug_day` 墙钟 `18.4%` / CPU `6.7%`、`100% BIT-EXACT`；`ug_joint` 墙钟 `35.1%`）**：`C.ugPool` 增加 O(1) 种族值×倍率初筛门限免低级箱子杂鱼合成 `synthGrid562`，`dispatchDay` 中间评估/未来概率波次/`descend`/`regroup`/`policy()` 统一切用快引擎 `ugDepthFast` 且仅对最终胜出已知槽执行 1 次精确 `ugDepth(48, seed=7)` 报告，`ugZoneExcl`/`ugJointPlan` 同步降样切快引擎；② **首领/精英/超级团战求解器（`boss_150` `32.2%`、`boss_72001` `21.5%` 6/6 同队、`raid_73831` `51.8%` 胜率 `92.88% → 93.33%`）**：`bossRunTrials571` 统计早停提前至 `ran ≥ 16` 并补 `24`/`128` 前缀复用检查点，`C.bossPlan` 爬山收敛至 `HILL_N=64`/`HILL_CAND=12`/`s24` 初筛与 `<2%` 胜率 400 场收口（100% 胜率仍走满 `2000/2000` 与 `raidTempo`），`checkBase` T0 探针加 `quickProbe583`、`swapApplied560` 加 `floorWin` 剪枝、`compute.js` 调 `C.bossUps` 传 `n=160`（保留 `C.bossUps` 本体兼容 `ups443`），同步修复 `let engStatsOf` 恢复 `boss455` 13/13；③ **对战塔模拟器（`tower_plan` 墙钟 `39.9%` / CPU `8.4%`）**：新增 `pcpHeadless583` 零分配静态事件、`tickBatchHeadless583` 批步执行、`hasTeam583` 零切片判空、稠密 2D `matchupArr`、跨 11 种子缓存楼层表 `weCache583` 与初始化模板 `prep583`（单次 `PCT.run` 与 `first418` 100% 逐比特一致），深层塔（`≥65` 层）在 `simulate()` 中按 Lv≥90 主力存活 ≥70% 门限执行安全前缀检查点分叉（保留 `samples=11` 与 `complete418`）；④ **宝可方块/糖厂与缓存域名去重**：`graduation403.js`（`49.5%`，Top 3 一致）、`cf.js` 3 日 CRN 早筛（`40.8%`，`100% BIT-EXACT`）；`bossPoolHash(snap)` 忽略已有强力同种时的 `<Lv50` 0 阶非异色箱子白板，避免日常抓怪使全量首领缓存失效。480 怪交替 A/B/B/A 8 项总计相对 `5.7.0` 墙钟 `5226.6 → 1556.4 ms`（**`29.8%`**，`-70.2%`）/ CPU `1711.0 → 289.0 ms`（**`16.9%`**，`-83.1%`），相对 `5.5.1` 墙钟 **`25.0%`**。全量门禁：`audit-official569`（0 漂移）、`qa-domain569`（27/27）、`qa-release443 --core 3`（双轮 `qa-core441` 36/36 × 2 + `qa-ui443` 20/20）与 15 项专项回归（含 `vx587` 4/4、`vx584-boss-calc` 双端 UI 6/6、`ups443`、`boss455` 13/13、`boss518`）全绿。未增加自动挂机。见[验证记录](QA-5.7.1.md)。基线 `e2a4d0b`（`5.7.0`），资讯 `4f78cab`。安卓/iPad 真机功耗与 AMO 签名待确认。

## 5.7.0 · VX586 · 规划页新增首领与好友借宠交互式胜率计算器（6 槽自由调参、自动排最强借宠两阶段减算超 59% 及实时 95% 置信区间）
在 `5.6.2`（`23e2125`，完整保留夜间/常规挂机 ~10% 降载与补车头 23 只榜任意阶数/等级/异色择优、`5.6.1` 推币机零偏边胡地双石省币重做与全场景换队提速/73 好友防卡死、`5.6.0` 智能变速、`5.5.1` 战斗模拟器无损减算与多首领 0 ms 预热、`5.5.0` 架构大收敛、`5.4.1` 14 处防闪烁及 `5.4.0` 原生提帧降载）基线上新增规划页交互式首领胜率计算器（`chrome/boss-calc584.js`、`chrome/planner.html`、`chrome/app.js`、`chrome/game.js`、`chrome/bg.js`、`chrome/style.css`）：① **入口与保活**：在 `首领与团战` 枢纽新增第 4 子页签 `🧮 胜率计算器`（`bosscalc`），各首领详情卡同步新增 `🧮 胜率计算器调队` 一键直达；规划页后台存盘同步启用 `bcKeep584` 局部保活避免调参中途清屏，且不增加游戏页注入脚本（保持 27 文件）；② **单源官方引擎模拟与 6 槽独立调参**：覆盖全部 85 位可建模首领与全难度模式（普通/精英 I–V/精英✦/章节超级/每日闪光），单源复用 `C.bossWin`（400/2000/4000 双流采样 + `try...finally` 恢复 `C.ensureTiers` 零状态污染），实时展示胜率、Wilson 95% 置信区间、均伤/回合/光环、基线对照增减与精确编队合法性校验（同种重复/借宠上限/传说禁借/超级进化上限/互斥形态/每日 4 借宠）；每槽均可独立切换自有/好友借宠、在盒内或全图鉴换宠、调整等级（1–100）/阶数（0–5）/异色/口味/好友友谊档（0–4 档 `+0/+3/+6/+10/+15%`）/好友异色图鉴加成 `sb`（0–20%）/调序/清空，支持一键填入推荐队/游戏预设队/还原原参数；③ **只读好友借宠桥与两阶段去重自动挑最强借宠**：`request-friends584`/`readFriendsAnyTab584` 内存级只读获取匿名借宠（零好友隐私落盘，离线自动回退 `ugLend440.copies`），`rankLoans` 按战斗指纹去重并经 128 场初筛 + Top 8 全量验证，64 借宠同输入实测耗时降低 **`59.5%–65.8%`**。合入 `5.6.2` 后全量门禁通过：`audit-official569`（0 漂移）、双轮 `qa-core441`（36/36 × 2）、`qa-ui443`（20/20）、`vx584-boss-calc.test`（5/5）、`vx584-boss-calc.ui`（双端 320/390/1280px 6/6，0 溢出 0 报错）、`vx584-overnight-load.test`（6/6）、`vx582-pusher-teamswitch.test`（4/4）、`vx581-consolidation.ui`（2/2）与 `vx570-overhaul.ui`（6/6）全绿。未增加自动挂机。见[验证记录](QA-5.7.0.md)。基线 `23e2125`（`5.6.2`），资讯 `4f78cab`。安卓/iPad 真机联机好友借宠刷新、实机触控耗电与 AMO 签名待确认。

## 5.6.2 · VX585 · 夜间/常规挂机运算负载降至 ~10% + 补车头 23 只榜任意阶数/等级/异色择优与 `giant.js` 流式减算(-37.9%)
在 `5.6.1`（`a9f4851`，完整保留推币机零偏边锁中线保橙超+实帧拦截与全场景换队提速/73 好友防卡死、`5.6.0` 智能变速、`5.5.1` 战斗模拟器无损减算与多首领 0 ms 预热、`5.5.0` 架构大收敛、`5.4.1` 14 处防闪烁及 `5.4.0` 原生提帧降载）基线上合并两项已就绪成果（`side/VX584-overnight-load` `3e4179c` + `side/VX585-lead503-any-rank` `5d5807f`）：① **夜间与常规挂机 ~90% 降载引擎（`chrome/game.js`、`chrome/save-worker.js`、`chrome/core.js`、`chrome/hud-health.js`、`chrome/render-mode.js`、`chrome/app.js`）**：单调时钟（`performance.now()`）无人深休眠轮询（白天 `15s` / 夜间或省电 `35–40s`，读档轮询降至 `3.0%–6.3%`、解析降至 `6.3%–7.5%`、`save-worker` CPU 降至 `6.7%–12.7%`），叠加 12 项实时安全护栏（含临近锁闪、野闪战、自动重置、刷石/归巢 `idle105`、赌场/喂糖、首领/超级团战、管家换班、弹窗选队、面板展开与任意触控）毫秒级切回 `1s`；隐藏/深休眠态跳过 24 格野生预演（`34,416 → 0 步/时`），展开态 1 步滑动窗口逐比特一致（`-71.3%`）且 `fingerprints110` 仅涨 XP 复用 `calc`；`idleQueue416` 连续挂机单轮完结止抖（8 小时重型 Worker 启动 `256 → 8 次` / `3.1%`）；`panelGate123` 5 分钟夜间合批、`hud-health` 30 秒降频停 `perfRow`、`render-mode` 桌面自动极简协同及 `app.js` 无人态 5 分钟冷却。② **补车头 23 只榜任意阶数/等级/异色择优与 `giant.js` 流式减算（`chrome/giant.js`、`chrome/game.js`、`chrome/app.js`）**：放开 5 阶与异色硬限，支持 23 只车头榜按实战强弱与养成度择优（保留满配优先、忙碌/重卡/Mega/联动护卫与冷启动兼容），`carry503` `460.82 → 138.12 ms`（`30.0%`）、`fingerprint` `2583.11 → 1752.48 ms`（`67.8%`、`100% BIT-EXACT`）、综合 `-37.9%`。验收：`vx584-overnight-load`（6/6）、`vx584-overnight.bench`（vs `5.6.1`）、`vx585-lead503`（7/7 + 双端 UI）、`vx582-pusher-teamswitch`（4/4）、两轮 `qa-core441`（36/36 × 2）、`qa-ui443`（20/20）与 `qa-domain569`（27/27）全绿。并行本地未提交草稿（`side/VX584-boss-win-calc`、`side/VX583-algo-laziness-30pct`）未合入，留待后续版本。未增加自动挂机。见[验证记录](QA-5.6.2.md)。基线 `a9f4851`（`5.6.1`），资讯 `4f78cab`。安卓/iPad 真机整夜耗电与 AMO 签名待确认。

## 5.6.1 · VX584 · 推币机零偏边胡地双石省币重做（锁中线保橙超+实帧拦截+保留智能变速）与全场景换队提速(-94.7%自身开销)及73好友防卡死
在 `5.6.0`（`06a7490`，完整保留推币机 `×1/×5/×10` 自适应变速、`dens582` 密度感知、`mid582` 中口防漏与 `fastEco582` 减算，以及 `5.5.1` 战斗模拟器无损减算/`5.5.0` 架构大收敛/`5.4.1` 14 处防闪烁/`5.4.0` 原生提帧降载）基线上完成两项核心重做：① **推币机防偏边重做与胡地双石省币最优（`chrome/push425.js`）**：基于官方 `0.6.332` `CoinPusher` 物理多籽实测（6 种子 × 150 投 = 900 投/方案，正中 `X=136` 回币 **40.22%** vs 旧极边 `X=64/208` **24.11%** / 侧洞掉失 49.7% vs 盲投 **27.44%** vs 原生 ×100 **5.89%**），在默认 `value`（智能变速）中彻底移除 `edge491` 极边射法，进化石（`25k₽`）与普通/少见/稀有低档宝石（tier 0/1/2）100% 锁正中线（`[131, 141]`），仅传说/超级宝石及 `125k₽` 高价进化道具在安全内廊 `[112, 160]` 抢救（`pushAim474(value)` 较 `5.6.0` 再减算 **`-59.3%`**，`17.18 → 7.00 ms`）；同步升级 `center` 模式为「胡地最省币 · 纯中线 ×1 最高回币 40.2% · 仅保橙超」（无连发散射、只保 tier 3/4 宝石，2 颗胡地石预计净花 ≈ 40,260 币）；新增投前实帧拦截 `aimClock427.verify582`（含多行采样 `readResilient582`）杜绝移动端掉帧漂移误射最右边，并补齐双胡地石净花预测；② **全场景换队极速化与截图 `5600.png` 73 好友合排防卡死（`chrome/game.js`、`chrome/worker.js`、`chrome/calc.js`）**：`worker.js` `friends472` 移除移动端 3.5× 节流、启用截止期与 4,000 场回放队键缓存，`calc.js` 对 >24 份借宠按战力预筛前 24 强（必保已选借宠，筛选队数 `92 → 43` `-53.3%`），`game.js` 新增 180s 热驻留 `friendWorker582`（切后台/离页即释放）、`bossTeamStable582` 过滤后台巨人洞窟存盘噪声，确保 `finish()`/`showFriend472` 任何异常永不卡死「正在合排」；重写 `setTeamDrag` 去全部人为睡眠、新增 `quickVGrid582`/`waitSlots582` 与 73+ 好友滚屏寻卡，同输入 `0.6.332` 主线 6 槽换队 `581 → 154–161 ms`（规划器自身开销 `449 → ~24 ms`，**-94.7%**），`5600.png` 73 好友首领合排含 250ms 后台存盘 597–1170 ms 双端 100% 落盘一致。全量门禁：`audit-official569`（0 漂移）、`qa-release443 --core 4`（双轮 `qa-core441` 36/36 × 2 + `qa-ui443` 20/20）、`qa-domain569`（27/27）及 22 项双端专项回归（`vx582-push-smart`、`vx582-pusher-teamswitch`、`vx582`、`vx574`、`push474`、`friend490` 57/57、`friends472`、`autoswitch560/565`、`batch514`、`raid530`、`vx570-overhaul`、`vx568`）全绿。未增加自动挂机。见[验证记录](QA-5.6.1.md)。基线 `06a7490`（`5.6.0`），资讯 `4f78cab`。安卓/iPad 真机千枚长局/触控、无个人档 `picker441` 与 AMO 签名待确认。

## 5.6.0 · VX583 · 推币机统一智能自适应变速（×1/×5/×10 提速 4–10 倍）、四项最优解算法升级与求解器减算 64.8%
在 `5.5.1`（`50ed1ff`，完整保留战斗模拟器全链路 100% 逐比特无损减算 `-20.4%`、多首领 0 ms 预热、180s Worker 热驻留及 `5.5.0`/`5.4.1`/`5.4.0` 全部成果）基线上，对照官方线上 `0.6.332`（`app.c66a5bfb29.js`）完成推币机统一智能提速与算法升级（`chrome/push425.js`、`chrome/core.js`）：① **合并「提速瞄准」与「高速清币」为统一智能默认模式（`value` / `PCP.pushSmartPlan582`）**：取消无谓 `760ms` 串行空等并接入原生 FIFO 批次并发核销（`armLaunch582`/`debit`/`receipt`），自动按实时盘面在 `×1` 并发精准（橙/超宝石或 125k₽ 顶级道具紧迫救险，以及距胡地石 ≤65 投/尾盘 <10 投强制硬降档；距胡地石 ≤20 投恢复串行落地零过冲）↔ `×5` 提前量居中瞄准（提前 `63px+2.5px` 触发、防叠降档主力）↔ `×10` 智能清币（无高价且不堵车、余额 ≥30 投且距空投 >10 投）间无缝切换；② **四项最优解准确率优化**：新增下层中口防漏反偏（`mid582`）、`pushTable426` 5 整数台面密度与后排叠层感知（`board474.dens582`，零普通币坐标泄漏，后排 `z≥1` 拥堵自动降档给推板 `2.4s` 呼吸）、`aimClock427.leadDelay582` 1 帧提前量 + 推板伸出顶点微避让及绿槽捕获概率加权 EV，同步升级 `pushDrainPlan574` 智能耗时基线（`0.38s/枚`）；③ **求解器无损减算 `-64.8%`**：`fastEco582` 标签缓存 + `lane474` 单道具直算 + `renderPlan574` 签名去重，20,000 盘 `pushAim474(value)` 交替中位 `70.44 → 24.83 ms`（`35.2%`）。官方 `0.6.332` 物理 A/B 提速 `5.48×`（`0.46 → 2.52 枚/秒`），双浏览器真实 FIFO UI 实测 `5.84 枚/秒`（`10.8×`）且胡地石零过冲。`vx582-push-smart` 单测与双端 UI（6/6）、`vx574`/`vx568`/`push552`/`pushui502`/`vx570`/`vx582`、双轮 `qa-core441`（36/36 × 2）、`qa-ui443`（20/20）与 `audit-official569`（0 漂移）全绿。未增加自动挂机。见[验证记录](QA-5.6.0.md)。基线 `50ed1ff`（`5.5.1`），资讯 `4f78cab`。安卓/iPad 真机千枚长局、功耗与 AMO 签名待确认。

## 5.5.1 · VX582 · 战斗模拟器全链路 100% 逐比特无损减算(-20.4%冷态/-21.6%目标引擎)、后台多首领 0 ms 预热与 Worker 180s 热驻留
在 `5.5.0`（`84eb844`，完整保留三引擎 14 模块合一减重 `-475 KB`、战斗内核/监控/HUD/Worker 合一与 7 大页面多卡合一，以及 `5.4.1` 14 处防闪烁/`5.4.0` 游戏原生渲染提帧降载）基线上完成三大战斗模拟器 100% 逐比特无损减算与后台预热机制升级：① **地下通道求解器（`chrome/calc.js`、`chrome/compute.js`）**：`C.ugDepthFast` 新增 IEEE-754 单调单刷检查点 O(1) 跳过 `checkCpSolo579` 与整数键 `P.depth579`，`costMon579` 个体直连花费缓存并扩容 `costMemo`/`sharedCosts176`，以密集数组 `pairsArr579` 替换 2048 上限抖动 Map，收拢单入口紧凑 `fightStat3`（去除 97.5% 命中旁路的 27 参中转并内联 `doSm` 随机抽取），`ugMoveInfo`/`ugSpec` 预算 `accU32`/`base579`，`engUgDepth` 外提容量检查与 1 击秒杀快路径，`ugJointPlan`/`dispatchDay` 去重复序列化（`ug_day` `2594.9 → 2070.8 ms` `-20.2%`，`ug_joint` `190.9 → 101.5 ms` `-46.8%`）；② **首领/精英/超级团战求解器（`chrome/calc.js`）**：`bossModeCfg` 缓存含光环队伍并预拼键前缀、`engBossWin` 放开全默认种子首领通用 `raidPrefix440` 截断与筛查前缀续算（`boss_150` `842.1 → 651.2 ms` `-22.7%`，`raid_73831` `434.5 → 392.5 ms` `-9.7%`）；③ **对战塔模拟器（`chrome/tower-engine.js`、`chrome/tower.js`）**：整数相克矩阵 `effMat579`、预编译招式 `learn579`、节点非枚举 `_nw579`、`No()` 零分配插入排序、`ha566` 单敌直返、`Ut()` 稳定性快跳与 `So()` 扁平快路径，叠加昼夜隔离 `sharedTower575.caches579` 跨次复用与 `curHp` 快判（`tower_plan` `1260.7 → 917.6 ms` `-27.2%`）；④ **静默后台多首领 0 ms 预热与 Worker 热驻留（`chrome/idle416.js`、`chrome/cache.js`、`chrome/game.js`、`chrome/app.js`）**：闲时自动预热扩至前 3 位未捕传说/精英首领写入 `pcpBossCache579`（按 `ver/day/owner/tag/stage/mode575/roster91/weather/night` 严格隔离），规划器 `cache.js` 与原生 `#evt-pick` 均实现 **0 ms、0 Worker 命中**；活跃页签 Worker 驻留由 `60s` 延至 `180s`（切后台仍立即释放）。480 怪 8 项全冷态总计 `5980.9 → 4759.6 ms`（`79.6%`，`-20.4%`；优化 6 项 `78.4%`，`-21.6%`），**8/8 `BIT-EXACT`**；同步修正 `panel543.ui.cjs`/`forecast558.ui.cjs` 两项过期断言。全量门禁：`audit-official569`（0 漂移）、`vx582`（5/5）、`vx581`（6/6 + 双端 UI）、`qa-domain569`（27/27）、双轮 `qa-core441`（36/36 × 2）、`qa-ui443`（20/20）、`picker441`（36/36）、`qa-regressions519`（108/108 / 428 项）、`vx578`/`vx579` 双端与 `boss455`（13/13）全绿。未增加自动挂机。见[验证记录](QA-5.5.1.md)。基线 `84eb844`（`5.5.0`），资讯 `4f78cab`。安卓/iPad 真机实服功耗与 AMO 签名待确认。

## 5.5.0 · VX581 · 架构大收敛瘦身（三引擎14模块合一减重475KB、战斗核心/监控/HUD/Worker合一与7大页面多卡合一）
在 `5.4.1`（`318cd2f`，完整保留 14 处防闪烁修复、全量 16 项 Bug 修复与 `5.4.0` 游戏原生渲染提帧降载引擎）基线上完成全项目冗余引擎、监控、Worker 与重复卡片大收敛：① **三套模拟引擎彻底去重（`-475.7 KB / -18.85%`）**：补齐 `candy-engine.js` 复用 `engine-data570.js` 的 `HABITATS`/`CHAPTERS` 并同步至 `0.6.332`，将 `candy-engine`/`giant-engine`/`tower-engine` 中重复的 14 个子模块抽离为无状态独立工厂函数并清空死 `SaveWire`（`2,522,793 → 2,047,127 B`），对战塔 10/10、糖厂 8/8、424,709 动作与 `audit-official569` 逐比特 0 漂移；② **战斗内核与全 Worker 统一**：`combat-core569.js` 单源托管 `TYPE_ZH`/`TASTE_ITEM`/活动编队规则/`fnv1a`/`pmRng`/`tasteCurve`/`tasteMult`，`bloc.js`/`cf.js`/`calc.js`/`core.js` 与 5 个 Worker（`save-worker`/`strategy`/`evtworker`/`worker`/`blocworker`）全部统一复用，`calc.js` 合并重复能力/口味/剧情相克函数；`app.js` 方块计算改走 `evtworker.js`（`blocSummary581`）；③ **监控、HUD 与死文件清理**：3 路 `PerformanceObserver('longtask')` 合一至 `render-mode.js` 共享总线 `PCP.onLongTask581`；`hud-perf.js` 完整并入 `hud-health.js`；删除 `hud-perf.js`/`config.js`/`icon-128.png`；双端 `content_scripts` 移除 `hud-perf`/`action-guard569`/`planner-store569`（`30 → 27` 个），清理重复 `web_accessible_resources` 与用户脚本无效扩展文件；④ **7 大页面多卡合一去重**：设置页统一至 1 套渲染/加速开关＋合并配色/大小进「显示与交互」＋折叠即将提醒；终局毕业合并今日焦点与库存 ROI 为 1 张 Top 3 卡并精简 `global569`、移除重复「单宠喂糖」子栏与路线喂糖卡；首页 `dailyCockpit` 生效时收起重复瓷砖/快捷行；图鉴高级抽屉改 1 行直达交换页；收益页移除重复与自跳卡；对战塔折叠非运行战报；原生冒险页显示野闪指引时精简悬浮条副行。正式包瘦身：`chrome.zip` `-151 KB`（`-3.82%`）、`firefox.xpi` `-151 KB`（`-3.82%`）、`pcplanner.user.js` `-218 KB`（`-2.75%`）。双轮 `qa-core441`（36/36 × 2）、`qa-domain569`（27/27）、`qa-ui443`（20/20）、`vx581` 单测与双端 UI、`vx578`/`vx579`/`vx570`/`vx569`/`ui566` 及 `audit-official569`（0 漂移）全绿。未增加自动挂机。见[验证记录](QA-5.5.0.md)。基线 `318cd2f`（`5.4.1`），资讯 `4f78cab`。安卓/iPad 真机长挂功耗与 AMO 签名待确认。

## 5.4.1 · VX580 · 全面根治 14 处原生/规划器界面闪烁与折叠收起、修复 Firefox Android 10 处崩溃/地下对比崩溃及全量审计 16 项功能 Bug
在 `5.4.0`（`ec272b8`，完整保留游戏原生渲染提帧降载引擎、`5.3.0` 精英✦/精英V模式对齐与统计预警及六大求解器无损减算）基线上完成全功能深度审计与系统性防闪烁修复：① **根治 14 处界面闪烁与折叠自动收起（`chrome/game.js`、`chrome/trade428.js`、`chrome/app.js`、`chrome/style.css`、`chrome/view140.js`、`chrome/grad-view403.js`、`chrome/endgame-view565.js`、`chrome/pichu.js`）**：新增 `syncInFlight578()` 避免 `save-worker` 异步解档瞬态拆除 7 类原生叠加层（含 `arPaint` 重置 `dataset.h`）；`paintPage503()` 改用 `_raw578` 原始模板指纹并剔除后置注入的 `.jump84`/`jumpFold86`，`homeParts212` 补注册 `cockpit570`，`details[data-fold]` 双向记忆展开/收起；盒子页 `[data-box-care]` 详情不再于后台存盘自动合上（DOM 变更 `44 → 11 次`，`-75.0%`）；`__pcpPaintWildGrid` 就地复用节点 0 销毁（CPU `11.2 → 7.8 ms`，`-30.4%`）；移除 `.radar:before` 重复白闪动画，保留 HUD/选队滚动位与同 `TSIG` 提示条，修复老虎机/口味窗/图鉴/饲育屋/对战塔/糖厂/方块/终极毕业白屏闪跳与折叠丢失；② **全量审计修复 16 项真实功能 Bug（`chrome/app.js`、`chrome/game.js`、`chrome/view140.js`、`chrome/calc.js`、`chrome/idle416.js`、`chrome/push425.js`、`chrome/planner-store569.js`、`chrome/vx570-ui.js`、`chrome/endgame-view565.js`、`chrome/core.js`、`chrome/diag569.js`、`chrome/bg.js`、`chrome/glue.js`、`manifests/firefox-classic.json`、`scripts/classic-user.template.js`）**：守卫 Firefox Android 10 处 2 参 `browser.*` 回调崩溃；修复 `view140.js` 地下对比 `towerDone577` 优先级 `TypeError`；修复 `calc.js` `buildBossBurstPool` 跨物/特攻误剪枝与 `!mhKind`（`boss455` `3/13 → 13/13`）；统一 `marketStamp578` 与 240 分钟窗口修复闲时 NPC 预告缓存命中；打通 Chrome MV3 `setTeam` 借宠桥；修复推币机未校准误投门禁与紫/橙宝石错标；修复 `planner-store569` 冒号宝石键、`dailyCockpit` 4 项字段偏差、`dexChannel` 异色判断、`tradeListingAdvisor` 身价回退、终极毕业未满他味展示、设置页跨源渲染同步与 `pcp-pref` 导出导入、Firefox 后台清单缺 3 引擎、用户脚本 `deep314` sender URL 与 `#open-tab` 隐藏、`wildDeadCandy561` slim `s.buddy`、`diag569` 采样器冻结 `endAt` 及关都 `'Maître'` 徽章。合入 `5.4.0` 后双轮 `qa-core441`（36/36 × 2）、`qa-domain569`（27/27）、`qa-ui443`（20/20）、`vx578-audit-flicker`（10/10）、`vx578-flicker.ui`（8/8）、`vx579-game-fps` 单测与双端压测、`boss455`（13/13）、`vx570-overhaul.ui`（6/6）及 `audit-official569`（0 漂移）全绿。未增加自动挂机。见[验证记录](QA-5.4.1.md)。基线 `ec272b8`（`5.4.0`），资讯 `4f78cab`。安卓/iPad 真机实服功耗与 AMO 签名待确认。

## 5.4.0 · VX579 · 游戏原生渲染提帧与降载引擎（大列表虚拟化、战斗重排隔离、异步解码与原生后台装饰零空转协同）
在 `5.3.0`（`fc1dea7`，完整保留精英✦/精英V模式对齐与统计偏离预警、闲时预热与六大求解器位级无损减算）基线上对照官网 `0.6.332`（`app.45a802d3d1.css` / `app.c66a5bfb29.js`）完成游戏本体渲染提帧与降载引擎改造（`chrome/render-mode.js`、`chrome/game.js`、`chrome/vx570-ui.js`、`chrome/app.js`）：① **全量未虚拟化大列表虚拟渲染与战斗重排防火墙（默认开启、可一键开关）**：为图鉴 910+ 格（`#dex-regions .dex-region/.dex-cell`）、背包、地图、活动、好友、交易、商店与电脑箱子补齐 `content-visibility: auto`，为高频刷新的 `#battle-log`/`#death-counter` 加上 `contain: layout style paint`，为 HUD/状态栏与悬浮条 `[data-pcp=minbar]` 加上 `contain: layout style`；② **补齐 GPU 杀手清理、`:has()` 改写与异步解码**：修复 `#screen-pokedex` 选择器拼写漏网，解除 `body::before`/`.vg-block`/`.row-scene` `will-change` 离屏合成层，新增冒险页 `.adv-side` 高频 `:has()` 作用域替换，对非战斗大列表 `<img>` 幂等补齐 `decoding="async"` 与 `loading="lazy"`；③ **原生 `pokecatch-perf` 零空转协同（绝不写 `gachamon-save-v1`，绝不篡改 `rAF`/`setTimeout`/`performance.now`）**：仅关闭 5 项纯后台装饰循环（`weather`/`glint`/`bg`/`glass`/`banner`）并完整备份原值，关闭加速或切回「完整效果」时精确还原；当前页即时应用受控原生降载类，刷新后游戏原生 `ShinyGlint` 100ms 强回流与 `WeatherFx` 30fps 粒子循环彻底归零；④ **修复设置页渲染模式未发消息给游戏页的 Bug**：`settingsQuickHub` 补齐「极简」与「🚀 游戏流畅加速」开关并直通 `game.js`。双浏览器同输入 A/B 实测（`tests/vx579-game-fps.ui.cjs`）：Chromium 综合耗时 `86.0 → 9.3 ms`（`-89.1%`）/ 纯 CSS 布局 `16.8 → 1.9 ms`（`-89.0%`），Firefox 综合耗时 `84.5 → 22.5 ms`（`-73.4%`）/ 纯 CSS 布局 `16.0 → 9.0 ms`（`-43.8%`）。`vx579` 单测（5/5）+ 双端压测、`perf557.ui`、`lite519.ui`、双轮 `qa-core441`（36/36 × 2）、`qa-ui443`（20/20）、`qa-domain569`（27/27）与 `audit-official569`（0 漂移）全绿。未增加自动挂机。见[验证记录](QA-5.4.0.md)。基线 `fc1dea7`（`5.3.0`），资讯 `4f78cab`。安卓/iPad 真机实服功耗与 AMO 签名待确认。

## 5.3.0 · VX578 · 根治精英✦/精英V模式错配与统计偏离预警、闲时预热补齐首领与状态卡、六大求解器位级无损减算(-50.5%)及诊断/死代码瘦身
在 `5.2.2`（`01f22a8`，完整保留 `5.2.0` 推币机一键投完与三引擎减算、`5.2.1` 一键喂糖 7–13× 提速、`5.2.2` NPC 0.6.332 推算校准、对战塔去杂鱼直达目标合练与空闲全量预热）基线上完成四项综合升级：① **根治精英✦/精英V难度错配（截图 `5559.jpg` 99.675% vs `5560.jpg` 9 胜 4 负）与科学展示升级（`chrome/core.js`、`chrome/game.js`、`chrome/worker.js`、`chrome/compute.js`、`chrome/bg.js`）**：经实测核验 `calc.js` 与线上 `0.6.332` `app.c66a5bfb29.js` 在解放胡帕精英✦误差 `≤ ±0.7%`，根因为 `#evt-pick` 未解析 `精英✦` 显式难度导致按精英 V（`99.7%`）估算精英✦（`~69%`）；新增 `PCP.parsePickerMode575` 透传 `mode575` 至求解器与缓存键并回显横幅标签，`PCP.simPct575` 去除 4 位模拟噪声，`PCP.winAudit575` 为战斗浮条增加 Wilson 95% 置信区间、去重胜率、经验贝叶斯抓捕率平滑与实测显著偏离估胜（`p < 0.005`）自动预警；② **闲时 5 分钟后台自动预热补齐首领与设置状态卡（`chrome/idle416.js`、`chrome/game.js`、`chrome/vx570-ui.js`、`chrome/app.js`）**：合并 `5.2.2` `towerInvest577`/`marketIdle577` 与新增 `boss575`/`prepareBoss575` 并在设置高频卡展示 `🌙 闲时自动预热` 实时就绪状态与动态版本号；③ **六大求解器 100% 逐比特无损减算（`-50.5%`）（`chrome/bloc.js`、`chrome/graduation403.js`、`chrome/cf.js`、`chrome/tower-engine.js`、`chrome/tower.js`、`chrome/calc.js`）**：32 位无分支 Park-Miller PRNG、`evLegal`/`B.legal` 零分配校验、`cf.js` 按需扁平对决表与位掩码 `gaps`、`tower` 离线跳过 `h().queue` 全盒排序与增量 `ne()`/`cachedTeam`/`Game.teamMons`/单例复用及 `bossRunTrials571` 预热 `lMax`，同输入 480 怪 6 项总计 `3639.5 → 1799.8 ms`（`49.5%`，6/6 `BIT-EXACT`）；④ **代码瘦身合并**：将 `chrome/vx570-diag.js` 合并入 `chrome/diag569.js` 并删除冗余文件，从 `candy-engine.js`/`giant-engine.js` 剥离 `-21.9 KB` 死 Canvas 圣诞动画代码，并修复 `tests/owner441.ui.cjs` 兼容 `5.2.0` 按钮。全量门禁 `qa-release443 --all 4`（107/107 历史任务 423 项 + 36/36 原生包 + 20/20 UI + 双轮 36/36）、合后 `qa-domain569`（27/27）+ 双轮 `qa-core441`（36/36 × 2）+ `audit-official569`（0 漂移）+ `vx575`（5/5）+ `vx577`（6/6）全绿。未增加自动挂机。见[验证记录](QA-5.3.0.md)。基线 `01f22a8`（`5.2.2`），资讯 `6ec2df3`。安卓/iPad 真机实服验证与 AMO 签名待确认。

## 5.2.2 · VX577 · NPC 异色交换推算 0.6.332 100% 校准、对战塔去杂鱼直达目标合练减噪与空闲后台全量静默预热
在 `5.2.1`（`350a259`，完整保留一键喂糖 7–13 倍提速、推币机一键投完与三引擎无损减算）基线上完成三项用户核心痛点改造：① **NPC 异色交换推算全面对齐 0.6.332（`chrome/core.js`、`chrome/market221.js`、`chrome/trade428.js`、`chrome/vx570-ui.js`、`chrome/game.js`）**：将 `PCP.shinyScore563`/`shinyLast563` 收敛至 `core.js` 单源，重构 `market221.js` 对齐官网 `0.6.332`（`SHINY_NEW = 0.15` 恒定保留、`shinyLack` 改用异色身价、补齐 `NORMAL_BAND/SHINY_BAND = 1.8×` 与任意闪身价底线 `minScore`，并补齐无分配 FNV 前缀折叠与 TypedArray 索引），对照官方 0.6.332 `WorldTrade.board()` 6 组 21,631 条活跃报价逐条 100% 一致；预告页新增「可换缺闪」筛选并直显「要给谁 / 任意闪门槛 / ✅可换」；挂单前 `trade428.js` 新增未来 6 小时最佳行情时段对比 `bestWindow577` 与“放前真随机、发布后自动秒级倒推”提示；推荐挂单 Top 5 废弃旧种族值排序，改用真实 0.6.332 异色身价与高需求必成覆盖率；`decision409` 对拍官方 `lt()` 400/400 零误差。② **对战塔（截图 `5571.jpg`）去杂鱼、自动合练冲目标层与全局去噪（`chrome/tower.js`、`chrome/training140.js`、`chrome/view140.js`、`chrome/app.js`）**：重写 `tower.trainingOrder` 按五阶 100 级真实总战力上限排序并复用常驻引擎（`50.77 → 0.82 ms`，`-98.4%`），彻底杜绝蛇纹熊/铁壳蛹挤占前排；首轮批测由 5 扩至 12 强并自动衔接 `towerRoute` 算出冲目标层（如 220 层）合练顺序；首屏只留“目标 → 按顺序练哪几只 → 宝石够不够 → 精选备选”，把全部开发调试文字、种子数、估算时间与次要选项收进折叠，并移除对战塔底部冲突的「先同步本周规则」黄条，同步精简交换页规则文案。③ **空闲后台静默全量预热（`chrome/idle416.js`、`chrome/game.js`）**：在 `idleQueue416` 新增 `tower-invest`（共享 `PCInvestView.towerKey577` 写入 `pcpInvest150_tower`）与 `market`（写入 `pcpMarket221Idle` 首段 3 小时预告），并支持规划器悬浮窗常开且 `≥10 分钟` 无触屏时后台自动算完（任意触屏毫秒级中断、电池 ≤25% 保护不变），回来 0 秒秒开。新增 `tests/vx577-npc-goal-idle.test.cjs`（6/6），`npc440`（0.6.332 6 组摘要 49,733 条全绿）、`trade428`/`trade566`/`idle416`/`idle418`/`idle441`、双端 `trade428.ui`/`trade444.ui`（12/12）/`tower418.ui`/`vx570-overhaul.ui`（6/6）及两轮 `qa-core441`（36/36 × 2）全绿。未增加自动挂机。见[验证记录](QA-5.2.2.md)。基线 `350a259`（`5.2.1`），资讯 `6ec2df3`。安卓/iPad 真机 10 分钟静默预热耗电、实服 NPC 成交回执与 AMO 签名待确认。

## 5.2.1 · VX576 · 一键喂糖提速 7–13 倍并彻底移除喂糖期间全部冗余计算
在 `5.2.0`（`9bc4e90`，完整保留推币机一键投完所有与三引擎无损减算）基线上对详情页「一键喂糖」（`chrome/game.js`）进行底层提速与去冗余重构：① **消除喂糖期间全部额外计算**：新增 `fastReceipt576` + `jsonSlice576` + `extractMon576` 轻量定向回执（仅按需读取 `trainer`、`items` 与单只宝可梦 `level`/`xp` 字节切片，异常或后台战斗涨经验自动无缝回退完整 `read503`），将喂糖循环内每颗糖的 650KB 整档 `JSON.parse` + `PCP.unpack` + 5× `:has()` 选择器 + `JSON.stringify` 降为 0 次；新增 `candyRulesFast576` 替代开局对全盒 1,000+ 只宝可梦运行 `PCP.slim`；喂糖进行中（`active.job` / `feedBusy576`）暂停 `cardObs` `scheduleRefresh`/`paint185` 重绘与后台非强制 `offerSave` 读档风暴，喂完后仅同步 1 次；② **提速 7–13 倍（远超 5 倍目标）且不失控**：经验糖改用 `MessageChannel` 宏任务零钳位让出（`yieldTask576`，首颗保留 `24ms` 取消窗、经验糖→神奇糖切换保留 `20ms` 跨页设置检查窗），神奇糖步间间隔由 `145ms` 降至 `12ms`，慢存盘轮询由 `80ms` 降至 `12ms`；并补齐极速喂满 100 级后（原生升级跳字动画尚未跑完时）即时切「升阶」并等待 `.rk-btn` 就绪（`reached100` + `domFull`）。同输入 600+ 怪真实官方客户端 A/B 对照（`tests/vx576-fast-feed.ui.cjs`，Chromium + Firefox，等级/经验/扣糖 100% 逐项一致）：经验糖冲线（88 颗）Chromium `5,785.9 → 420.5–449.9 ms`（**`12.9–13.8×`**）、Firefox `6,360 → 558–607 ms`（**`10.7–11.4×`**）；完整喂满 R4（112 颗）Chromium `9,466 → 836–922 ms`（**`10.3–11.3×`**）、Firefox `10,236 → 1,172 ms`（**`8.7×`**）；后台战斗涨经验动态补差（81 颗）`8.8–10.0×`；整档 `JSON.parse` `113 → 1 次`（`-99.1%`），喂糖中 `paint185` `389 → 3 次`（`-99.2%`），后台 `offerSave` `10 → 1 次`。`feed503`（12/12）、`feedthumb551`（双端 24/24）、`candy514`（双端 23/23）、`wild556`（双端 8/8）、`vx576-fast-feed`（双端 8/8）、`vx574`/`vx572`、`qa-domain569`（27/27）、`audit-official569`（0 漂移）及两轮 `qa-core441`（36/36 × 2）全绿。未增加自动挂机。见[验证记录](QA-5.2.1.md)。基线 `9bc4e90`（`5.2.0`），资讯 `6ec2df3`。安卓/iPad 真机喂糖触控与 AMO 签名待确认。

## 5.2.0 · VX575 · 推币机「一键投完所有」与耗时/回报/胡地石实时预测、根治未对准中途停投，叠加糖果工厂(-24.7%)/对战塔(-43.9%)/巨人三引擎无损减算
在 `5.1.2`（`c48f082`，完整保留 9 大重计算规划页 5 分钟节流与宝可方块/糖厂免打断保护、首领/精英求解器 `-38.0%` 及三引擎去重减重）基线上完成推币机全面改造与三引擎无损提速：① **根治 iPad/WebGL 推币投 3 次就报「投币口未对准，已停止」（`chrome/push425.js`，截图 `5554.jpg`）**：为 WebGL `cue427` 补齐 `±5` RGB Display-P3 容差回退，终段接近（`≤180ms`）改用 `requestAnimationFrame` + 1 帧穿越即投，彻底移除所有因未对准/读不到投币口导致的硬停（单次超 `4.2s` 释放该枚、连 3 次超时或无画布自动切直投续推并定期重探，触底等回币落袋延长至 `3.2s`），完整保留胡地石/手动接管/切号/离页/扣款未确认全部守卫；② **推币机 UI 精简为单一「一键投完所有」+ 实时耗时/回报/胡地石预测（`PCP.pushDrainPlan574`、`chrome/game.js`）**：移除 `10%/25%/50%/全部/算回币` 多键行，仅留单一主按钮含回币投光至 `< 10` 币，启动前与运行中实时展示总投数（含预计回币）、预计耗时、预计空投/绿口实收件数/折现 ₽/橙超宝石及是否触发胡地石与预计自动暂停时间；③ **糖果工厂 / 对战塔 / 巨人洞窟三引擎 100% 逐比特无损减算（`chrome/candy-engine.js`、`chrome/candy-worker.js`、`chrome/tower-engine.js`、`chrome/tower.js`、`chrome/giant-engine.js`）**：移除 `candy-engine`/`giant-engine` 外层 `Proxy` 锁壳，优化 `On`/`Is`/`Nn`/`Jn`/`hs`/`mo`/`Tr`/`So`/`cr`/`eo`/`fs`/`Ss`/`zo`/`Fo`/`battle439`/`on`/`zn`/`lineup434` 及 `tower.js` 不可枚举 `_cs574`/`pcpReady574`（对 `tri-attack` 保留 `"tri"` 哨兵严守原 RNG 序列）。P-core 0 同输入交替 A/B 实测：`candyBatch` CPU `1328.0 → 1000.0 ms`（`75.3%`，`-24.7%`）、`towerPlan` CPU `1141.0 → 640.0 ms`（`56.1%`，`-43.9%`），均 `exactEqual: true`（`perf434` 424,709 动作全一致、`towercf566` 塔 10/10 糖厂 8/8 零差异）。新增 `tests/vx574.test.cjs` + 双端 `tests/vx574.ui.cjs`，连同 `vx572`、`qa-domain569`（27/27）及多轮 `qa-core441`（36/36）全绿。未增加自动挂机。见[验证记录](QA-5.2.0.md)。基线 `c48f082`（`5.1.2`），资讯 `6ec2df3`。iPad/安卓真机推币长局回币、真机耗电与 AMO 签名待确认。

## 5.1.2 · VX574 · 重计算规划页 5 分钟后台重算节流、宝可方块/糖厂免打断稳定保护与非基本面存档零重绘跳过
在 `5.1.1`（`e9f7528`）基线上根治截图 `5555.jpg` 反馈的看 `今日 → 宝可方块` 等重计算页面时因后台战斗每几秒重算一次导致的反复卡顿：① **宝可方块与糖厂统一免打断保护（`chrome/grad-view403.js`）**：补齐 `bloc` 与 `candy` 同等的无损保活/冻结逻辑（`reserveOnly450` 覆盖 0–5 阶未满 100 级后备乘客升级与低级重复野怪），后台巨人洞窟升级期间绝不清屏、绝不重启 `evtworker.js`、勾选框持续可点，主队变更或后备满 100 级改出粘性提示条按需重算；② **9 大重计算规划页统一 5 分钟后台重算节流 + `!calcChanged` 零重绘快跳（`chrome/app.js` + `chrome/glue.js`）**：对 `bloc`/`candy`/`tower`/`bosses`/`raids`/`league`/`ug`/`lv`/`story` 在 `!calcChanged`（仅金币/经验/战斗数/掉落）时直接跳过 `C.ensureTiers` 与 `render()`，对后台 `live572` 非基本面微调实行 5 分钟（`300s`）合并冷却并在到期自动刷新；切号、换日、锁闪、完成/开始活动场次、改队、切页、点刷新 `↻` 或点「全部重算」均立即穿透生效，野闪/推币/交换/巨人实况页保持实时不受节流。交替 7 轮 A/B 实测（600 怪 `今日 → 宝可方块`）：18 秒内 6 次后备升级额外 `evtworker.js` 重算 `7 → 0 次`（**`-100%`**），30 笔后台存盘流同步耗时 `6.0 → <1.0 ms`。新增 `tests/vx572.test.cjs`（3/3）与双端 `tests/vx572.ui.cjs`，连同 `candy493`、`raid440`、`audit-official569`（0 漂移）、`qa-domain569`（27/27）、两轮 `qa-core441`（36/36 × 2）与 `qa-ui443`（20/20）全绿。未增加自动挂机。见[验证记录](QA-5.1.2.md)。基线 `e9f7528`（`5.1.1`），资讯 `6ec2df3`。iPad/安卓真机长挂流畅度与 AMO 签名待确认。

## 5.1.1 · VX573 · 首领/精英/超级团战与联盟战斗求解器无损减算 38%（招式 Pareto 剪枝、uint32 精准命中、紧凑零闭包内核与小样本检查点命中）
在 `5.1.0`（`7ca8f8e`，完整保留三引擎去重减重 1.72 MB、推币机币钱统一终极标准、仅留橙/超级晶洞、Chrome MV3 只读 MAIN-world 好友桥、今日 5 项驾驶舱、终极毕业记忆化与 `5.0.0`/`4.2.4` 全部成果）基线上完成首领/精英/超级团战/每日团战与联盟战斗求解器 100% 逐比特无损减算（`chrome/calc.js`）：① **`bossOptions571` 招式精确 Pareto 支配剪枝 + `engSpecFromOpt571`**：保留学习序平手、`firstAttack`/`firstLearn` 挣扎/无招回退与左结合 IEEE-754 乘法顺序，缓存 `options`/`optionsMax` 与 `lethal`/`lethalMax`；② **`accCutoffU32_571` 整数命中阈值**：预计算 `accU32`（含 `acc >= 100` 1 指令跳过与 `acc === 0` 精确对齐 `0`），将热路径浮点命中判定降为单次整数比较；③ **`compileAlly` `PACKED_ELEMENTS` 紧凑懒编译 + `bossModeCfg` `unitAura` 缓存**：消除 9 槽数组 `HOLEY_ELEMENTS` 空洞检查、按需懒算异常状态槽 `1..8` 与 `lMax`/`lethalHit` 零调用斩杀快判，`engUnitOf` 复用 `stBest571` 且 `bossModeCfg` 对 `unitAura` 命中缓存；④ **`bossBurstMoves571` + `buildBossBurstPool` 两级精确支配剪枝**：预剪同属性同分类被支配爆发招式并按 `4*K` 评分分量收缩 `burstPool`；⑤ **紧凑零闭包 `bossRunTrials571` + 冷路径拆分 + `bossSubCkpt571`**：将爆发（`bossDoBurst571`）、并列/麻痹排序（`bossBuildQueue571`）、多段（`bossRollMulti571`）与冷路径随机（`bossU32_571`）剥离出热循环，消除重复 TurboFan 去优化重编，并支持 `N ∈ {64,96,160,192,200,320,400,800}` 从已完成更大 `N` 精确检查点 0 重算命中。P-core 0 固定亲和同输入交替 A/B 实测（600 怪 + 完整 `boss.json`，`exactEqual: true`）：`bossSuite` 5 首领墙钟 `1787.6 → 1086.0 ms`（`60.8%`，`-39.2%`）/ CPU `1765.0 → 1094.0 ms`（`62.0%`，`-38.0%`）；`bossWarm` CPU `985.0 → 656.0 ms`（`66.6%`，`-33.4%`）；`raid4000` 48,000 场 CPU `436.0 → 328.0 ms`（`75.2%`，`-24.8%`）；`bossSubHit` CPU `438.0 → 297.0 ms`（`67.8%`，`-32.2%`）；`ugdayFull` 对照逐比特一致。新增 `tests/boss-perf571.test.cjs`（6/6），`ug-perf570`（5/5）、`vx569`（5/5）、`vx570-overhaul`（7/7）、`raidboss440`、`regret562`（6/6）、`towercf566`（3/3）、`qa-domain569`（12 领域 27/27）、双端 UI 回归与两轮 `qa-core441`（36/36 × 2）全绿。未增加自动挂机。见[验证记录](QA-5.1.1.md)。基线 `7ca8f8e`（`5.1.0`），资讯 `6ec2df3`。安卓/iPad 真机长挂耗电、Firefox Nightly 实机与 AMO 签名待确认。

## 5.1.0 · VX572 · 三引擎去重减重 1.72 MB、推币机币钱统一终极标准、仅留橙/超级晶洞、Chrome 免掀窗好友桥、今日 5 项驾驶舱与实机诊断
在 `5.0.0`（`514dc40`，完整保留单源战斗内核 `-58.8%`、官方自动对拍、`ActionGuard`、`PlannerStore` 全局优化器、`diag569` 零隐私诊断包、糖厂/方块排版大瘦身及 `4.2.4` 地下无损减算 `31.4%`）基线上完成五大架构瘦身与交互升级：① **三引擎公共数据彻底去重（`chrome/engine-data570.js`）**：将 `giant-engine.js`/`candy-engine.js`/`tower-engine.js` 重复的 `946 KB` 静态表抽离为无状态纯工厂函数，三引擎源码净减 `1.72 MB`（`-40.2%`），`.zip`/`.xpi` 正式包减重 `376 KB`（`-8.7%`）、`pcplanner.user.js` 减重 `492 KB`（`-5.9%`），经 `audit-official569` `910/910` 物种、`324/324` 相克、`437` 招式、对战塔 10/10 与糖厂 8/8 零漂移校验；② **推币机币钱统一终极标准（`chrome/core.js`、`chrome/push425.js`）**：以官方老虎机换币期望（`1 币 ≈ 1,081.96 ₽`）与官方卖价（`SELL.RATE = 0.25`）统一所有道具与回币价值，升级必留仅限 **橙色/超级宝石（tier 3/4）与胡地进化石**，新增默认策略「综合最优 · 回币+道具折钱」（`value`）与本场结束单行回执单；③ **地下晶洞精简**：移除普通/少见/稀有低档晶洞（`geode0`/`geode1`/`geode2`/`direct`）及散件目标，规划器与原生选单仅留橙色/超级晶洞、综合折钱、金币、石板与冲层，晶洞库存仅统计橙/超级；④ **Chrome MV3 只读 MAIN-world 好友桥（`chrome/bg.js`、`chrome/game.js`）**：只读 `Cloud.friends` 借宠与友谊档（零隐私/零落盘，4s TTL），打通 Chrome 地下免掀窗预合排与复核；⑤ **模块化 UI、终极毕业记忆化与实机诊断（`chrome/vx570-ui.js`、`chrome/vx570-diag.js`、`chrome/endgame-view565.js`）**：`PCEndgameView565.summarize` `WeakMap` 记忆化（`12.020 → 0.046 ms`，`-99.6%`）+ 库存 Top 3 ROI、首页今日 5 项就绪驾驶舱、缺图鉴最优获取通道徽章、只读交换挂单顾问 Top 5、设置高频 5 项（含隐私安全白名单偏好导入导出）、5 分钟空闲零开销实机采样、大白话暂停转译与匿名诊断码（`PCP-DIAG-570`）。合入 `5.0.0` 后全量门禁通过：`audit-official569` 零漂移、`vx569` 5/5 + 双端 UI 6/6、`vx570-overhaul` 7/7 + 双端 UI 6/6、`ug-perf570` 5/5、`qa-domain569` 27/27、两轮 `qa-core441`（36/36 × 2）与 `qa-ui443`（20/20）全绿。未增加自动挂机。见[验证记录](QA-5.1.0.md)。基线 `514dc40`（`5.0.0`），资讯 `6ec2df3`。安卓/iPad 真机长挂耗电、Chrome 实服好友桥/推币长局物理回币、Firefox Nightly 实机与 AMO 签名待确认。

## 5.0.0 · VX571 · 单源战斗内核提速 58.8%、官方自动对拍零漂移、全局动作锁与资源优化器、零隐私诊断包、12 领域高速回归与糖厂/方块排版大瘦身
在 `4.2.4`（`d97c732`，完整保留地下免掀窗自动四区好友预合排、手动单槽同源直通、取消派出 0ms 复用与地下模拟/排班无损减算 31.4%）基线上完成六大架构升级与截图 `5543.jpg` 视觉重排：① **单源战斗内核 + TypedArray 查表快路径（`chrome/combat-core569.js` + `chrome/calc.js`）**：收敛 18×18 `Float32Array(324)` 克制矩阵、`Float64Array(201)` 等级差表与 `0.6.332` 双打/僵局共享核心，热路径 A/B `4.57 → 1.88 ms`（**`-58.8%`**，数值逐项等价）；② **官方构建结构化自动对拍器（`scripts/audit-official569.cjs`）**：无头沙盒实测 `dist/public-0633-app.js` `910/910` 物种、`324/324` 相克、`437` 招式、`7` 项外围规则 **0 漂移**；③ **统一动作互斥状态机 `ActionGuard` & `PickerDriver`（`chrome/action-guard569.js`）**：确立 `wild-shiny > manual-takeover > account-switch > page-leave > 队列 > idle-precalc` 租约与写后回执核验；④ **统一状态层 `PlannerStore` + 跨玩法全局资源优化器 + 数据驱动规则表（`chrome/planner-store569.js` + `chrome/data/event-rules569.json`）**：按 `endgame565.json` 元组与 `otherTaste564` 不重洗保护统筹每日好友 3 次名额与现货 Top 5 ROI 升级并接入终极毕业顶卡，同时声明式登记 `2027-01-01` 阿尔宙斯轮换世界首领（严格标 `announced_unreleased`）；⑤ **零隐私一键诊断导出器（`chrome/diag569.js` + `#export-diag569`）** 与 **12 领域分层高速回归（`scripts/qa-domain569.cjs`，`27/27` ~39s 全绿）**；⑥ **`5543.jpg` 糖厂/方块排版大瘦身（`chrome/grad-view403.js` + `chrome/style.css`）**：绿框首推卡 7 行压为 3 行扫读结构（缺项直出芯片＋折叠次要项），`图鉴满配与现队对照` 去冗余文本改双列紧凑卡，平板今日 6 子标签由 `4+2` 改为齐平 `3×2` 网格；⑦ **合并修复**：修复 `4.2.3` `friend490.test.cjs` 切片语法回归与高负载下取消派出后重算竞态（改由 `cancelPlan570` 0ms 零重算复用已核验自有计划）。全量门禁 `qa-release443.cjs --all 4`（双轮 36/36＋20/20 UI＋36/36 原生包＋101/101 历史/400 项）及 `ug-perf570` / `ug-unify568` 全绿。未增加自动挂机。见[验证记录](QA-5.0.0.md)。基线 `d97c732`（`4.2.4`），资讯 `6ec2df3`。安卓/iPad 真机触控功耗、实服回执与 AMO 签名待确认。

## 4.2.4 · VX570 · 地下战斗与排班引擎无损减算 31.4%（招式 Pareto 剪枝、斩杀阈值常驻缓存、全局对手池复用与单态零闭包内核）
在 `4.2.3`（`01d0ee3`）基线上完成地下核心模拟与排班引擎 100% 逐比特无损减算（`chrome/calc.js`、`chrome/compute.js`）：① **`ugOptions` 招式精确 Pareto 支配剪枝**：在严格保留学习序平手、等级解锁、挣扎/无招回退与 `instant210` 100% 命中多段标记下生成 `options`/`optionsMax` 与 `lethal`/`lethalMax`（覆盖全部 100 级及绝大部分 70–99 级个体）；② **`ugFinisher` 常驻缓存与 `l0` 热路径直判**：移除 `once = first || att.lv < 100 || def.lv < 100` 旁路，构建并缓存 `side.l0`/`side.lethal[idx]` 并在战中内联 `hp <= l0.max` 零调用跳过；③ **全局对手池 `foePool570` + `fightStat3` 单态零闭包内核**：跨生态/跨起始层/跨 `seed=5/7/41` 共享对手对象与 interned ally 密集 `Float64Array`/`Uint8Array`+`Map` 缓存（`allies176` `48 → 512`，重置同步清 `ugLastTeam`），专跑统计 3 人战的单态纯寄存器 `fightStat3` 内联 Mulberry32 与展开洗牌/选人，支持 `engUgMemo` 较小 `N` 带 `metaOut` 零重算前缀命中、扩容 `plans`/`depthSamples`/`sharedCosts176` 防颠簸并预估 `planFastExtend` 缓冲容量，同时 `ugRoute` `score`/`scoreExact` 规范 3 槽 UID 键。P-core 0 固定亲和同输入交替 A/B 实测（600 怪 4 槽 `legend`，`exactEqual: true`）：`ugdayFull` 墙钟 `3833.1 → 2560.0 ms`（`66.8%`，`-33.2%`）、CPU `3641.0 → 2499.0 ms`（`68.6%`，`-31.4%`）；`ugdayRoute` CPU `2624.0 → 1890.0 ms`（`72.0%`，`-28.0%`）；热接续 `routeOnly → full` 增量 CPU `1297.0 → 827.0 ms`（`63.8%`，`-36.2%`）；`ugPicker` 4 槽 CPU `484.0 → 422.0 ms`（`87.2%`）。新增 `tests/ug-perf570.test.cjs`（5/5），`regret562`（6/6）、`towercf566`（3/3）、双端 `vx568`/`ug-unify568`（10/10）/`ug-turbo566`（22/22）/`heat515` 及两轮 `qa-core441`（36/36 × 2）全绿。未增加自动挂机。见[验证记录](QA-4.2.4.md)。基线 `01d0ee3`（`4.2.3`），资讯 `6ec2df3`。安卓真机长挂耗电、Firefox Nightly 实服复测与 AMO 签名待确认。

## 4.2.3 · VX569 · 地下免掀窗自动四区好友合排、手动单槽同源直通、关窗竞态修复与 `synthGrid` 冷态减算 33.4%
在 `4.2.2`（`1c692d7`，完整保留推币机算回币净花/投光控制、更新 Banner 失败原因细化与 1 分钟 CDN 同步恢复、地下同源提示与 `dayReserved568`）基线上完成地下算法全入口彻底合并与性能减算：① **地下页进页即免掀窗自动四区好友合排（`chrome/game.js` `previewUnified568` + `publishUnified568`）**：Firefox Android / 油猴直读 `Cloud.friends`（0 开窗、0 点击、零落盘隐私），路线算完后 350ms 自动运行与 `batchTurbo566` 完全同源的 `compareLend440(auto472+joint535)` + `PCP.jointLoans535`，实时同步 `[data-ug-teams]` 与每槽 `[data-pcp-ug-plan]` 卡片，并预热同一份 `memo507` 缓存使随后点「配好 N 队」0 次额外 Worker 求解且 100% 逐格同队（好友中途撤回仍由 `batchTurbo566` 实时复核安全处理）；② **手动单槽直通 + 1 槽极速 + 关窗按钮竞态修复**：手动开槽 `friendLane472` 与 `solveLend440` 直接复用 `ugUnified568`（0 额外 Worker、与四区派队一致），回退时自动锁他槽主力；剩 1 槽内存模式统一走 `batchTurbo566`；修复 `0.6.332` 关窗后 `[data-ug-go]:enabled` 1 帧竞态误报，取消派出后保持同源显示；③ **核心求解减算 33.4%（`chrome/calc.js` + `chrome/compute.js`）**：修复 `C.ugSupports` 无谓全量合成非预置花费表（`744.1 → 0.7 ms`），以数值属性相克矩阵 + 招式 Pareto 支配剪枝 + 攻方跨生态缓存重构 `synthBiome562`/`synthGrid562`，并补齐 `compareLend440` `simMemo568`/`payMemo568`/`pool24` 复用（4 槽冷态 600 怪＋24 好友 `1349.0 → 898.5 ms` `66.6%`，`ugStats.calls` `660 → 321` `48.6%`，0 精度差）。双端 `vx568`、`ug-unify568`（10/10）、`ug-turbo566`（22/22）、两轮 `qa-core441`（36/36 × 2）与全部专项回归全绿。未增加自动挂机。见[验证记录](QA-4.2.3.md)。基线 `1c692d7`（`4.2.2`），资讯 `6ec2df3`。安卓真机耗电、Firefox Nightly 实服预合排与 AMO 签名待确认。

## 4.2.2 · VX568 · 推币机「算回币」净花/投光预算控制、地下推荐与四区自动配队同源对齐及更新失败原因细化
在 `4.2.1`（`a6cfe5d`）基线上补齐用户新提需求与跨窗口遗留三项痛点：① **推币机「算回币」净花额度与投光续投（`#34`、`#36`、`#70`）**：`chrome/push425.js` 在预算栏新增 `算回币` 开关（默认关，零破坏原固定枚数；开启后将推币掉回的代币计入可投额度——选 `10%/25%/50%` 按净花上限保底停、选 `全部` 投光至余额 `< 10` 币为止，附 2.2s「等回币落袋」无缝续投窗，完整保留胡地进化石停投/原生接管/手动接管等全部守卫），同步大厅快捷按钮标签并优化 `cue427` 像素扫描减算 74.8%（`6.07 → 1.53 ms`）；② **地下推荐与四区自动配队同源对齐（`#27`、`#32`、`#62`）**：`chrome/game.js` 缓存四区好友合排终稿 `ugUnified568`，原生推荐卡直接展示含好友终稿与加成（未合排前标明「纯自有底稿 · 点自动配队将合入好友联合升级」），单槽回退 `solve161` 预留 `ugday` 其余待派槽位主力（`dayReserved568`）防止单槽抢怪，`chrome/app.js` 同步口径说明；③ **顶部更新检查 Banner 细化原因与 1 分钟 CDN 同步退避（`#52`、`#54`）**：`chrome/bg.js` 区分 `sync` / `offline` / `timeout` / `network` / `stale` / `http xxx` 并对 `release in progress` 缩短自动重试至 1 分钟、请求超时放宽至 20s，`chrome/app.js` 展示具体原因并内嵌「立即重试」按钮。全量门禁 `qa-release443.cjs --all 4`（双轮 36/36＋20/20 UI＋36/36 原生包＋98/98 历史/389 项，含新增双端 `vx568`）及 `ug-turbo566` 11/11 全绿。未增加自动挂机。见[验证记录](QA-4.2.2.md)。基线 `a6cfe5d`（`4.2.1`），资讯 `6ec2df3`。推币长局真机物理回币、安卓真机耗电与实服回执待确认。

## 4.2.1 · VX566 · 3 槽并发交换提醒、0.6.332 对战塔与糖厂双打全对齐、野闪全维诊断、slim 降耗 64.5% 与 390px 手机 UI 重排
在 `4.2.0`（`baa4af5`，完整保留 Firefox Android 原生 `moz-extension://` Worker 端口代理、3 大组导航精简及 `4.1.1` 地下极速换队）基线上完成剩余全部可离线交付需求收口：① **3 槽并发世界/NPC 交换与逐笔到期提醒（`#65`、`#67`、`TRADE027-REM` / `TRADE271`）**：`slim()` 校验取整 `tradeDeadlines214` 并剔除已成交/发送中/撤单，合并统计普通＋异色并发挂单上限 `OFFERS = 3`（零挂单保持与 `worker547` 逐字节兼容），HUD 与弹窗动态输出 `0.6.332` `2 小时内成交` 与旧档 `30 分钟`，明确区分挂单占额与成交日扣额（撤单/过期返还与跨巴黎午夜规则）；② **对战塔（`C05`）与糖果工厂（`#09`）`0.6.332` 双打/僵局零差异对齐**：`tower-engine.js` 与 `candy-engine.js`（慢速＋`pcpFast415` 快路径同步）实现双打自动换人调和评分与僵局分母 `TEAM_SIZE` 缩放，补齐塔 `ABOVE: 10`/`unique` 过滤与 `cf.js` 联盟章节阈值 `[96,77,60,43,25]`，对照公开 `0.6.332` 源码实测对战塔 10/10、糖果工厂 8/8 逐层 100% 零差异；③ **野生异色偏差全维诊断（`#81`）**：错物种与切图错路异色目击均保留 `seenCh`/`seenNodeName`/`seenPhase`/`seenBuffs`，对账页直出「切图不符」「路段不符」；④ **常驻性能减算与 390px 手机端 UI 重排（`#13`、`#15`、`#24`、`#25`、`#93`）**：重构 `slim()` 消除 6,400 次/档临时对象展开与冗余 `Intl` 日期构造（`13.36 → 4.74 ms`，`-64.5%`），移除游戏页热路径跨子树 `:has()` 与游戏城反复动画（`heat515` 4× CPU 390px 游戏城 `432 → 384 ms` `-11.1%`、队伍扩展脚本 `-21.2%`、3 页慢帧 `2 → 0`）；压缩手机单行顶栏至 `47px`、横向胶囊副导航、`home()` 今日路线置顶与次级 `.drawer-stack` 手风琴、终极毕业 2×2 大触控子页签，并修复 `4.2.0` 培养进阶子栏 `[data-training=feed]` 兼容。全量门禁 `qa-release443.cjs --all 4`（双轮 36/36＋20/20 UI＋36/36 原生包＋96/96 历史/385 项）及 `ff-worker567`、`ug-turbo566` 全绿。未增加自动挂机（合规不做 `AWAY309`/`ROAM222`/自动提交交易）。见[验证记录](QA-4.2.1.md)。基线 `baa4af5`（`4.2.0`），资讯 `6ec2df3`。安卓真机长挂功耗/触控/Firefox Nightly 实机代理与实服回执及 AMO 签名待确认。

## 4.2.0 · VX567 · 修复手机版 Firefox 自动换队「配队资料加载失败」＋ 全界面 3 大组模块合并精简
在 `4.1.1`（`e7d3e24`）基线上完成两项交付：① **紧急根治手机版 Firefox Android Nightly 自动换队报「配队资料加载失败」（截图 `5538.jpg`）**：根因为内容脚本创建的 `blob:https://pokecatch-online.app` Worker 在 Gecko 下无法可靠跨源 `importScripts`/`fetch` `moz-extension://` 脚本与数据且 `finally` 同步调用 `URL.revokeObjectURL` 存在异步加载竞态；新增 `chrome/bg.js` 后台原生 `moz-extension://` Worker 端口代理（`pcp-worker567`，白名单＋同扩展 ID 校验＋断连即 `terminate`），`chrome/game.js` 对 `moz-extension://` 自动改走后台原生 Worker 代理，全三端（含用户脚本 `classic-user.template.js`）取消同步释放 Blob URL 改为 15s 延迟释放，`solve161` 放宽移动端超时至 18s 并透出失败原因，`cloudRead566` 补齐 Firefox `wrappedJSObject` Xray `Array.from` 兼容；② **全界面 3 大组导航与模块合并精简（零删功能、兼容全部旧深链）**：今日子栏 8 → 6 键（390px 刚好 3×2 齐平，`团体战`/`传说首领`/`联盟精英` 合并为「首领团战」三切页）；培养顶栏直达「🏆 终极毕业」并将 7 个子页签精简为 3 主栏（`🏆 终极毕业` / `🍬 喂糖与宝石` / `📊 进阶明细`［内含评分/路线/属性/通用］）；冒险子栏 5 → 2 键（`挂机收益`/`巨人一拖五`/`最近收获` 合并为「挂机练级」三切页，`游戏城` 快捷入口并入总览挂机卡，卡洛斯通关后主线标 `主线(已通)`）。`ff-worker567`、`slim563`、`endgame565`、390px 合并 UI 实测（0 溢出 0 报错）、`ug-turbo566` Firefox 11/11、两轮核心 36/36 全过。未增加自动挂机。见[验证记录](QA-4.2.0.md)。基线 `e7d3e24`（`4.1.1`），资讯 `6ec2df3`。安卓真机 Firefox Nightly 实机复测待确认。

## 4.1.1 · VX566 · 地下自动换队极速版（免掀窗内存直读 / 单开复用 / 双核并行合排 / 零冗余重绘）
在 `4.1.0` 基线上彻底重构地下通道 2–4 队批量自动换队流水线（`chrome/game.js` `batchTurbo566` / `cloudRead566` / `runLoanBatch566` / `verifyLoansMem566`、`chrome/compute.js` `compareLend440`、`chrome/worker.js` `warm566`）：① **消除 3 轮重复掀窗（8–9 次 → 0–4 次）**：用户脚本与 Firefox Android（可只读 `Cloud.friends`）在 Pass 1 比较、Pass 2 原借宠复核与派出前复核均直读内存 **0 次开窗**，仅打开确需改动的槽位（且自有队不切借宠栏）；Chrome 隔离环境仅开 1 个非借宠槽共享读取全部好友与他槽借宠见证并原地复用填入（0 次关闭重开），已匹配目标队的槽位直接 **0 开窗跳过**；② **Worker 预热＋双核并行＋求解减算**：进地下页预加载静态表（零空闲模拟耗电），`createPCPWorker` 缓存脚本源码，4 槽批量从 4 次串行建 Worker 合并为最多 2 路并行，`compareLend440` 去除 `!small` 6 倍排列冗余与低分淘汰重演，并将非指定槽借宠排在末位使填队从 `pc→lend→pc→lend` 降为单次 `pc→lend`；③ **消除填队死等与关闭前重绘**：`wait8` 改为 4/16/50ms 自适应轮询，`setTeamDrag` 确认回执后改用 `MessageChannel` 零钳制微让步，`setTeamFindCell` 同步命中 `species` 缓存并将 VGrid 翻页等待从 450ms/32ms 缩至 48ms/16ms，`doSetEventTeam` 批量关窗前（`closing566`）跳过清空搜索框引发的千怪重绘与中途重复 `offerSave`，`check8`/`doSetEventTeam` 复用同档 `ugRoster`。实测 `0.6.332`（600 怪＋12 好友卡）4 队换队 `MEM clean 2472→883ms (35.7%, 8→4开窗)`、`MEM retain 1649→450ms (27.3%, 8→1开窗)`、`ISO empty 2748→836ms (30.4%, 8→4开窗)`，`batch514` 2 队 `925→419ms`，`ug-turbo566` 双端 22/22、`batch514` 27/27、`autoswitch565` 6/6、`autoswitch560` 10/10、两轮核心 36/36 全过，全程只读存档、零隐私泄漏、所有撤回/改档/野闪/切号/手动接管守卫保持 0 改动中止。未增加自动挂机。见[验证记录](QA-4.1.1.md)。基线 `4cca4c1`（`4.1.0`），资讯 `6ec2df3`。安卓真机耗时/耗电与线上实服回执待测。

## 4.1.0 · VX563 · 0.6.332 完整外围规则同步、招式审计防噪、全界面文案大瘦身与 390px 移动端排版优化及知识库固化
在 `4.0.91`（含 `VX564` 全游戏终极毕业总表与统一口味保护、`VX565` 地下自动换队修复与天气超级团战、`VX561` 死号转糖、`VX562` 求解器根治）基线上完成大版本收口：① **0.6.332 剩余外围规则全面补齐**：黑鲁加石（`houndoominite`）城都第 9 章广播塔/地下室（`ci:22`）室内夜间掉落（保持白天与其他室内限时段石拦截）；NPC / 世界异色交换升级为 3 异色槽上限（`SHINY_OFFERS=3`）、`0.6.33+` 120 分钟高需求成交曲线与 721 物种 `WORLD_SHINY` 卡洛斯 18 天半衰期热度衰减并删除弹窗冗余副行；`PCP.slim` 透传 `cur.again` 并在 `zoneTeam218`/`lendOffers472` 中禁用已通关精英 V 重战借宠；`AUDITED_BUNDLES558` 审计登记 `6c8ff59690` / `e2057e16bb`；② **招式审计防噪（`chrome/calc.js` `runSkillAudit496`）**：增加额外招式开关 ≥1% 收益门槛，避免 CRN 下因 +0.25% 微小波动误建议手动关招；③ **全界面「2 秒看懂」文案大瘦身 + 390px 手机端重排**：移除原生选队/地下/培育屋/游戏城/塔与规划面板（野闪、首领、方块、地下、糖果、对战塔）14 处冗长免责/原理文字墙（次要原理收进折叠 `<details>`），优化 `@media (max-width:480px)` 卡片边距、层级与按钮横排并新增 `tests/slim563.test.cjs` 门禁；④ **项目架构与上下文彻底文件化**：新增 [v06332-architecture.md](docs/v06332-architecture.md) 并写入 SQLite 知识库索引，所有核心规则、求解器契约与 `mega510` 切片边界均不再依赖会话上下文。未增加自动挂机。见[验证记录](QA-4.1.0.md)。基线 `473483a`（`4.0.91`），资讯 `6ec2df3`。安卓真机耗电与线上实服回执待测。

## 4.0.91 · VX564 全游戏终极毕业体系、四端统一口味不重洗与卡片缺项直出
新增离线全游戏终极毕业静态表 `chrome/data/endgame565.json`（14.7 KB，零手机端搜索开销）：基于真实 `PCB`/`PCF`/`guides.json` 仅限当前开放形态求解全部 18 系糖厂（6 人队）、16 个方块首领（10 人队）与 6 个地下生态（3 人队），为 313 物种锁定全玩法唯一终极口味并按跨玩法覆盖场次排出 125 只终极核心。新增「培养 → 🏆 终极毕业」总表（`chrome/endgame-view565.js`）：总进度条、今日最值得先练的终极核心（自动对接今日糖厂/方块）、待练/全部/未拥有/各玩法最终最强队四视图。详情页、彩虹口味、糖厂与方块四端统一口味，并对已喂/已满原口味自动保护不重洗（`otherTaste564` / `rewash` 拦截）；糖厂/方块卡片直出 `🏆 终极·N场` / `过渡`、具体缺项（如 `已满级满阶 · 缺吃红·辣×25`）与 `已保原口味不重洗` 提示，同收益优先推终极核心。同步完成 `B.plan` 扁平化与 `C.tasteRoute(firstOnly)` 减算（方块热态 `1444.5 → 1073.6 ms` / 74.3%，口味路线 `3.02 → 1.69 ms` / 55.8%，96 组逐比特零差异）。未增加自动挂机。见[验证记录](QA-4.0.91.md)。 基线 f3b23fe（4.0.90），资讯 6ec2df3。安卓真机实测与线上实服核验待测。

## 4.0.90 · VX565 修复地下自动换队、同步 0.6.332 天气章节超级团战并合入 VX561 死号转糖与 VX562 求解器根治
彻底修复地下通道自动换队多类中断：自有选队 `preparePicker` 拖放期间不再因游戏同步落盘或每 3 秒巨人洞窟后台存盘误停，新增 `ugBayStable565` 与 `solve161` 双键缓存免疫巨人洞窟抓宠/乘客升级打断，修复 Chrome 扩展隔离环境（`Cloud === undefined`）地下换出在用借宠阻断与单槽批量误拦，补齐 `0.6.332` `VGrid` 外层滚动复位与同物种多屏步进扫描、`findGuest` 筛选复位、在途槽位忽略及法语 `Nv.`/`Éq.` 兼容。同步官方 `0.6.332` 呆壳兽/巨牙鲨/冰鬼护章节超级团战自然雨雪开放与最长 12 小时连贯时段合并；同时合入已就绪的 `VX561` 死号野生异色（≥90%）自动转糖止损（热态减算 60.1%）及 `VX562` `0.6.332` 910 形态零差异（达克莱伊 28 级暗黑洞、毒瓦斯 75%、50 双属性每日团战天气）与地下/首领求解器根治（综合耗时 `18240 → 11755 ms`，减算 35.6%，地下 6 区实测 +14.7 层）。未增加自动挂机。见[验证记录](QA-4.0.90.md)。 基线 58cc595，资讯 6ec2df3。草稿 `side/VX564` 与全界面 390px 瘦身顺延下一版；安卓真机耗电与线上实服回执待测。

## 4.0.89 · VX560 统一首领推荐与原生自动配队引擎、修复 78+ 好友合排与 0.6.332 虚拟列表选队及地下防抖锁队
统一规划面板与原生选队窗首领/团战规则表（修正章节超级团体战允许多传说 `BOSSRULE.plain`）、冷启动 `PCJ.run` 求解器与 4,000 次双流 `raidReplay91` 评估（含全胜防炮灰降速门禁），后台 `swapApplied560` 折叠自有换位消除主线程 7×10,000 次重演改写，详情页识别「5 自有＋1 好友」升级预设并标注自有队基准胜率。新增 `syncedEventSlots560` 兼容游戏内存剔除失效 `f:` 借宠未落盘状态，78+ 好友名单预筛前 24 强（冷启动 1820 → 474 毫秒，减算 74%），适配 `0.6.332` `VGrid` 虚拟列表搜索挂载与筛选复位，消除后台 3 秒战斗写档闪烁、拖入首推怪变队及多槽位地下写档回填徽章中断，补同借宠 `<1%` 采样噪声防抖，并恢复轻量模式 5 分钟空闲后台预计算（地下优先）。未增加自动挂机。见[验证记录](QA-4.0.89.md)。 基线 f1b3636，资讯 6ec2df3。下一版合入 VX561 死号转糖并推进全界面文案/390px UI 大瘦身及 0.6.332 外围规则同步；安卓真机耗电与线上回执待测。

## 4.0.88 · VX559 完整适配官方 0.6.33：传说与超级团战重调、专属招式加强、夜晚与借宠异色 sb、群战五连判石、雾莲果两小时团战、推币宝石重抽与传说 250 球保底
完整对齐公开 `0.6.33`（`app.109dfe8b29.js` / `2c808b8f01`）：超级大嘴娃 147 / 超级恰雷姆 140 攻击、归天之翼 150 等专属招式加强、解放胡帕异次元猛攻 105、达克莱伊 66 级暗黑洞及 8 只习得表覆写，重编 910 形态 71370 招式转换；同步卡洛斯 5 只传说与全部超级团战新倍率及区域天气伤害表 `weatherDamage`。夜晚幽灵/恶 +10% 收缩为仅冒险与 7 个夜晚/满月传说区域生效，对战塔、糖厂、地下、团战清零并移除昼夜缓存失效；好友借入异色改为保留主人异色图鉴加成 `mon.sb / 100`。解锁卡洛斯后非最终进化群战按最多 5 次连续判石（含榴石果翻倍群战率），雾莲果重叠延长章节超级团体战至 2 小时。推币机天降不可用宝石（如无毒属性阿尔宙斯时的传说毒宝石）按 4 参重抽可用属性，补宝石打碎碎片 `[5, 10, 20, 50]`、传说 250 球未中后每球 +0.1% 递增保底及 `0.6.33` 版本自检识别。未增加自动挂机。见[验证记录](QA-4.0.88.md)。 基线 0b1c836（代码 5c34d2f），资讯 23d146c / 0b1c836。交换挂单前 120 分钟新曲线待专项同步，安卓真机耗电与线上回执待测。

## 4.0.87 · VX558 地下石板串算与未知屏障、六玩法对账与分域错位保护、七日预告、0.6.32自检回退及前十取舍
地下任意槽改队或改起始层即时重算后续石板扣除并在未知主题/借宠屏障中止串算，启用 0.6.32 奖励与晶洞预览且隔离规划器 DOM 零误刷。预测对账扩展至野闪、孵蛋、地下、NPC、糖厂、对战塔六玩法并补分域错位安全暂停。首页折叠卡与日历补未来七日巴黎日预告（区分已证实排期与服务端未确认项、黄线提前培养与每日每友 3 次名额预留），对战塔卡补下周一 UTC 三段主题预告与单槽稳杀反例提示。新增 8 类本地静态表与构建自检回退、各玩法前十正收益与有取舍折叠抽屉、0.6.32 蛋与进化全形态规则，以及老虎机分桶缓存和目标菜单复用（四倍降速三页 >25ms 慢帧 1 → 0）。未增加自动挂机。见[验证记录](QA-4.0.87.md)。 基线 603cb10，资讯 23d146c。安卓真机长挂耗电、触控与线上服务端回执待测。

## 4.0.86 · VX557 三页主线程与悬浮条减负、全体开放形态培养初筛、主动重算及毒瓦斯 55% 对齐
改写 10 处祖先 :has() 样式、离屏子页渲染跳过、盒子单次视口采样与巴黎分钟缓存，三页四倍降速主线程中位 1344 → 1152 毫秒（队伍页 417 → 323 毫秒，排版 48 → 26 毫秒）。毕业初筛与多轮路线纳入全体开放形态及南瓜怪人四尺寸（排除借宠），原生方块 10 人推荐复用省去重复搜索，新增「全部重算」按钮与跨轮不重复计投入汇总。对齐 0.6.32 毒瓦斯 55% 状态率，修复满级跳字期间详情页升阶同步。未增加自动挂机。见[验证记录](QA-4.0.86.md)。 基线 49fdf59，资讯 23d146c。安卓真机长挂耗电、触控与线上回执待测。

## 4.0.85 · VX556 战斗中详情页一键喂糖同步与双端野闪 4 摇门槛诊断
修复冒险后台战斗涨经验（3 秒节流落盘或冻结弹窗旧经验）下点「一键喂糖」报未同步及中途停喂，喂糖途中实收战斗经验后动态重算填缝、未达黄线不动神奇糖。原生冒险页与「闪光狙击」同步展示野生异色 #序号 4 摇固定门槛原理（60%/75%/90% 上限）与等天气可变性，新增星桃果到期跳死号、等 1～6 小时换天气/昼夜、死号预约提醒、隐藏计数、挣脱摇数及下一期可抓预览，修正晚 1/2 小时未测速果效时间。未增加自动挂机。见[验证记录](QA-4.0.85.md)。 基线 b412894，资讯 23d146c。安卓真机触控、长挂耗电与真实投球回执待测。

## 4.0.84 · VX555 闪光团战好友合排、首领借宠校验、传说道具重置与推币纠偏（含 VX554 六阶黄线、VX552 推币实收）
零至五阶统一改为 98、91、85、79、73、67 级黄线，一键提示神奇糖上限与预留。修首领 5 自有＋1 好友借宠缺员误报与重复弹窗，补齐闪光团体战全入口好友合排及第六档异色捕捉借宠，保持地下批量停止键稳定可点。自动重置新增 13 项传说与一次性章节道具循环。推币机补下层外侧斜挡板纠偏（192 盘对照多收 12 件、侧洞掉失减 12 件），显示本轮空投差额、红口风险与本场实收。未增加自动挂机。见[验证记录](QA-4.0.84.md)。 基线 6e26489，资讯 23d146c。真实长局、好友跨端实时撤回、安卓耗电与触控待测。

## 4.0.83 · VX547、VX549–551 · 大糖先喂和盒子减算
一键喂糖按目标总经验从大往小喂，最后再补差。红线低阶可临时切黄线，另一页改神奇糖偏好时立即停止。读档复用未变化的盒子分段，实际队伍和库存照常核对。见[验证记录](QA-4.0.83.md)。基线 e55029c，资讯 187dc4f。未新增自动挂机。安卓长按、耗电和真实存档现场待验。推币机的右端漏口、净回收与落点继续独立复测，暂未改投法。

## 4.0.82 · VX540–546 · 地下借宠接续、首页和省电
地下整批换队时，先从另一队的好友列表核实原队借宠，再逐格更换并核对保存。联盟全胜优先比较整轮回合。首页列三项，展开看已有估算。减少悬浮条和游戏城的重复排版，省电时精简地下装饰。见[验证记录](QA-4.0.82.md)。 基线 e0618ee，资讯 187dc4f。单队已有借宠且无法核对、安卓实机和实际耗电仍待验。接着查插件自身负载、推币机右侧漏口和净回收。没有新增自动挂机。

## 4.0.81 · VX521、VX533、VX536、VX539 · 地下多队借宠、野闪空期和倒数刷新
地下同时比较本批一至四队的入围方案，按总目标收益分好友名额，派出前再核对。野闪空期按测速、库存、预约和天气查换图、用果及出发时机。悬浮条更新倒数时复用文字节点。没有新增挂机行为。见[验证记录](QA-4.0.81.md)。主线 33c6aba，资讯 187dc4f。Android 长挂、实际借用及同场投球回执待验。

## 4.0.80 · VX527–532 · 六区团战借宠和培育屋
从自有格或好友头像进每日团战都会合排，名册迟到会等，分栏满员按原生换位。核对画面与保存顺序，不开战。培育屋显示满级带练、红黄线、同族经验和上限。按持有颜色和联结侧追踪刺刺耳。24 颗四档全无时查看后面的闪亲机会。见[验证记录](QA-4.0.80.md)。基线 9e4339f，资讯 187dc4f。地下跨队借位、野闪空档组合和继续减算另行验收。

## 4.0.79 · VX519、VX520、VX522 · 减算和预测对账
游戏城和地下减少无效重算，首页可核对野闪、孵蛋、地下和 NPC 预报，修正借宠后预报与起始层提示。保留原有挂机设置、野闪快探、换号、借用名额与逐队回执保护。历史故障 95 项加入完整发布检查。见[验证记录](QA-4.0.79.md)。主线 2316fed，资讯 7836620。 安卓长挂与真实回执仍待验。下一批做全局配队、野闪条件组合与页面精简，不新增自动挂机。

## 4.0.78 · VX510–518 · 刷新恢复、地下借宠与挂机减算
确认游戏主页 503 时先暂停，符合条件只自动重试一次。右侧面板单独恢复。地下逐队核实借宠和加成。喂糖保留首行红线，升阶等原生确认。修正游戏城文字、NPC 换日、全胜用时、野闪换图与用果建议、培育屋缺亲本提示，减少持续动画和重复计算。核对主线 cc2e04e 和资讯 7836620。实机借宠、实际断网和长挂功耗待验。普通更新按小时合批，紧急故障可先发。见 [QA](QA-4.0.78.md)。

## 4.0.77 · VX502 · 好友合排、野生捕获、喂糖与界面稳定
好友借宠加入原生选队，换出也核实。同输入重开复用结果。野生异色默认筛选预计可捕获的目标，支持普通开图和数量增加。修正喂糖到顶后原位升阶、补车头、弹珠和地下闪烁，保留两种小糖。核对主线 eebf500 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.77.md)。

## 4.0.76 · VX499 · 地下连续领取和逐队核验
地下会按队比较化石领取顺序，优先补异色图鉴。晶洞显示下次升档，多队预演会扣掉前队拿走的石板。召回、缺回执和同刻出发分别处理。核对主线 945151d 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.76.md)。

## 4.0.75 · VX498 · 切回游戏与离屏减算
选队和团战离屏停表，切回前台时只解析需要更新的存档。跨小时、换号、到期、在途、未结算和恢复票继续校验。保留独立野闪快探。核对主线 8939c39 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.75.md)。

## 4.0.74 · VX497 · 推币侧边纠偏与两颗胡地石进度
默认道具优先。上层道具向侧洞偏移时，重新选择更靠外的投币点。普通落点只排除数学上不可能胜出的点。胡地两段进度按获取顺序显示，保留库存比例按钮、逐枚扣款和进化石停投。核对主线 85fe784 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.74.md)。

## 4.0.73 · VX496 · 客席技能保护与卡带异色选队
借来的队员、系统队员和每日团战后四位只参与比较，不建议修改招式。卡带按实际持有状态区分普通和异色捕捉，当前战斗与下一场预览分开。核对主线 cca80ec 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.73.md)。

## 4.0.72 · VX495 · 糖厂填队后复用结果和合练减算
原生选队保存六只完整推荐后，规划页和空闲预取复用已核实的队伍与奖励。手动调序仍重新比较。勾选合练时保留参考榜，只算这次选择。核对主线 d63e5c4 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.72.md)。

## 4.0.71 · VX494 · 糖厂统一执行团战留队
糖厂快算、详细复核、挂机预取与实际填队遵守同一份团战留队。解除留队后重新比较，恢复留队时丢弃过期结果。核对主线 240681c 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.71.md)。

## 4.0.70 · VX493 · 糖厂保留进度和首次点选
原生培养卡在页面重画时保留短暂断开的回包，后备小幅变动不清屏，勾选第一次就生效。跨章节复用已核实趟数，切换查看范围保护较长的选队复核。核对主线 b392265 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.70.md)。

## 4.0.69 · VX492 · 降低空转和修复挂机唤醒
普通界面改为按最近到期时间唤醒。电量未返回时先等，切到后台停止空闲预计算，重新可见后从头等满 5 分钟。修复长挂再次丢失常亮与掉电误报。核对主线 39f00ad 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.69.md)。

## 4.0.68 · VX491 · 推币侧边纠偏和实得对照
道具优先会根据上层道具靠边的程度和向外偏移量调整落点。120 盘同投数多拿 19 件，净耗币多 0.77%，掉失多 25 件。核对主线 e003299 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.68.md)。

## 4.0.67 · VX490 · 借队回执和同好友名额
保留原队时也核对即时存档。每日双人借同一好友多只时，按合计名额检查到保存结束。核对主线 910bd7b 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.67.md)。

## 4.0.66 · VX488 · 首页和异色团战
完成今日抽中的异色团战就收起，重抽、新首领和换日按新进度显示。首页合并重复入口，刷新待办保留展开和焦点。核对主线 09f8c65 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.66.md)。

## 4.0.65 · VX487 · 对战塔按领取顺序预演
本周已经达标、发奖记录尚未出现时列出待补发层。先看旧队列，再按领取顺序更新预计异色种类，另列未来奖励。核对主线 1ea16d7 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.65.md)。

## 4.0.64 · VX486 · 弹珠在途、兑换与复投回执
弹珠详情保持展开，按实际未落地球显示补结算序号。购球同时核对余额、累计扣币和购球数。单列本次实收、游戏厅累计与兑换花费，分清免费球和付费球。核对主线 addf203 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.64.md)。

## 4.0.63 · VX485 · 连续保存回执和跨页控制权
修复排队的手动保存借用另一份回执、旧应答覆盖新记录，以及扩展与脚本混用时两页都可能获得首次操作权。核对主线 22779f4 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.63.md)。

## 4.0.62 · VX484 · 机台逐把核账和分档估时
手动、挂机和复投共用一份老虎机回执校验。所有档位先认对应转数，再核累计支出、中奖额和钱包。按各档转速估时，手动结束列出确认支出。核对主线 8484f9e 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.62.md)。

## 4.0.61 · VX483 · 地下换日前可派收益及跨日占位
地下首页和规划页按巴黎换日前能出发的队伍估算，区分整条路线的收益，标出在途占用、待领回及来不及的场次。核对主线 8dcf1d8 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.61.md)。

## 4.0.60 · VX482 · 首领时段、离线回放与 NPC 上架预告
NPC 上架按需查看未来 48 小时，按 3 小时分段，切段保留筛选。首领时钟、天气和离线预演校验最新起点，手机默认悬浮条重新避让捕获键。核对主线 3728b7c 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.60.md)。

## 4.0.59 · VX481 · 糖厂快算逐位核对、战斗提速与尺寸持有
糖厂 12 趟快算和空闲预算都补齐已持有候选的合法单换位置，分开显示逐位核对和合练进度。修复南瓜怪人尺寸面板将借用个体计为持有。核对主线 74f0cc0 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.59.md)。

## 4.0.58 · VX480 · 野生异色战报和当期收齐后的推荐
战报分开核对目击、估算和捕获回执，转糖缺记录不判失败。撤战后保留预约，清掉旧目击。当期收齐后优先找能补图鉴的后续期次。核对主线 908648f 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.58.md)。

## 4.0.57 · VX479 · 地下选队和借队点按
修复地下三格自动选队在第一格保存后停住，以及借好友时关窗、换标签点空。保存刷新期间保留原路线位置，每步仍逐格核对。核对主线 351140f 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.57.md)。

## 4.0.56 · VX478 · 对战塔轮换、周主题与末场队伍核对
对战塔区分本周纪录和已结算楼层，展示整趟新增与达标差值，按现规则预告下周前三段主题。方块对照本场十个实际位置，方块和糖厂次数用完仍可查看勾选目标。核对主线 63e8c79 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.56.md)。

## 4.0.55 · VX477 · 54、56、89
同步官方 0.6.32（app.a209244c0e.js）圣诞皮卡丘（90125，电/冰双属性，无异色）种族值、招式表与第 25 天圣诞礼物数据，补充 `news-zh.json` 中文更新说明。基线 c5bfd39，核心 36/36、910 形态招式表及双浏览器三宽形态校验通过，界面与悬浮条未改。见 [QA](QA-4.0.55.md)。

## 4.0.54 · VX475、VX476 · 17、34–36、60、69–72、80、85、86
推币优先拿道具，区分道具方向与投币点，等待胡地石回台时停投。简化落点评分，补跨轮回款核对、五档晶洞对账、地下返回提醒、孵蛋形态和培养用时。核对主线 99e37b7 和资讯 8ee39cc，实机和长期功耗待验。见 [QA](QA-4.0.54.md)。

## 4.0.53 · VX472、VX474 · 27、29–32、34–36、65、69–72
原生可借的选队页比较本人和好友，自动配好后核对保存，停在出发前。推币默认道具优先，按库存 10%、25%、50% 或全部选预算，显示胡地普通、异色两颗进化石的领取状态与下一颗进度。核对主线 c64781f 和资讯 8ee39cc。离线 31 项专项通过，实机和长期耗电待验。见 [QA](QA-4.0.53.md)。

## 4.0.52 · VX466、VX462 · 11、13、15、17、25、27、44、68、84、87
手机自动模式错开空闲模拟，收起、隐藏和换页时减少无用计算。复用大箱子和图鉴，首领只生成当前需要的任务。首领当前六格与存档一致时也显示确认。13、15、17、68 追加手机长时间负载验收。保留锁闪、操作回执、样本数、自动换队与手动全算。 见 [QA](QA-4.0.52.md)。

## 4.0.51 · VX465、VX462 · 11、13、15、43、44、68
队伍横排给不喂糖的补位显示到 100 级的剩余时间。按账号区分经验记录。减少空闲队列重复检查和糖厂进度写入。44 追加截图 5429，补位不喂也显示满级倒计时，保留车头和红黄线规则。VX459、VX462 其他路径继续核对。 见 [QA](QA-4.0.51.md)。

## 4.0.50 · VX458、VX460、VX461 · 08、11–13、17、25、29、33、39、40、43、68、73、82、89
传说超级团体战分开显示出战顺序、本队场均直接伤害、现有与图鉴单击前十。对照只换不练、练一只及组合的胜率、百分点和费用。连续喂糖保留原生计数和保存，松手后更新分配。糖厂普通战斗不再误拦手动启动的老虎机。基线 a8f2219，资讯 8ee39cc。见 [QA](QA-4.0.50.md)。VX459、VX462 继续，未验安卓当前档及签名。

## 4.0.49 · VX456–457 · 13、17、25、27、52、60
糖厂满队进场只处理一次。活动页重绘不打断换队，逐格核对实际保存顺序，手动接管、换号与野生异色立即停止，不开战。隔离旧版选队描边和首领底栏。刺刺耳皮丘按蛋序合排自然闪和靛莓果可闪。基线 2efa6e2，资讯 8ee39cc。见 [QA](QA-4.0.49.md)。未验手机当前档、实机与签名。VX454、VX455 的首领改动仍属草稿，后续与野闪战报分开验收。

## 4.0.48 · VX450–453 · 04–06、09、11–15、17、27、31、32、52、57、58、68、82
糖厂、方块按剩余场次列出单练、合练两三只、补新成员的收益和过档次数。选队只取当前能用的本人队伍。修复好友副本混入、缓存缺选队凭证、糖厂逐位漏选及比较中断，保留手动接管，不开战。基线 72ca2c5，官网 0.6.313，资讯 8ee39cc。见 [QA](QA-4.0.48.md)。下一轮优先野闪战报与全收推荐，以及 COMBAT292-HP、COMBAT311-RAGE、COMBAT030-PARA 和 RAID311-AURA 的生效路径。

## 4.0.47 · VX449 · 11、13、17、25、27、52、58、59、68
省电时整块换首领移除旧胜率。地图和超级团战满队先比较再换人。自动保存核对六个位置，不开战。洛托姆预报和糖厂结算减少重复计算。基线 b85c40c。见 [QA](QA-4.0.47.md) 和[增量](QA-VX449-status.md)。继续核对糖厂第二名漏选、续算隔离、完整战斗减算和首领底栏。保留 4.0.46 的逐位比较。

## 4.0.46 · VX448 · 01、02、03、06、09、11、13、17、19、20、21、25、27、47、52、58、68
洛托姆有普通图鉴记录但捕获数为零时，按实际时段和天气列出电器形态。糖厂详情可逐位比较，阅读时保留结果。换队提前核对回执，仍不开战。基线 7f20820。见 [QA](QA-4.0.46.md) 和[增量](QA-VX448-status.md)。继续核查底部粉线、实际满队和前台变化，未定位的提示不删除。

## 4.0.45 · VX445 · 07、11、17、18、26、27、55、56、59、60、68、74、77、78、79、80、81、87、89
点进糖厂或方块就自动配队，保存后留在选队框，不自动开战。图鉴可查队伍来源，育种可看未来 24 颗，弹珠分开显示发射和神秘奖次数。修正换号后的捕获提示、宝石换图收益和过期首领提示，减少空闲扫描。基线 20a2792，沿用 a052dd5 的中文资讯。第 27 项按最新要求取代原先只点换人触发的方案。慢帧、野生异色、其他入口和真机按[验证记录](QA-4.0.45.md)分项核对。[本批增量](QA-VX445-status.md)仅新增 78 的整项离线依据。

## 4.0.44 · VX444 · 09、17、22、25、65、71、73、75、76、80、82、85
交换确认窗写清成交后的平均等待。培养先看能增收的一只，单练不够再看已算出的组合。糖厂终局显示实际层数比模拟均值多或少几层。修正同批化石补齐地区图鉴后的加成，晶洞、化石和塔蛋点开才预演。推币减少重复统计，保护期间也能看已核对的换队详情。 基线 cee36f1。两轮核心各 36 项、三端原生离线 36 个场景通过。下一批核对天气、跨区、重进、宝石、折叠、空闲负载和检索。 见[验证记录](QA-4.0.44.md)。

## 4.0.43 · VX443 · 11、17、25、27、44、68、84、87
修复触屏关闭换队窗口时点到队员的问题。一次换多位乘客先按原顺序检查靠前候选，遇到冲突继续查完整队列。首领列表和升级建议去掉重复筛选，悬浮条位置没变就不重写。 基线 bc8b424，平板关闭回放修复后 18/18，三端原生 36/36。整页 20% 与开发 20 倍均未证实。下一批接清单 09、22、65、71、73、75、80、82、85。 见[验证记录](QA-4.0.43.md)。

## 4.0.42 · VX442 · 43、44、68、84、87、89
保留省糖红线和黄线，删掉旧绿线求解。进度记录和新捕捉提醒共用一次统计，换训练家先建立基线。超级石页同一时刻只查一次路线。非倒计时页不再每秒唤醒。 基线 acbf4b1。两轮核心和三端离线验证通过。安卓能耗未测。下轮查乘客轮换、首领列表与悬浮条。 见[验证记录](QA-4.0.42.md)。

## 4.0.41 · VX441 · 11、13、15、33、43、44、48–51、55–59、64、68、76、77、84、86、89
在「练级升阶 → 喂糖」切换方案，按训练家记住。这里不启动地下搜索，「路线」里也能切换。默认红线，0、1 阶不喂，2 到 5 阶分别从 96、89、83、77 级起喂。黄线从 0 到 5 阶分别为 98、91、85、79、73、67 级。达到等级后还要核对库存和预留。同一浏览器内多位训练家绑定备份时会查重。双页推币只由控制页投，旁页也能暂停。地下展开详情可看升档率和剩余石板。今日待办在换日前三小时提醒收尾。 另核对预约返程、团战预告、超级大比鸟数据与空闲计算。见 [验证记录](QA-4.0.41.md)。
基线 c48ed2b，集成 eb8930e、a86f48b。两轮各 36 项与隐藏页调度测试通过。糖厂冷算实验保留在 vx441breed。安卓长挂机与跨设备恢复待实测。下一轮合并喂糖和界面重复计算。

## 4.0.40 · UX440 · 10、17、25、26、27、29、30、31、33、34、35、43、45、54、56、61、62、65、66、68、83、87、89
游戏厅首页可逐枚自动推币，默认中线，可切三点或快速。地下配好四队时逐格核对，打开可借卡再比较好友。今日团战六档共用选队和复核，平板原生编辑能看胜率。合并按轮培养、长按喂糖、单套口味、完成项折叠、0.6.313 交换概率和更新清单复核。见 [QA](QA-4.0.40.md)。

## 4.0.39 · PERF439 · 12、13、14、17、68
同一批糖厂队伍共用每层对手的基础数值和无异常状态的招式系数。每轮重新判定血量、出手、命中、暴击和奖励。按相同 78 队从头算 32 趟，电脑单线程从 31.34 秒降至 18.36–18.70 秒。见 [QA](QA-4.0.39.md)。

## 4.0.38 · CASH438 · 24、37、67、70、72
在游戏厅商店按原生价格和余额显示兑换差额。只有本场推币净赚且记录与画面相符，才按本场均值估算还要投几枚。台面道具和进化石仍看推币机的奖励列表。见 [QA](QA-4.0.38.md)。

## 4.0.37 · UI437 · 24、34、67、69、84
收紧推币机的手机标题和操作行，保留游戏自己的触控区域。修复按空格或回车手动发射后自动任务还在投，以及开始检查时倍率仍为原来 ×10 的空档。见 [QA](QA-4.0.37.md)。

## 4.0.36 · COIN436 · 34、35、36、69、70、71
原来每次只扣一枚，但空中仍能有两枚。现按游戏 760 毫秒飞行时间与下一帧等待，落下后才再对准中线。暂停、重新开始、同页重挂都沿用等待。下一轮扣币和返奖同时入账时，按游戏累计记录核实，避免停止后一直等扣款。见 [QA](QA-4.0.36.md)。

## 4.0.35 · TIME435 · 13、48、50、67
修复新存档显示上次运行时间的问题。存档时间单独变化不重写全箱或重算队伍，保留勾选。见 [QA](QA-4.0.35.md)。

## 4.0.34 · PERF434 · 05、12、13、14、17
糖厂在同批模拟内复用每层对手、换人和招式判断，近期记录从 64 队增至 128 队。继续按原顺序逐回合结算。见 [QA](QA-4.0.34.md)。

## 4.0.33 · SKILL433 · 09、12、67、68、89
建议队伍内比较当前、全部开启、通用和本场试算。整队同顺序复算剩余场次。只在多拿奖励时突出显示，优先少改招式。见 [QA](QA-4.0.33.md)。

## 4.0.32 · SKILL432 · 12、17、54、68、89
修复形态招式继承与速查表不一致。统一方块、禁招提示和另一套旧战斗数据，补齐妖精属性阿尔宙斯。见 [QA](QA-4.0.32.md)。

## 4.0.31 · UPDATE431 · 53、54、56
更新检查区分 Firefox、Chrome 和单文件脚本。下载指向验过的固定版本，摘要、错误和本地待加载状态分别显示。见 [QA](QA-4.0.31.md)。

## 4.0.30 · TASTE430 · 45、46、67
按这只的口味记录显示接下来 3 颗彩虹的加减项、目标所需数量和缺口。主攻已满时优先保留。见 [QA](QA-4.0.30.md)。

## 4.0.29 · CANDY429 · 41、42、43、44、67
先给队伍第 2 到第 6 位一起分糖，保留自己设置的神奇糖果。喂糖页和队伍用同一套算法。队伍上方横排可展开。见 [QA](QA-4.0.29.md)。

## 4.0.28 · NPC428 · 61、65、67
按原生需求档、个体值、地区行情和当前配额预估成交。先选自己交出的，或先选想换到的都能看。随机目标和隐藏资料不猜具体个体。见 [QA](QA-4.0.28.md)。

## 4.0.27 · PUSH427 · 35、69、70、71
普通和 3D 画面都按投币口位置择时。先用少数几帧校准，随后按游戏时钟推算。相同预算和结算时长比较，居中方案在这批样本返币较高，不能保证每局都赚。见 [QA](QA-4.0.27.md)。

## 4.0.26 · PUSH426 · 36、69、70、71、72
只用原来的一张推币卡。按原版游戏核对普通空投和展示位，区分到达台面、推进绿色奖槽和代币回收。投到胡地进化石时让出操作。见 [QA](QA-4.0.26.md)。

## 4.0.25 · PUSH425 · 34、36、69、84
推币机新增一处逐枚控制，原生数量切到 ×1，核对每枚 10 代币。奖励不扩大预算，换页、失焦或手动接管就停止。择时优化和道具掉落另验。见 [QA](QA-4.0.25.md)。

## 4.0.24 · ARC424 · 38、40、24、13、73
合并老虎机的操作和预测，复用相同转数下的计算结果。点四次预算的同档测试，方案计算从 45 次减到 32 次，结果一致。见 [QA](QA-4.0.24.md)。

## 4.0.23 · SLOT423 · 39、40、23、58、73
处理排队捕捉和后台收入导致的一键启动失败。手动批次结束留在游戏厅，减少重复停轮和读档，悬浮条临时收起。见 [QA](QA-4.0.23.md)。

## 4.0.22 · EGG422 · 88、60、67、13
在原生孵化屋按图鉴和可用性筛选亲本，长按查看、轻点搜索。寄养明细和蛋序按需展开。保留当前单机规则，明确使用服务器判定时隐藏未结算的异色预测。见 [QA](QA-4.0.22.md)。

## 4.0.21 · SAVE421 · 48、49、50、51、13
原生保存等确认后再备份，已绑定的训练家各自每半小时检查更新，失败自动重试。用户脚本不再显示打不开的扩展备份页。见 [QA](QA-4.0.21.md)。

## 4.0.20 · HUD420 · 13、25、27、43
首领换队支持只看胜率。中途切后台，回到同一场可以看完估算，不会再次换人。喂糖、队伍栏被撤掉或关窗时一并清理浮窗和描边。见 [QA](QA-4.0.20.md)。

## 4.0.19 · LIST419 · 17、08、04、05
只把确实上场、奖励和进度没有倒退的提升排在前面，最多十只。可以展开其余候选，勾选后按整队重算。见 [QA](QA-4.0.19.md)。

## 4.0.18 · IDLE418 · 15、11、13、16、17、23、24、25、62、63、68
空闲队列接入地下和对战塔，原生入口能直接读当天路线和本周战报。修复 Firefox 培养结果算完后不显示、小钟遮住倒计时，以及同速出手在两种浏览器上顺序不同。见 [QA](QA-4.0.18.md)。

## 4.0.17 · RAID417 · 33、15、17、24、29、32、64、67、68
超级团体战按原版公告显示下一场。点开一张卡，切换一至六档看队伍、战斗胜率、培养成本和奖励。规划器和原生页共用计算，已有预告也能在空闲时提前算。见 [QA](QA-4.0.17.md)。

## 4.0.16 · IDLE416 · 15、13、14、17、25、23、27、39
游戏页前台 15 分钟没操作时，逐项预计算今天的方块和糖厂。触屏、键盘、低电、切号或切走页面立即让路。榜单与换队共用结果，不开战，不改队伍。原生活动页临时收起挂机面板，按下换队框按钮时保持位置，游戏休眠时普通追闪不再切去地图。见 [QA](QA-4.0.16.md)。

## 4.0.15 · CF415 · 09、12、13、14、16、17、27、68
糖厂按实际顺序逐趟核对层数和奖励。换人沿用培养表已验证的现有队伍，关框按最终保存的队伍显示最常到几层和到达次数。打通用户脚本缓存，修复原生页面重绘后丢卡。同一批对局逐趟核对，三端三种尺寸实测，安卓真机与其他玩法的 20 秒目标仍待验。见 [QA](QA-4.0.15.md)。

## 4.0.14 · HUD414 · 25、27、43
喂糖时移除选队胜率窗和描边。只有同一场、同一存档和队伍才恢复读数，不恢复自动操作。确认队伍后默认只留一行，收起、展开都不挡关闭键。见 [QA](QA-4.0.14.md)。

## 4.0.13 · HUD413 · 25、27、43
选队胜率窗与原生页面同步，喂糖窗口出现时清掉旧标记。省电模式等到真实结果再停止刷新，收起和转屏可更新。喂糖时按当前等级、经验与库存刷新，不保留打开时的剂量。见 [QA](QA-4.0.13.md)。

## 4.0.12 · FAST412 · 27、28、11、43
方块十格按最终顺序换人，合并粉绿框的位置测量，换完只显示一行。遇到锁定成员保留原因，手动接管清除进度。仍由玩家点换人并确认。登记 43 喂糖残留和 11 冗余清理。见 [QA](QA-4.0.12.md)。

## 4.0.11 · PICK411 · 27、14、17
进入活动只看页面，点原生「换人」或队伍格才选队。选完保留窗口，不开战。普通追闪遇到活动页让路。修复糖厂保存途中重新计算。反馈 09、15、17、89 补入层数偏差、离开 15 分钟预计算、20 秒目标与禁招对照。见 [QA](QA-4.0.11.md)。

## 4.0.10 · PICK410 · 27 / 22 / 25
恢复糖厂和方块自动选队，已核对保存顺序再收起。活动重建、短暂弹窗、手动接管、旧队调序均有用例。修正手机入口挤压和悬浮条遮挡。见 [QA](QA-4.0.10.md)。

## 4.0.9 · NPC409 · 65–67
原生交换页加入六小时行情和挂单倒计时。区分到期前无人接、额度用完、资料不全和等待结算。挂单只读，不撤单。已对照原判定及两浏览器三种尺寸。见 [QA](QA-4.0.9.md)。

## 4.0.8 · OWN406 / GAIN406 / HUD405 / HUD408 / SIM408
糖厂、方块各一张表，默认仅已开放形态。勾选后整队重算，点行查看替换、投入和逐场结算。统一同速时的模拟顺序，兼容旧悬浮条和口味弹窗。见 [QA](QA-4.0.8.md)。

## 4.0.7 · HUD405 / PICK406 / PICK407
点右下时钟只展开。进入糖果工厂、方块使用同一套选队，确认每个格子和保存顺序才收起，手动接管或切号立即停。见 [QA](QA-4.0.7.md)。

## 4.0.6 · GAIN406 / ORDER406
基线 b729a6c。方块两场接近过档会先找免费换序。糖厂短样本标初算。投入单列，材料不限制排序。见 QA-4.0.6.md。下一批接旧高科技菜单、单悬浮条及自动换队。

> **4.0.5 · GAIN405**　基线 519ceef。今日方块和糖厂统一分类，培养自动逐个比较。见 [QA](QA-4.0.5.md)、[换机说明](docs/RESTART.md)。后续按 REQUESTS.md 的 PICK406、OWN406、ARC405、GREEN405 等继续。

> **4.0.4 · SIM404**　基线 fdb012d。糖厂和方块只显示一份规划，断点和逐趟核对已接入。见 [QA](QA-4.0.4.md)。待续游戏厅、导航、自动更新、独立备份。

> **4.0.3 · GUIDE403 / DELIVERY403**　以 ec77fd5 为基线，chrome/ 是实际运行代码，scripts/build.cjs 构建三端。今日页已接方块与糖厂。验证、遗留和回退见 [QA](QA-4.0.3.md)。下一批优先深算及备份。

> **2026-12-23 18:40 北京时间 · v4.0.3 交接**
> 线上当前稳定版是 **4.0.2**（`main` 提交 `549916d`）：基于 3.0.15 界面 + 原版悬浮条 + 配对后默认开启 30 分钟云同步。本次没有改动 `main` 上的 4.0.2 发布文件。
> 4.0.3 的本地改动放在分支 `wip/v4.0.3-handover` 的 `v403-handover/` 目录，完成情况、未完成事项、硬性规则和离线计算结果见该分支的 `v403-handover/README.md`。
> 硬性规则：保留 3.0.15 原版界面和原版悬浮条；禁止恢复旧 8 小时挂机，原生好友页不动；发布版本号必须高于 4.0.2 且三端清单一致；绝对不能把私人存档或含个人数据的结果推到公开仓库。

> **2026-12-23 16:01：** 规则和一次性事项已经分开。规则只留以后都管用的原则，写在 `AGENTS.md` 和 `REQUIREMENTS.md` 顶部。这一轮要做完的具体事项写在需求笔记本的一次性事项里。当前这一轮从 3.0.15 上修。

> **4.0.1 本地候选进展（2026-12-23 14:40 北京时间，未推 main）**：P0 闪光狙击 6 处根因已彻底修复并完成对拍（v3.1.3 vs v4 在只读存档全部 **267/267** 路线 **0 偏差**）；培养指南异色/普通分开排+彩虹方块预判+7 个旧功能页真实数据+pcpSync 设置+Firefox MV2 manifest+三端产物与 1280×800/820×1180/390×844 真屏截图（`/workspace/qa/v401-screenshots/qa7-*.png`）已验收通过。待补实机长时联调项后方可合入发版。

# Poke'Catch 规划器 · 项目交接文档（HANDOVER）

> **P0 紧急告警（2026-12-23 14:18 北京时间）**：玩家已退回旧稳定版使用，不再使用 v4.0.0。原因包括多处功能回退，以及 **v4.0.0 闪光狙击数据算错导致实机抓到垃圾目标**。GPT/Codex 接手后请把「对照 3.0.15/3.1.3 与最新游戏源码核对闪光狙击数据与预测」列为第一优先级 P0，且在通过逐项对拍验证前绝不覆盖发布到 `main`。

## 2026-12-23 给 GPT/Codex 接手的交接摘要

> 接手顺序：先读根目录 `AGENTS.md`（工程总提示词）→ `REQUIREMENTS.md` 顶部「长期维护的需求与改动笔记本」→ 本摘要 → `docs/memory/index.md`（`python scripts/knowledge.py`）→ 远端 `handoff/discord-intel:DISCORD-HANDOFF.md`。一切修改在主仓库内做增量修复。下面从「当前交接 · 3.1.3」开始是原有历史记录，原样保留。

### 1. 当前版本对照

| 版本 | 位置 | 说明 |
| --- | --- | --- |
| 3.0.15 | 历史版本 | 接手前基线；糖果工厂「先用初筛队 / 重试复核」，先快速筛选再复核。 |
| 3.1.3 | 提交 `2edfcfb` | v4 重写前最后稳定版，功能与秒级算法的对照基准。糖厂默认 12 日模型 + 12 趟轻量复核并缓存，平均/今日最优解分开；方块先给红蓝方块并列出 16 只固定首领。 |
| 4.0.0 | 当前 `origin/main` 线上版（`303c204`，2026-12-23 10:12 北京时间） | v4 重写版。存在多处功能回退与缺口，见下。 |
| 4.0.1 | 本地未发布修复稿，位于盒子 `/workspace/qa/v4-ext` | 当前正由另一路收尾，尚未合入 `origin/main`，不得当作正式版。 |

### 2. 4.0.0 线上版已确认的情况
- 已有：模块化目录（`src/core/solvers/`、`src/core/idle-scheduler.js`、`src/core/result-cache.js`）、三端产物 `pcplanner-chrome.zip`（Manifest V3）、`pcplanner-firefox-android-nightly.xpi`、`pcplanner.user.js`（带 `@updateURL` / `@downloadURL`）。
- 缺口：用户反馈 4.0.0 丢失或退化了多处 3.1.3 旧功能；培养指南曾把异色与普通按种族合并；彩虹宝可方块口味预推算未在线上版提供；自动同步脚本没有在面板接上开关，闲置后台重算没有真正运行，导致开发侧存档停在旧快照；部分计算退回全箱硬算，耗时从秒级变成几分钟。

### 3. 4.0.1 本地修复稿
- 目录中可见新增或改动的文件包括口味路线 `core/taste-route.js`、自动换队与粉绿框 `content/auto-team-frames.js`、首领底栏 `content/boss-hud.js`、全自动推币 `content/push-turbo.js`、旧功能子页 `panel/classic-pages.js`，面板中出现 pcpSync 同步卡片，培养指南代码中写入了「异色和普通是两只完全不同的宝可梦」的规则。
- 这些只说明文件存在，**不等于已验收**。接手时必须逐项对照 `REQUIREMENTS.md` 第三块清单实测，区分已修好、未修好和未验。

### 4. 已修好与未修好清单
- 已修好并上线：无（4.0.1 尚未发布）。
- 未修好 / 待验：用户脚本深算前 10；真战斗自动换队与粉绿框实截；老虎机与全自动推币机实测；首领底栏；喂糖页绿线文案；赌场防遮挡；旧功能子页接回真实逻辑；Chrome 兼容性；pcpSync 开关接回；闲置后台重算调度器；彩虹口味预推算接回；异色与普通分开排；所有模式候选初筛与缓存。以 `REQUIREMENTS.md` 第三块为准。

### 5. 不要重复踩的坑
- 不要脱离主仓库另起炉灶重写，不要把好功能改坏。
- 不要对全箱 1500+ 宝可梦硬算；先初筛、剪枝、读缓存。
- 不要用旧存档回答，必须注明存档时间（北京时间）。
- 不要混用涩（特攻，`taste-dry`）与苦（特防，`taste-bitter`）。
- 不要把异色和普通按种族合并。
- 不要只放文件不接线（同步开关、闲置调度器）。
- 不要把未验候选当正式版；不要把个人存档、种子、玩家 ID、密钥、配对码提交进公开仓库。
- 改完必须在 `REQUIREMENTS.md` 和本文件回写笔记。

### 6. GPT 接手后建议的第一步
1. `git fetch` 并记录 `origin/main` SHA，读上面四份文档和资讯交接。
2. 检出 `2edfcfb`（3.1.3）的功能清单，与当前 `origin/main` 4.0.0 以及 4.0.1 本地修复稿逐项对照，列出缺口。
3. 把 4.0.1 中已验收的改动以增量方式合回主仓库，未验项补自动化测试后再合。
4. 按 `REQUIREMENTS.md` 第三块逐项修复并验收：三端产物、三尺寸截图、同步与闲置调度实测、初筛耗时对照。
5. 每次改完回写 `REQUIREMENTS.md` 第四块和本摘要，按 `AGENTS.md` 第 0 节完成正式发布。

---

# Poke'Catch 规划器 · 项目交接文档（HANDOVER）

## 当前交接 · 3.1.3

糖果工厂默认用 12 日模型和 12 趟轻量复核，算完按队伍/盒子/日期缓存，战斗加钱加经验不再重算。需要时点「深度复核」跑满 32 趟。平均最优解和今日最优解分开显示，随行队伍仍可入选。宝可方块先给红方块和蓝方块，并列出 16 只固定首领。地下通道页签固定在内容最上方。对手顺序由日期和层数直接算出，今日属性仍从游戏页同步。见 QA-3.1.3.md。

## 当前交接 · 3.1.2

修复老虎机时好时坏、结冰洛托姆下班不回巨人洞窟、整章循环 30–45 秒冷却、窗口闪烁和悬浮条透底。异色狙击按洛托姆、南瓜精、结草贵妇形态分别记账。经典原版窗口保持到关闭。Chrome MV3 后台没有 Worker 时不再崩溃。糖果工厂候选包含当前队伍。高科技每个入口只留一排页签。饲育屋蛋表、队伍练级详情和摇老虎机条不再被藏掉。设置与原版可打开，经典原版按钮可用。见 QA-3.1.2.md。

## 当前交接 · 3.1.1

高科技收成六个入口：闪光狙击、超级石、培养规划、战斗配队、日常工具、设置与原版。悬浮条开关单独放在高科技上方。原生好友保持原样。经典原版会同时恢复原来的悬浮条。原生助手卡片改为紧凑摘要，绿线卡片显示图标和剩余时间，展开不再重复同一批名单。见 QA-3.1.1.md。

## 当前交接 · 3.1.0

Chrome 改为 Manifest V3。原生好友页保持不动。高科技是独立折叠菜单和独立页面。经典原版在高科技二级菜单。最优解分地下、方块、糖果。先培养谁分地下、方块、糖果、对战塔。队伍页和冒险页显示还有多久到绿线。实机复查后补上高科技页高度、方块糖果培养标签、对战塔耗糖、方块毕业队、超级石下一时段、同尺寸异色归并和悬浮 HUD 开关。见 QA-3.1.0.md。

## 当前交接 · 3.0.21

高科技改为和收藏、娱乐一样的可折叠分组。闪光狙击、首领、团战、联盟、培养、地下、糖厂、对战塔、图鉴、饲育、总览、好友和设置都从这里进入。队伍页「先培养谁」放在队伍格子外面，倒计时卡片默认收起。见 QA-3.0.21.md。

## 当前交接 · 3.0.20

高科技只保留四个页签：闪光狙击、配队、好友、其他。配队只显示毕业最优解。培养、首领、团战、联盟和日常建议放到对应原生画面，并写入规划器算出的推荐队、模拟胜率和日常方案。界面大小和平板或手机布局只在其他页调节。旧版规划器仍从其他页打开。见 QA-3.0.20.md。

## 当前交接 · 3.0.19

游戏「好友」页改为「高科技」。规划器嵌在该原生页内，单行五个页签：配队、培养、闪光狙击、好友、其他。超级石、地下、糖厂、方块、游戏城、饲育屋、交换、对战塔、喂糖详情、选队和地图提示留在对应原生画面。其他页可打开旧版规划器。见 QA-3.0.19.md。

## 当前交接 · 3.0.18

智能糖线按神奇糖果与经验糖库存、阶位尾段经验和待喂数量连续浮动。神奇糖果偏多时起喂等级下移，两边接近时靠近黄线，神奇糖果偏少或为 0 时上移到红线附近，且 0 颗时不低于经验糖能补完的等级。界面只显示起喂等级和喂法，说明默认收起。见 QA-3.0.18.md。

## 当前交接 · 3.0.17

培养推荐榜不再列出已经 5 阶、推荐口味喂满并且练到 100 级的宝可梦。5 阶但口味未满、未满 5 阶仍会推荐；出战配队继续使用满培养成员。见 QA-3.0.17.md。

## 当前交接 · 3.0.16

联网账号的蛋闪光改为待孵化结算。刺刺耳形态仍按本地蛋序提示，并写明寄放条件。日常提示继续放在游戏原生画面，规则见 [UI-NATIVE-RULES.md](UI-NATIVE-RULES.md)。见 QA-3.0.16.md。

Codex 接续见 [HANDOVER-CODEX.md](HANDOVER-CODEX.md)。

## 当前交接 · 3.0.15

糖果工厂选队框显示复核趟数，可点「先用初筛队」直接填队或「重试复核」。复核中断后保留已完成的整队结果，未完成的样本不参与终排。修复逐格保存打断自身换队；手动接管、换号、队员状态变化仍停止操作。挂机开关、喂糖、任务恢复及异色保护不变。 见 QA-3.0.15.md。

## 当前交接 · 3.0.14

已合入 KB314 项目检索与离线演示，见 QA-KB314.md。

今日糖厂先快速筛选，再用游戏战斗代码自动复核首发替换、工厂当前队及可组出的参考队。每队同样 32 趟，先比实际糖果折算经验均值，再比样本最低，最后比平均层数。复核完成前不按初筛自动填队。当天手动精算 256 趟覆盖自动候选后，同步更新推荐和换队缓存。不同日、账号、练度和换人开关重新计算。挂机、任务恢复、喂糖和异色保护不变。 见 QA-3.0.14.md。

## 当前交接 · 3.0.13

糖果工厂的逐回合模拟采用当前官网战斗代码，修正工厂临时队员的异色图鉴加成。点「比较当天收益」再点「逐回合复核」，同一批随机序列每队 32 趟，可继续精算每队 256 趟，按每趟结算折算经验，优先均值，同分再看样本最低。快速配队仍为粗估，复核不会替你换队。宝可方块先保留原方案，再扩大候选和站位搜索。挂机开关、任务恢复、喂糖和异色保护不变。 见 QA-3.0.13.md。

## 当前交接 · 3.0.12

闪光狙击在按期预约里切换现在、晚一小时或两小时。查看新增和会错过的形态，预览不改变队列，需保持野生计数不变。糖果工厂按现有成员比较同日奖励，五只满练异色可用时另试补位。跨日表按理想条件对照 30 个样本日，每日 12 场，不作为自动培养清单。 见 QA-3.0.12.md。

## 当前交接 · 3.0.11

糖果工厂统一按糖果折算经验选队。毕业队按理想练度模拟六个样本日，当天按实际可用成员模拟十二次。点「比较当天收益」可查满练落选换人差额，同收益先留糖。首页顶部可展开版本说明。闪光狙击新增现在、晚一小时、晚两小时的只读对照。等待期间需保持野生计数不变，临近整点复核天气，未测速按出发条件预演，不自动暂停挂机或改变预约。普通传说首领自动显示本场预测，点「自动筛选并关页」会直接开始，最多切换 30 次，命中并复核后关闭游戏页。预测可能失准，自动操作有处罚风险。见 QA-AWAY312.md。 见 QA-3.0.11.md。

## 当前交接 · 3.0.10

普通传说首领战选 5 或 10 分钟，点「自动筛选并关页」并确认。最多切换 30 次，每次按切后台后的新存档回放。命中后等待约 34 秒，存档不变才关掉原页。计时含 5 秒余量，最早在切页后 45 秒提醒。保留计时页，点击返回查看游戏结算。未命中、切换账号、存档变动或脚本版本未核对时保留游戏页。不会改队或写档。仅离线模拟，自动操作有账号处罚风险，无法保证捕获。原「切页计时」仍只计时。 见 QA-3.0.10.md。

## 当前交接 · 3.0.9

普通传说首领战点「切页计时」，可选 5 或 10 分钟。保留原页，计时页显示本地返回时刻，刷新不重置。回放分档仅供参考，切后台可能改变离线起点。未自动换队或关页。下一颗蛋提示和地下冲层统计见 QA-EGG308.md。 见 QA-3.0.9.md。

## 当前交接 · 3.0.8

首发对比与限时捕获概率。见 QA-3.0.8.md。实机、当前版本结算与个人存档待核。

## 当前交接 · 3.0.7

传说捕获估时、投球进度和下线提醒。见 QA-3.0.7.md。实机、当前版本结算与个人存档待核。

## 当前交接 · 3.0.6

重置倒计时、传说离线试算与闪光重选。见 QA-3.0.6.md。待实机核对离线起点和闪光提醒。

## 当前交接 · 3.0.5

刺刺耳皮丘防错过与首领捕获估算。见 QA-3.0.5.md。待安卓前台、真实离线起点与新版游戏复核。

## 当前交接 · 3.0.4

接入 UI303 和重置、培养、首领备战。见 [QA-3.0.4.md](QA-3.0.4.md)。尚缺安卓签名、真实活动和长挂验证。

## 当前交接 · 3.0.3

UI303 · 原生蛋序、老虎机和培养建议见 QA-3.0.3.md。

## 当前交接 · 3.0.2

UG302 / UI302 · 见 [验证记录](QA-3.0.2.md)。保留安卓实机、历史回归、整机性能和 Firefox 签名待验。

## 当前交接 · 3.0.1

NIGHT301 · 睡前值守以巨人洞窟为主，优先狙击。每半小时的第 20 至 25 分钟检查缺少的野外 Mega 石，条件不合适就不换图。空闲时可在前台转老虎机，按游戏城预算使用游戏币，默认预算为 100%。可单独关闭，不卖物品。 见 [验证记录](QA-3.0.1.md)。仍需安卓真机长挂验证。

## 当前交接 · 3.0.0

按用户追加指示发布 Chrome 与 Android Firefox Nightly，已同步 UG301。手机模拟两轮超时且有部分任务受限，乘客轮换未稳定达到降耗目标。详见 [发布验收](QA-3.0.0.md)。

UI300 · 饲育屋优先显示下一次闪光，规划分为今日、培养、收集和设置，保留 20 个二级页面与巨人洞窟。PERF300 复用同一份存档的车头候选，换档、换日或队伍变化重新计算。见 QA-3.0.0.md。

## 当前交接 · 2.1.27

ROT227 见 QA-2.1.27.md，保留游走跟图与手机缩放。

## 当前交接 · 2.1.26

ROAM226 见 QA-2.1.26.md，延续 2.1.25 的双入口和手机设置。

## 当前交接 · 2.1.25

ROAM225 和 UI225 见 QA-2.1.25.md。保留 CF224，安卓真机、长挂及全量性能仍待验。

## 历史交接 · 2.1.24

CF224 见 QA-2.1.24.md。缺原账号快照，安卓实机、长挂、签名和历史全量待验。NIGHT222 独立草稿。

## 历史交接 · 2.1.23

ROAM222/ROAM223 已集成 2.1.22 EGG222，见 QA-2.1.23.md。安卓实战、签名、全部历史用例、性能与长挂仍需验。NIGHT222 独立大改仍待集成。

## 历史交接 · 2.1.22

EGG222 见 QA-2.1.22.md。沿用下列未验项。

## 历史交接 · 2.1.21

TRADE221、TRADE027、ARC221、UGCLOCK221 和 PERF221 见 QA-2.1.21.md。保留安卓实机、长挂、历史全量与性能缺口。UI216 未合并。

## 历史交接 · 2.1.20

H220/R220/PERF220 见 QA-2.1.20.md，安卓长挂、电池接口与签名待验。

## 历史交接 · 2.1.19

C05 游走主力与传说换队见 QA-2.1.19.md，保留原账号及安卓复测。

## 历史交接 · 2.1.18

[地下分支预案与多队重组](QA-2.1.18.md)。安卓实战与签名待验，同时合入 [游戏厅转轮和投珠衔接](QA-ARC218.md)。

## 历史交接 · 2.1.17

ARC217 一键摇在倍率解锁时核对回执。自动投珠扣币准确、待发清零、无免费球且仅剩 1～2 颗已发付费球时可衔接下一批，至少间隔 400 毫秒。记录不全则等全部落地，最后一批结清再复投。 安卓实测未验，见 QA-2.1.17.md。

## 2.1.16

[地下联合搜索](QA-2.1.16.md) 与 [游戏厅提速](QA-ARC216.md)。地下默认标准档，手机计算慢可切快速。仍需验证安卓长挂、真实掉落与游戏厅派奖时序。

## 历史交接 · 2.1.15

[2.1.15 对战塔培养目标与五栏入口](QA-2.1.15.md) · 活跃塔也可只读推荐重打培养，首屏直接展示名字及配对达标次数。未关闭实机事项。

## 历史交接 · 2.1.14

[2.1.14 存档冲突与交换提醒](QA-2.1.14.md) · 隔离取消的计算，存档冲突时暂停自动操作，按笔提醒到期，校准交换统计和毒瓦斯。 继续跟进安卓长挂、历史原档复现和整体负载。日报交接仍取自独立资讯分支。未关闭下列实机事项。

## 历史交接 · 2.1.13

[2.1.13 原生快捷操作](QA-2.1.13.md) · 原生页优先展开已有详情，首页合并相同去向，赛事保留跨页培养比较。 延续下列待实机项。

## 历史交接 · 2.1.12

[2.1.12 今日安排与快捷入口](QA-2.1.12.md) · 找功能可按六栏筛选，饲育屋可直达寄养倒计时。 延续下列待实机项。

## 历史交接 · 2.1.11

[2.1.11 游戏菜单与配色](QA-2.1.11.md) · 活动里找饲育屋、交换、游戏城和地下，收集里找图鉴、超级石和闪光。耿鬼石等显示到下一颗的预计剩余时间。 延续下列待实机项。已合并六种地图石头总进度，待实战。

## 历史交接 · 2.1.10

[2.1.10 稳定性与操作整理](QA-2.1.10.md) · 找功能可直达配队、指定狙击与战报。同步时保留导航和盒子搜索焦点。首领队占用变化重新检查。 延续下列待实机项。

## 历史交接 · 2.1.9

B219 · [宝可方块配队验收](QA-2.1.9.md)。保留下列未结项。

## 历史交接 · 2.1.8

[2.1.8 找功能、饲育屋与首领留队](QA-2.1.8.md) · HUD 可搜首领、直达培养。地下避开当前首领队，缺员时警告。阿尔宙斯分阶段配队。

| 编号 | 状态 | 核对范围 |
| --- | --- | --- |
| W02 | 待实机 | 延续野生异色锁定测试，首领留队不改锁闪。 |
| M03 | 待实战 | 保留既有石头任务和优先级。 |
| E01 | 待实机 | 第三槽重建、换位与账号隔离见 test-egg218.cjs。 |
| U02 | 待实战 | Firefox 离线派遣四队并保留首领队。 |
| QA01 | 分项验收 | 见 QA-2.1.8.md，未跑全仓。 |


[2.1.7 自动老虎机三种模式](QA-2.1.7.md) · 默认效率优先。收益最大比较两轮候选，极限榨干按每轮预算取最多代币。挂机复投也改用六档组合。复投、用时、糖果为估算。

[2.1.6 自动老虎机](QA-2.1.6.md) 恢复 2.0.10 的六档序列组合，每档向后看 200 把，在预算内最大化代币。升级后默认重新选用最优组合。分散和固定上限仍可手选。省时留底可缩短方案，复投按新余额重算。

## 历史交接 · 2.1.5

[2.1.5 战斗自动换人对照](QA-2.1.5.md) · [各地图前十](switch215.csv)

一拖五页面展开「战斗自动换人」可查 16 张地图的 56 组记录，按经验或现金与卖款查看关闭、开启及逐车头择优榜。仅作手动设置参考，原长测自动排班保留。

## 历史交接 · 2.1.4

**[2.1.4 正式修复版](QA-2.1.4.md)** · [安卓 Firefox Nightly（未签名）](https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-firefox-android-nightly.xpi) · [Chrome](https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip)

HUD 补齐耿鬼、电龙等六种金色问号石头。进度表示距下次判定还差几场。可拾取时提示位置。保留原有野生掉落算法。安卓实机、长挂和整体降耗目标待验。

## 历史交接 · 2.1.3

**[历史 · 2.1.3 正式修复版](QA-2.1.3.md)** · [安卓 Firefox Nightly（未签名）](https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-firefox-android-nightly.xpi) · [Chrome](https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip)

老虎机各倍率每单位本金的期望相同。默认分散，可选倍率上限或少摇。保留预算、收尾、复投和保护设置。上一版整机性能与安卓长挂待验。

## 历史交接 · 2.1.2

**[历史 · 2.1.2 正式修复版](QA-2.1.2.md)** · [安卓 Firefox Nightly（未签名）](https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-firefox-android-nightly.xpi) · [Chrome](https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip)

合并锁闪、重置和挂机计时，统一老虎机预算与结算，修正乘客推荐和图鉴，减少团体战重复模拟与首页重绘。延续 [2.1.1 规则专项](QA-2.1.1.md)。完整性能结果见本版验收，真机与长挂待验。

|项目|状态|证据与后续|
|---|---|---|
|QA01|分段补验通过|历史缺项 29/29 两轮通过。新测试清单逐项保留首次失败与补验结果。|
|PERF212|部分达标|手机调度 26.378 和 25.779 秒。团体战循环减少 20.21%，四次刷新 CPU 减少 33.11% 和 29.61%。包含首次的 CPU 降幅 7.32% 和 8.93%。下一步复查地下和首领首次模拟。|
|CLEAN212|真机待验|保留原开关，核对小屏卡片、挂机中断、账户切换、槽位结算和整夜运行。正式签名另验。|

## 历史交接 · 2.1.1

**[历史 · 2.1.1 正式修复版](QA-2.1.1.md)** · [安卓 Firefox Nightly（未签名）](https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-firefox-android-nightly.xpi) · [Chrome](https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip)

合入 [v0.6.24 至 v0.6.26 规则核对](QA-2.1.0.4.md)，修正 NPC 异色心愿、分形态缺图鉴、收益估算和推荐。优化地下模拟、团体战及短时间重复刷新。安卓真机和长期运行待验。

## 历史交接 · 2.1.0.4

**[2.1 RC4 候选验收](QA-2.1.0.4.md)** · 基于 2.0.29，已同步双端候选包。手机调度仍有受限任务，未达降耗目标，正式通道不变。

分支 side/210-rules。继续处理地下多队模拟和团体战复算，保留样本及校验。重新测量整批 CPU 和末尾队列，复核实机后再登记。下方历史中的旧版状态按各自版本解读。

**[2.0.29 正式版](QA-2.0.29.md)** · [安卓 Firefox Nightly](https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-firefox-android-nightly.xpi)（未签名） · [Chrome](https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip) · 一键摇全程用时、预计升级糖与复投轮次。

**[2.0.28 正式版](QA-2.0.28.md)** · [安卓 Firefox Nightly](https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-firefox-android-nightly.xpi)（未签名） · [Chrome](https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip) · 地下末趟重新组队、挂机排名、老虎机复投和收尾。手机性能目标仍待完成。

**[2.0.27 维护候选](QA-2.0.27.md)** · 调度、读档、地下末趟和老虎机。仅供手动安装，未推送至正式通道。
**[2.0.26 验收](QA-2.0.26.md)** · UG226 比较暂留洞位、等待和重复派遣，优化全日剩余收益。

**[2.0.25 验收](QA-2.0.25.md)** · UG225 地下派遣顺序、队员换位、每小时收益与一键派出。

**[2.0.24 验收](QA-2.0.24.md)** · 一键摇默认开启弹珠后出售复投。仅卖本次弹珠记录与库存净增都确认的普通树果、S/M 经验糖、现有宝可梦用不了的进化道具。保留星桃、靛莓、凰梨及未识别物品。按原预算循环并估算时间，可取消勾选。

**[2.0.23 验收](QA-2.0.23.md)** · UG223 官网逐层对照、实选预测、派遣对账及最近30趟统计。

**[2.0.22 验收](QA-2.0.22.md)** · 一键摇老虎机显示预计用时与剩余时间。默认摇完自动投弹珠，含已有游戏币，每 5 枚一颗，可在开始前取消勾选。

## 历史交接 · 2.0.29

**[2.0.21 验收](QA-2.0.21.md)** · 洛托姆时段结束回巨人洞窟，修复一键摇老虎机启动中断。

**[2.0.20 验收](QA-2.0.20.md)** · UI220 首页今日待办按倒计时、任务到期和日程边界复用；两轮逐秒同输出构建下降24.1%/31.0%，待办完整计算5401→452。保留 main 的0.6.26资讯翻译及2.0.19全部功能。安卓功耗、正式签名和长期运行待核。

## 2.0.19

**[2.0.19 验收](QA-2.0.19.md)** · PERF219 共享培养评分的固定形态表和满级目标；四消费者冷启动两轮下降26.7%–39.0%，结果不变。安卓功耗、正式签名和长期运行待核。

## 2.0.18

**[2.0.18 验收](QA-2.0.18.md)** · UI218 首页同存档不再重复扫描主队口味、技能和培养状态；倒计时及任务仍逐次核对。安卓功耗、正式签名和长期运行待核。

## 2.0.17

**[2.0.17 验收](QA-2.0.17.md)** · 仅显示现在可刷且未捕获的洛托姆，抓到后回巨人洞窟。

**[2.0.16 验收](QA-2.0.16.md)** · 自动重置按洛托姆形态补缺。

**[2.0.15 验收](QA-2.0.15.md)** · C05原版对战塔配对与下一档培养，B01云备份30分钟合并；真实安卓文件回读通过，安卓新包安装、长跑及整机功耗待核。

## 2.0.14

**[2.0.14 验收](QA-2.0.14.md)** · 合并2.0.13免配对云同步与 PERF213 评分/乘客减算；重复计算降幅超过20%，冷启动、整机及安卓真机待核。 B01 首次真实回读、C05 195层偏差及历史草稿保留。

## 2.0.13

**[2.0.13 验收](QA-2.0.13.md)** · 已授权账号自动配对；真实手机新存档回执、195层偏差及安卓签名待核。

## 2.0.12

**[2.0.12 验收](QA-2.0.12.md)** · B01 手动保存触发已配对私有云备份，保留2.0.11收集与更新检查；安卓签名、首次云端回读、195层真实偏差与整机降负载待核。

## 2.0.11

**[2.0.11 验收](QA-2.0.11.md)** · UPDATE211 版本检查5分钟、提醒与失败反馈；攻略站研究见 GUIDE-SOURCES.md；合并 COL211 洛托姆天气排班、B01 5分钟私有云备份（默认关闭；安卓首次配对待核）、G83任务后固定返回巨人洞窟；C05真实195层、安卓签名及长测待核。

## 2.0.10

**[2.0.10 综合验收](QA-2.0.10.md)** · UI209/E02/C05/BERRY208/UG252，统一发行，两轮核心与 Firefox 实装通过，性能20%整体门槛及历史全量未过。Drive B01 授权及实机未完成，保留 draft；对战塔真实195层偏差保留待核。安卓签名与长跑待核。

## 2.0.9

**[2.0.9 合并候选验收](QA-2.0.9.md)** · UI209 / E02 / C05 / BERRY208，未完成全量发布与安卓实机，UG252 两草稿不混入。

## 2.0.8

**[2.0.8 验收](QA-2.0.8.md)** · BERRY208 双果库存选图及出售保护，实机与禁招专项待核。

## 2.0.7

**[2.0.7 验收](QA-2.0.7.md)** · W207、C02、E01。手机滑动、非野外异色保护分类、四颗预测；安卓待验。UG252 草稿延期。十次派遣独立候选见 [专项验收](QA-UG252-ten-dispatch.md)，第二次校准 216 组原版层数/耗时一致，两轮冷规划 CPU 下降超过 20%，十次条件收益 +20%；重复打开降耗、Firefox 实机、C05/E02/BERRY208 统一集成仍待。

## 2.0.6

**[2.0.6 超级石验收](QA-2.0.6.md)** · 游戏 0.6.252，野生进度按连续有效未掉落，图鉴/路线/HUD/后台一致；安卓待复查。

## 2.0.5

**[2.0.5 地下配队复测](QA-2.0.5.md)** · UG204 重开。清理重复按钮，按最新野生计数判断是否需要交接。取消后再次配队会核对原队员。

## 2.0.4

**[2.0.4 地下四队验收](QA-2.0.4.md)** · UG204 传说区域远距离闪光预约不再拦截地下编队。选队后逐队回读，派出仍需单独确认。

## 2.0.3

**[2.0.3 地下路线验收](QA-2.0.3.md)** · UG201 重开。选择至尊晶洞后点击展开时再次读取目标，控件重建后仍可操作。

## 2.0.2

**[2.0.2 游戏城验收](QA-2.0.2.md)** · W02 重开。传说区域内远距离锁闪允许手动一键摇，接近入口停止，保留锁定。

## 2.0.1

**[2.0.1 稳定性修复与验收](QA-2.0.1.md)** · 修复 Firefox 连续读档停住、地下目标回跳、首领进度缺失和自动切图挡住手动刷石。保留原功能。已用桌面 Firefox 临时安装未签名 XPI 跑离线场景，安卓真机长时间挂机仍待验证。

以 2.0.0 的 17f0005 为基线。先做核心回归和 python src/verify-release.py --firefox。读档结果按只读对象处理。发布检查已加入实际安装 XPI 的离线回归。继续追踪安卓前后台、断网恢复和跨日，保留 QA01 的 32 套资料缺口和 125 任务的 30 秒限制。历史签名渠道未更新。

## 2.0.0 交接

**[2.0.0 运行控制与验收](QA-2.0.0.md)** · 读档、后台任务和游戏页操作统一处理中断。修复暂停后等待不结束、更新时漏加载挂机计算模块、游戏城第一把后停住等问题。旧版偏好、队列和存档格式沿用。

以 1.6.36 的 3ce6b95 为基线。新版发布后，先核对手机切前后台、换号、断网和跨日的实际表现。保留 QA01 的 32 套历史资料缺口及 125 个任务的 30 秒目标。未签名 Nightly 与正式签名渠道分开处理。发布后继续跟进完整回归和设备负载。

## 1.6.36 交接

**[1.6.36 稳定性修复与已知问题](QA-1.6.36.md)** · 合并 CORE20 第一阶段与 S169。统一读档恢复和自动操作互斥，减少重复配队，修复抢占后刷石恢复，挂机面板增加操作记录。

继续复查缺失测试资料、手机超时、断网与跨日恢复。上次开发草稿的禁止发布结论仅针对当时的全测要求，历史记录见 [第一阶段验收](QA-CORE20.md)。

## 1.6.35.1 交接

**[1.6.35.1 验收记录](QA-1.6.35.1.md)** · 首领选队同步超时后独立读档，重试保留选队意图。

**[1.6.35 验收记录](QA-1.6.35.md)** · 地下冷却到期复核与首领队列同步，闪光后恢复刷石，恢复队伍升级时间，补充家族图鉴角标。 安卓待实测。

**[1.6.33 验收记录](QA-1.6.33.md)** · MHUD01 重开。巨沼怪等野生掉落石的顶部进度条恢复本章最优循环预计场数和用时，保留省电显示。 安卓待实测。

**[1.6.32 验收记录](QA-1.6.32.md)** · SR27 修复自动重置菜单与当前章节不同步时无法切区的问题。按实际出发章确认到达，合并重复路线计算。 安卓待实测。

## 1.6.31 交接

[本轮验收](QA-1.6.31.md) · W31 待安卓实测。保留 1.6.30 刷石条和自动重置。

## 1.6.30 交接

[本轮验收](QA-1.6.30.md) · MHUD01 待安卓实测。保留 1.6.29 自动重置修复。

## 1.6.29 交接

[本轮验收](QA-1.6.29.md) · MHUD01、NIGHT29 待安卓实测。保留 1.6.28 自动重置修复。

## 1.6.28 交接

[本轮验收](QA-1.6.28.md) · W27 待安卓实测。保留 1.6.27 自动重置修复。

## 1.6.27 交接

[本轮验收](QA-1.6.27.md) · SR27、M03 待安卓实测。W27 土狼犬预测另查。

## 1.6.26 交接

[本轮验收](QA-1.6.26.md) · MHUD01 需安卓核对黑鲁加切原始徽章火焰鸡及队列切换。其余未结项继续跟踪。

## 1.6.25 交接

先读 [逐项登记](REQUESTS.md) 和 [本轮验收](QA-1.6.25.md)。每条连续反馈分别登记。下一步核对安卓手动转图、同章接管、天气变化和打开个体详情。未实测项目沿用下表。

| 编号 | 状态 | 下一步 |
|---|---|---|
| M03 / M24 | 待实战 | 森林→蓝色徽章，丰缘 104 雨天巨沼怪石，切章后检查是否有真实野生格。 |
| P24 / UI24 | 待实战 | 19 页和详情口味通过模拟。实机检查字号、常亮提示和连续写档。 |
| U02 | 待实战 | 补测剩两次与水淹理论队站位。仍需实机派遣回执。 |
| QA01 / QA02 | 待复查 | 旧测试输入与接口需逐项恢复。发布检查阻止删除登记。 |

## 1.6.24 未结项

接手先查 [需求清单](REQUIREMENTS.md) 和最新验收，再补尚未登记的反馈。每轮新需求追加，不覆盖旧问题。完成项标注测试或版本，缺实机证据的保留在表里。下表是本轮核对到的重点，历史清单其他条目继续有效。

| 编号 | 状态 | 复现与下一步 |
|---|---|---|
| ULOOP01 | 模拟通过 | 双循环点名取消，待安卓实测章节与重置并行。 |
| C05 | 已验证模型/待实战 | 真实存档开关策略造成约20层差距；0.6.252竞技场类别随机序列偏差已校准，同种子19趟层数一致。原有195层续打与新阵容重打分离，200层并非保证；见 QA-C05-real.md。 |
| C08 | 待实战 | 普通、异色与对应特殊形态按入塔规则判重。1.6.23 单练与合练校验入塔、参战和增层。继续对照实际宝石与经验成本，当前只在已试候选内比较。 |
| W02 / W03 | 待实战 | 天气、昼夜、替补、同图和跨图接管，覆盖手动最优组合与轮班。1.6.21 已测交接，手机熄屏和恢复仍待复查。 |
| M03 / A03 | 待实战 | 1.6.20 已测本章、跨章重置与抵达确认。复查省电模式和团战返程是否恢复原目标。 |
| U02 / U04 | 待实战 | 地下第二轮剩两次、第二队水淹、无回执不得重复派遣。继续比对实战层数和预测误差。 |
| E01 | 待核实 | 1.6.22 已测刺刺耳后三次形态和闪光。需按真实蛋序、亲本、奖励插入与已记录颜色复查落空案例。 |
| C08 / 工厂 | 待核实 | 七日预告与培养联动，区分官方排期和本地推演。没有可靠日期来源不能当作已确认。 |
| F03 | 持续测量 | 安卓常驻负载、空闲、切页、长时间挂机、跨时段与再进入。模拟耗时不能代替手机耗电。 |
| QA01 | 待复查 | 喂糖线回归已补无隐私的模拟输入，全量历史套件仍待复查。Firefox 手机签名与安装另行验证。 |


0.4.38（2026-12-13）：游戏图鉴详情显示缺失进化石、条件、进度和预测。野生击败、拾取判定、团体战胜场分别读 `mega.n/q/r`；已使用的石头也算获得。胡地进化石以当前游戏 `Dl=3300` 为准，覆盖旧静态说明。保留 0.4.37 Nightly 自动更新。

发布：先同步最新 main 和两套运行文件，不要手改版本。按 `scripts/README.md` 执行 `scripts/release.ps1 -Version <新版本> -SavePath <只读存档路径>`，检查双包并人工提交后，单独使用 `-Push` 普通推送。勿提交存档或游戏原始源码。

0.4.36（2026-12-13）：智能绿线各阶比 0.4.35 提前 1 级。库存充足时为 95/88/82/76/70/64，不足时为 96/89/83/77/71/65。配方和库存分配不变。

整理时间：2026-12-12 11:45 北京时间。
用户在 2026-12-12 11:35 北京时间要求：「把所有东西都留在 github 里，回头你没额度了我让其他模型继续交接」。
这份文档的目标是：后续任何模型只看本仓库（goupenguin/pokecatch-planner）就能立刻接手，不丢上下文、规则和需求。

---

## 0. 先读这里：仓库结构与源码在哪

| 仓库路径 | 内容 | 说明 |
|---|---|---|
| HANDOVER.md | 本交接文档 | 接手第一步先读完 |
| chrome/ | 已发布版本的完整扩展源码（解压版 Chrome 扩展） | 当前是已发布的 0.4.13。0.4.14 发布后会由发布流程更新这里 |
| src/ | 开发中的最新源码快照（含测试脚本 *.cjs） | 来自 Windows 开发机的 work-042，快照时 manifest 版本号是 0.4.14（尚未发布）。见 src/SNAPSHOT.md |
| src/tests-and-tools/ | 开发机上的测试、对比、打包脚本副本 | 只读参考；里面的路径按 Windows 开发目录写，换机器要改路径 |
| pcplanner-chrome.zip | 电脑 Chrome 安装包 | 不要改动，除非发布新版本 |
| pcplanner-firefox-android-nightly.xpi | 安卓火狐 Nightly 未签名安装包 | 不要改动，除非发布新版本 |
| version.json | 当前发布版本号和 Chrome 包 sha256 | 自动更新脚本会读它 |
| README.md、updates.json、firefox/、pcplanner-firefox-android.xpi | 旧说明和已签名的旧安卓火狐包 | 桌面火狐和签名包都不再维护，保留即可，不要删 |

注意：chrome/ 里的 manifest.json 是 Chrome 用的 MV3 清单；开发目录 work-042（即本仓库 src/）里的 manifest.json 是火狐 MV2 清单，打包脚本会据此生成两个包。

本仓库不包含、也绝不能包含：用户真实存档 save-real.json、游戏原始源码 src-live/app.js 和 zh.js、任何密钥或 token。

---

## 1. 项目简介与线上安装包

Poke'Catch 规划器是给网页游戏 Poke'Catch（https://pokecatch-online.app/）用的浏览器扩展。它只读取玩家自己浏览器里的游戏存档，给出地下通道、首领、练级升阶、超级石、野生异色、图鉴等规划。只读：不点游戏按钮（自动重置和用户主动锁定的野生异色锁定除外，且沿用既有做法），不写存档，不读登录信息。

只维护两个包：
- 安卓火狐 Nightly（测试版，允许未签名扩展）：pcplanner-firefox-android-nightly.xpi
- 电脑 Chrome：pcplanner-chrome.zip

桌面火狐不再维护，汇报时也不要提。安卓端使用 Firefox Nightly，所以每一版都必须同时出未签名的 Nightly xpi，不要等 Mozilla AMO 签名。

直装链接：
- 安卓火狐 Nightly：https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-firefox-android-nightly.xpi
- 电脑 Chrome：https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip

给用户交付安卓火狐版本时，一定要直接给上面的安装链接，不能只发附件。

---

## 2. Windows 本地开发与发布环境

机器：<LOCAL_DEV_MACHINE>（Windows）。

根目录：<LOCAL_WORKSPACE>\pokecatch-handoff\v042\

| 本地路径（相对 v042） | 用途 |
|---|---|
| work-042\ | 当前开发源码。所有修改都在这里做 |
| work-042-before-0413\、work-042-before-0414\ 等 | 各轮改动前的备份，用来做前后对照 |
| work-042-carry\ | 巨人洞窟一拖五重写的独立工作副本（11:37 建立），完成后要合并回 work-042 |
| pub-repo\ | 发布仓库的本地克隆，对应 GitHub goupenguin/pokecatch-planner，分支 main |
| src-live\app.js、src-live\zh.js | 游戏实时源码和中文包。所有机制以这里为准，绝不能靠猜 |
| save\save-real.json | 用户真实存档，只读测试用。绝对不可修改，绝对不可提交到 GitHub |
| package-042.py | 打包脚本：从 work-042 生成 out\pcplanner-firefox-android-nightly.xpi 和 out\pcplanner-chrome.zip，并做完整性检查 |
| out\ | 打包输出 |
| TASK.md、OVERNIGHT_RESULT.md、WAVE*_RESULT.md、*-*.md | 历史任务说明和各轮结果 |
| 上一级目录 <LOCAL_WORKSPACE>\pokecatch-handoff\交接说明.md | 2026-12-11 起的旧交接说明（0.2.9.18 到 0.3.0 时期），历史需求可参考 |

### 打包与发布步骤
1. 在 work-042 改代码，把 manifest.json 的 version 改成新版本号。
2. 对 work-042 下所有 .js 跑 node --check，必须 0 报错。
3. 用真实存档（只读）跑相关回归和前后对照测试。
4. 运行 python package-042.py，确认两个包 CRC 通过、文件清单一致。
5. 把 out\ 里的两个包复制到 pub-repo\ 根目录；把 work-042 的扩展文件（不含 *.cjs 测试）同步到 pub-repo\chrome\，chrome\manifest.json 保持 MV3 格式只改版本号；更新 pub-repo\version.json（版本号和 Chrome 包 sha256）。
6. 在 pub-repo 里先 git pull --rebase origin main，再提交并推送到 main。

### 发布策略（用户 2026-12-12 改的）
- 只要一轮有真实、已验证的改进，通过 node --check 和打包完整性检查，并且不破坏现有正常功能，就立刻推到 GitHub main，让用户马上用上，下一轮再继续变好。不要等到所有剩余门禁都通过才发。
- 但也不要为很小的零碎改动频繁发版，能合并的就合并成一版。
- 每一轮除了本轮功能，还必须同时研究算法优化和性能优化。
- 性能目标：把 CPU / 主线程占用降到原来的 5%–10%（快 10 到 20 倍），准确度和实时功能零损失，并且要用真实存档做诚实的前后基准对比，不能只改一两处就说达标。到目前为止各轮只证明了局部 worker 或局部任务的节省，还没有证明整体达到 5%–10%。
- 手机和电脑用两套性能档：手机更温和，电脑后台更快，自动识别设备；两档给出的推荐结论必须完全一致。

### 协作注意
- 可能有多个任务同时改 work-042 或往 pub-repo 推送。操作 pub-repo 前先看 git status、git log -n 5，以及 .git 下有没有 index.lock 等锁文件；推送前先 git pull --rebase origin main。
- 绝不能覆盖或回滚别人刚推上去的安装包和改动。

---

## 3. 用户硬性偏好与 UI / 计算红线

设备与界面：
- 用户在 vivo X300 窄屏手机和 Xiaomi 18 Fold 上用安卓火狐 Nightly，朋友在电脑 Chrome 上用。
- 每次发布都要优先照顾窄屏手机：悬浮条尽量是小胶囊，标签栏要细，静态说明文字默认折叠，面板紧凑，绝不能挡住游戏画面。

显示与计算规则：
- 地点一律写「地区 + 该地区第几章 + 徽章名」，例如「合众第18章『巨人洞窟』」。不写道路编号，不写全游戏连续章节号。
- 所有时间、耗时、预计完成时间，一律按一个完整循环周期计算，包括前后切换、菜单、重置和重新进入，不能只算战斗本身的时长。
- 所有时间统一用北京时间。
- 界面上不用内部编号。
- 自动防息屏（屏幕常亮）保留，不加开关。
- 所有配队和模拟，都必须先核对 src-live/app.js 里的真实队伍人数、规则和机制，不能靠猜。已知规则：莱希拉姆不能和焰白酋雷姆同队，捷克罗姆不能和暗黑酋雷姆同队；同一物种只能上一只（形态规则按源码 FORMS.single）；一队最多一只超级进化；普通和异色一般可以同队，除非源码另有规定。
- 推荐的宝可梦如果当前不可用（例如正在地下通道或糖果工厂），要自动从盒子里选当前可用的最佳替代补位，用粉色边框标出，并给出替补队伍的胜率和估算，同时用小字注明理想宝可梦什么时候回来，不能留空位。
- 打首领（精英、传说、超级团体战、宝可方块首领等）时，要醒目显示当前队伍的模拟胜率和实时统计：尝试次数、实际胜率、完整循环时长、掉落或捕获概率、预计还需次数和预计时间。
- 「练级·升阶：先培养谁」不能只比较现有盒子里的宝可梦加 100 级或加 1 阶，必须和游戏真正的理论终极队比较（包括未拥有的宝可梦、异色传说及其抓捕地点、升到 5 阶和 100 级、吃糖、缺的超级石和宝可方块），并列出到达终极最优的具体下一步。
- 主线没打完时（包括以后的第七世代），「战斗」里「主线通关」要排第一，并显示当前关卡胜率模拟、最佳换人、准确升级目标、抓捕地点和中文攻略；底部悬浮条只显示主线信息，隐藏收集、异色、超级石等内容。
- 地下通道和对战塔的模拟与最优配队都要从第 1 层起跑，不能写死从第 100 层开始，目标是整体数学期望最高，并显示在线、关闭动画时的预计耗时。
- 插件只读存档，绝不覆盖或改写游戏存档。
- 绝不把真实存档、种子、登录信息、cookie、口令或 token 放进公开仓库、安装包或日志。

和用户沟通的规范：
- 用自然的中文完整句子，不加粗，不用电报体，不堆开发黑话。
- 正式汇报分段，可以用表情和分隔符让内容更有条理。
- 后台任务被中断时，不要把英文原句丢给用户。

---

## 4. 当前已发布版本与已上线功能

截至 2026-12-12 11:45 北京时间，GitHub main 最新提交是 e64ecc8（2026-12-12 11:23 北京时间），版本 0.4.13。0.4.14 正在开发，还没有推送。

发布历史（北京时间）：
- 0.4.1（00:58）：糖果工厂最佳 6 只、宝可方块首领最佳 10 只的选人覆盖层和悬浮条提醒。
- 0.4.2（02:41）：规划器和可用队伍替补推荐。
- 0.4.3（10:10）：存档解析移到后台 worker、野生和刷钱掉落缓存、自动屏幕常亮、主线入口、队伍去重修正。
- 0.4.8（10:41）：修复 Chrome 跨域启动存档和刷钱 worker 报错，以及 glue.js 的 get 引用错误。
- 0.4.9（10:58）：游戏暂停时也能打开规划器（打开时自动恢复），暂停按钮文字同步。
- 0.4.10（11:00）：主线通关入口和进度显示（胜率模拟尚未完成），十章超级团体战首领数据。
- 0.4.11（11:00）：地下通道和糖果工厂倒计时、培育屋满级倒计时。提交说明里写了「对战塔第 1 层模拟」，但源码里只有识别当前在对战塔的状态字段，没有对战塔模拟，按未完成对待。
- 0.4.12（11:03）：练级终极最优参考、传说捕获记录和可选云上传、手机电脑结论一致化、性能基准。
- 0.4.13（11:23）：修复 SNAP 未定义导致的标签页崩溃；悬浮条和规划按钮始终能打开；传说和世界首领实时统计；首领和团体战进度条；省电时选人提示；省电开关。

已上线功能大致包括：六组标签（总览、战斗、养成、超级石、野生异色、图鉴），战斗组里有主线通关、首领、团体战、宝可方块、糖果工厂、地下通道；养成组里有练级·升阶、巨人洞窟一拖五、口味糖、刷钱糖、培育屋。另外有自动重置、超级石进度和条件警告、野生异色预告、异色锁定引导、传说捕获统计、三态悬浮条、自动屏幕常亮等。

---

## 5. 正在进行中的专项与最新高优需求

### 5.1 【进行中 / 0.4.14】地下通道第 1～99 层怪物等级缩放修复
- 背景：用户发现地下通道预测层数偏差，例如水湾预测偏差约 59 层。
- 源码线索：游戏源码地下规则为 LV0:30、STEP:0.7，对手等级 levelOf(f)=min(100, round(30+(f-1)*0.7))，第 1 层 30 级，约第 101 层到 100 级。data/ug.json 的 rules 里同样有 LV0 和 STEP。旧版 calc.js 的 foeK 在 1～99 层按满级对手计算，低估了低层能打到的层数。
- 当前状态：work-042 的 calc.js 已加入 lvK(f)，低层按 (2L+5)/205 缩小对手强度；对比脚本 ug-0414-compare.cjs、ug-0414-weak.cjs。尚未验证和发布。
- 验收：从第 1 层起跑，六个区域的预测层数与游戏实际相符；100 层以上结果不变。

### 5.2 【进行中 / 0.4.14】超级石选错时间或天气的红色警告条
- 要求：大红警告条加上可以关闭的 × 按钮，并且约 8 秒后自动消失；切换石头或条件变化时再次出现。
- 当前状态：work-042 的 game.js 已加入 warnKeep、WARN_MS=8000 和 × 按钮及点击拦截。尚未验证和发布。

### 5.3 【进行中 / 0.4.14】规划器浮窗右上角按钮不好点
- 来源：2026-12-12 11:38 北京时间追加需求，已并入 0.4.14。
- 现象：浮窗右上角的关闭和缩小按钮在手机和桌面上都不好点。
- 要求：彻底修好点击响应，排查标题栏拖拽事件是否拦截了按钮点击、命中区域是否太小；改成 Mac 风格红、黄、绿三个圆点按钮：红点关闭，黄点缩小，绿点放大或还原；并通查其余界面交互。
- 源码位置：game.js 约第 196～212 行，标题栏 tb 上依次有「窗口 / 铺满切换」「— 收起」「✕ 关闭」按钮；拖拽在 drag() 里，pointerdown 时对整个标题栏 setPointerCapture 并 preventDefault，很可能吞掉按钮点击。独立标签页的关闭按钮是 planner.html 的 #closepanel。
- 验收：手机触摸和电脑鼠标都能一次点中三个圆点，拖动窗口不受影响。

### 5.4 【进行中 / 核对】传说和首领胜率模拟偏高
- 现象：用户打野生 100 级哲尔尼亚斯，规划器显示胜率 93%，实测 10 场只有约 40%～50%。队伍为凤王、骑士蜗牛、巨金怪、超级大钢蛇、阿尔宙斯（钢）、尼多后，雨天。
- 做法：在游戏真实战斗引擎里复现这套 6 只队伍，核对超级进化和天气倍率的影响，找出偏高原因。
- 验收：同一队伍的模拟胜率与实测接近，并说明原因。

### 5.5 【已核对 / 待修】其余所有模拟逐项对照游戏源码的结果
2026-12-12 全面核对已完成，结果如下：

待修：
1. 培育屋 / 刺刺耳皮丘（确认有错误）：蛋序和异色概率与源码一致，但耗时在 app.js 里除以了孵蛋器数量，4 个孵蛋器时短了 4 倍。源码实际是每 240 分钟总共下 1 颗蛋，而且槽满时暂停下蛋。位置：app.js 约第 1239 行，slots=Math.max(1,SNAP.incubators||1)，rounds=Math.ceil(n/slots)，hours=rounds*4。修法：改成 hours = n * 4，并注明槽满会暂停下蛋。
2. 糖果工厂 cf.js（近似偏差）：曲线、升阶、对手池、6 人队、每 5 层回血与源码一致；但只模拟了固定顺序的 1 对 1，没有模拟自动换人重排和 30% 的 2 对 2 双打，靠旧实测系数 CAL = 93/82（cf.js 约第 23 行）校准；另外 evtworker.js 默认 maxDex=721，没有按已通关地区读取。
3. 练级与属性（小偏差）：异色图鉴加成和升阶 1.15 的 r 次方一致；但 xp.json 固定按卡洛斯 / 合众 / 神奥的 1.35 倍经验计算，关都（1.0 倍）和城都、丰缘（1.25 倍）会偏长；对战塔、活动、精英战给 0 经验，计算主线最佳练级地图时要排除这些。
4. 传说捕获率（小缺口）：团体战和游走传说在悬浮条里漏乘了捕获树果倍率。

已确认准确：
5. 宝可方块首领 bloc.js（基本完全一致）：10 人队、口味、技能、伤害与源码一致，小数口味等级误差小于 0.04%。
6. 野生异色 / 超级石 / 团体战掉落（一致）：随机数流、概率、昼夜、15 场拾取、团体战掉石一致。
7. 传说 / 世界首领捕获率（基本一致）：传说区、世界首领、异色精英、150 抽保底一致。

### 5.6 【进行中 / 重写】「巨人洞窟一拖五」页彻底重写
- 来源：用户 2026-12-12 11:35 北京时间：「这里我要的是全部宝可梦里哪种车头带的最快 其他不管 也不管被带的5的情况 重写」。
- 要求：这一页只回答一件事，在全部宝可梦里（包括未拥有、异色、超级进化），谁当车头（领队）在巨人洞窟带得最快。按完整循环周期计算。未拥有的要标出「地区 + 章节 + 徽章」抓捕地点。完全不管被带的那 5 只，去掉被带者的卡片，以及黄糖线、红糖线和拍档的说明。
- 源码位置：app.js 的 giantPage()（约第 704～716 行），calc.js 约第 283 行附近的巨人洞窟模拟速度，giant.js 的实测采样。地点为合众第18章「巨人洞窟」。
- 工作副本：work-042-carry。

### 5.7 【高优待做】「练级·升阶 / 满培养参考队」重写
- 来源：用户 2026-12-12 11:37 北京时间：「下面这里可能更强你告诉我我怎么更强啊 我要全网最强的每天10次地下出东西最多的最优解。然后你开个开关，里面要把mega裂空座这种没有的去掉，一共两个模式，一个是数据库里有的全部，一个是能得到的里面的全部，好让我去围绕这个提升」。
- 要求：
  - 以「每天 10 次地下通道的总产出最多」为目标，算出全网最强的终极阵容。
  - 直接列出怎么一步步变强：缺哪只、去哪里抓（地区 + 章节 + 徽章）、升阶、练级、吃糖的顺序。不能再只写「捕捉和多步培养组合仍可能更强」。
  - 加一个双模式开关：默认「游戏当前能得到的全部宝可梦」，按源码去掉超级烈空坐等目前无法获得的形态；另一档「数据库里有的全部宝可梦」。
- 源码位置：app.js 的 theoUgPlan()（约第 514 行）、theoUgSection()（约第 530 行）、trainingTheory()（约第 633 行）和满培养参考队（约第 635～664 行）。现在页面上仍有「捕捉和多步培养组合仍可能更强」「搜索有候选筛选和时间限制，不能证明全局最优」这类说法。
- 验收：两个模式都能给出具体阵容和逐步培养清单，默认模式里不出现当前无法获得的形态。

### 5.8 【其余待补清项】
1. 对战塔：从第 1 层起跑的模拟、最优配队和耗时估算，尚未实现。
2. 主线通关增强：计算当前队伍升级效率最高的地图（用地区 + 章节 + 徽章名和完整循环计时），并估计练到能打过下一关所需等级大约要多久。当前主线页（app.js 的 storyPage()，约第 1464 行）仍写着「主线战斗模拟尚未完成，暂不能计算」。
3. 野生异色自动锁定：需要在真实游戏里验证自动切图和卡步数。
4. 培育屋：左侧 4 只的满级倒计时，要包含家族外部加成；同时修 5.5 第 1 条的孵蛋耗时错误。
5. 糖果工厂：各属性培养的吃糖收益，以及耗时和产出预测。
6. 悬浮条练级黄糖线 / 红糖线：在时间旁标出对应等级，计算时剔除吃糖得到的经验。

### 5.9 版本顺序
用户此前定过紧急顺序：先完成 0.4.1，之后一版加主线通关，再之后一版加异色锁定。这三项对应的功能都已部分上线，但仍有 5.8 中列出的缺口。现在最新的高优需求以 5.1～5.7 为准。

---

## 6. 安全红线
- 不修改 save\save-real.json。
- 不把真实存档、游戏源码、密钥、token、账号密码提交到公开仓库。
- 推送前检查 git status，确认没有误加入存档或密钥文件。

### C05 · 对战塔续算交接（候选）
用户在异色团体战中点击续算失败，复现旧 checkpoint184 仅接受 adv.tower 且楼层匹配。仍有本周 tower.run 时，其他活动单独隔离，按暂停塔记录从该层重新挑战，不复用团战战斗；活动塔保留真实回合。断线、冲突、无记录、过期或异常战况分别提示。共享引擎但每趟新存档副本及随机流，已做同种子22趟旧版对照。195层实际成绩与177层预测差距未校准；需要最新版官方战斗规则、当时和当前存档及逐层战绩，保持只读。候选分支基线 main 2.0.7，待和 BERRY208 等统一发布。

C05追加：已用0.6.252只读参考核对规则，补34形态技能和妖精阿尔宙斯，加入实战每十层损耗/最高样本/未校准提示、普通模拟复用引擎。两轮16/16核心，普通重打CPU下降35.3%。旧模型与当前参考合成存档中位均184，195实际记录和当前阵容未取得，禁止以人为补偿替代校准。合并者需要复查C05代码、两平台包及真实存档。

## E02 候选交接
培养屋紧凑 UI、原生四蛋槽角标及按需加载；独立 side/E02-compact-pension，待统一合并、同步 src/chrome 与双端正式包。核心蛋序规则不变，不写存档；测试脚本见 QA-E02.md，安卓真机和完整发布验收待核。公开仓库不包含官方游戏源码。
### B01 · Android 自动备份候选
Firefox Android identity 弹窗仍有兼容问题（Mozilla 1986765）。候选以用户自有 Apps Script 签名入口实现，不增加轮询。代码不含实际目录、账号、密钥。需本人 Google 授权、部署同意及手机配对；禁止未经授权启用公开可达的脚本。参考 docs/drive-auto/README.md，候选不表示已上线。

### v4.0.1 最终 14 项全量实测验收通过并正式发布（2026-12-23 15:20 Asia/Shanghai）
- **控制台 0 error**：彻底消除扩展加载内联脚本 CSP 报错（content/bootstrap.js 改用 document.documentElement.dataset.pcpBridge，移除内联 <script>）；Chrome 扩展与油猴两端 console.error / pageerror 均为 0。
- **14 项逐项 PASS**：
  1. 闪光狙击：267/267 路线与 3.1.3 对拍 0 偏差 + 全自动/默认双模式与异色去重通过。
  2. 培养指南 5 模式：异色普通完全拆成两只同榜排、每页前 10、合练跨档判定、口味映射（atk辣/spa涩/spd苦/def酸/spe甜）、初筛剪枝均通过。
  3. 彩虹方块口味预推算（fixedRoll taste）：面板卡片 + 原生口味弹窗 #modal-root.open 实测渲染精确步数与后续升降序列。
  4. 未来 7 天预报 + 对战塔多周预报 + 提前培养建议通过。
  5. 毕业最优解 3 标签合一（地下/能量方块/糖果工厂）+ 好友借出宝可梦计入地下与团战通过。
  6. 7 个旧功能页（超级石 42 块网格、刺刺耳皮丘、巨人洞窟一拖五、联盟精英、主线通关、挂机收益、游戏城预算）全真实 JSON 渲染，修复 legends.slice 字典兼容，0 个 0/0；100% 完成项自动折叠进「已完成」。
  7. NPC 未来上架交换预报与全局原生小图标通过。
  8. 原生菜单与外壳（原生好友不动、悬浮条独立开关在「高科技」上方、直达经典原版、红黄蓝窗控/缩放/平板手机自适应）通过。
  9. 队伍页横向绿线卡（排除 1 号位车头，5 位乘客完整展示）+ 喂糖/战斗包旁绿线提示通过。
  10. 进战自动切队 + #evt-pick/#evt-pc 粉绿框（实测 2 绿 1 粉 + 自动点缺位）+ 关窗零残留通过。
  11. 首领/团战页底栏（bottom: 58px 避让 #tabs，切走立即 display:none）通过。
  12. 游戏城：自动老虎机连续摇多把 + 全自动推币机循环通过；旧 8 小时全自动挂机已彻底移除；预算/收益卡无遮挡。
  13. 自动同步（pcpSync 白名单/脱敏/30 分钟定时/设置页开关与手动按钮）+ 15 分钟闲置后台重算调度（短阈值实测跑完 4 项深算、写入本地缓存、pointerdown 立即让步）通过。
  14. 三端产物（Chrome MV3 zip / Firefox Android 标准 MV2 xpi / 油猴 user.js 含 @updateURL/@downloadURL）与 1280×800 / 820×1180 / 390×844 三尺寸截图核验全通过。


## 2026-12-23 15:55 Asia/Shanghai — 底版切换与版本标签（选定回到 3.0.15）

### Git 标签（已推送，不改动安装包）
| 标签 | Commit | 含义 |
|------|--------|------|
| `v3.0.15` | `bf34d82` | **接手前稳定底版**；本轮及后续修改以此为起点 |
| `v3.1.3` | `2edfcfb` | 接手后版本；含糖厂等改进，但 `hitech319` 新壳弄坏过界面，**禁止整包照搬** |
| `v4.0.1` | `688ff71` | 第 4 版重写发布；算法可参考，界面壳不作底 |

### 工作约定
1. **以 3.0.15 为底继续修**，不要再以第 4 版重写代码为底，也不要把第 4 版界面壳搬回来。
2. 本地未发布的 4.0.2 草稿保留在 `/workspace/qa/v4-ext`，只作对照，不作为修改起点。
3. 本轮修改稿目录：`/workspace/qa/v3015-work`（从 `/tmp/cmp313/v3015/chrome` 复制）。
4. 对照清单：`/workspace/qa/v3015-work/BASELINE-COMPARE.md`。
5. **安装包暂不推 `origin/main`**；发布时版本号须 **> 4.0.1**，文件名保持 `pcplanner-chrome.zip` / `pcplanner-firefox-android-nightly.xpi` / `pcplanner.user.js`，并同步 `version.json` / `firefox-version.json` / `updates.json`。
6. 从 3.1.3 只允许带回确认好用且不破坏旧壳的改动（例如糖厂低负载拆分相关逻辑）；**禁止**整包带回 `hitech319.js`。
7. 已在 3.0.15 修改稿落地：`pcpSync` 默认开启（`on !== false`）+ `periodInMinutes: 30`（`sync.js` / `glue.js` / `app.js`）。

以后 GPT/Codex 接手：先 `git checkout v3.0.15`，再看 `BASELINE-COMPARE.md` 与本段，**不要**从 `v4.0.1` 树继续改壳。
