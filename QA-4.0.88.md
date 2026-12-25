# 4.0.88 · VX559 完整适配官方 0.6.33：传说与超级团战重调、专属招式与种族值、夜晚范围与借宠异色 sb、群战五连判石、雾莲果两小时团战、推币机可用宝石重抽、宝石打碎及传说 250 球保底

基线 `0b1c836`（代码基线 `5c34d2f` `4.0.87`，含资讯窗口 `0b1c836` 更新的 `news-zh.json`），开发分支 `side/VX559-v0633`。开工与发版前均已读取远端 `handoff/discord-intel:DISCORD-HANDOFF.md` 最新提交 `23d146c` 与 `main` 资讯提交 `0b1c836`，并核对远端全部分支与开放 PR（无其他进行中的 `[ready]` 分支）。全程以官方公开 `0.6.33` 构建 `app.109dfe8b29.js`（`boot.js` `BUILD="2c808b8f01"`）与官方中文更新日志 `notes/zh-Hans.json` 为真值源，使用本地合成存档与断网拦截浏览器验证，存档严格只读，未提交任何私人存档或临时构建副本。

## 89 · 宝可梦种族值、专属招式、习得表与传说/超级团战全面重调

- **种族值与专属招式加强（`chrome/data/{species,wbstats,moves,bloc,shortlist403}.json`、`src/data/{species,wbstats,moves,bloc}.json`、`chrome/{tower,candy,giant}-engine.js`、`src/engine/engine-core.js`）**：
  - 超级大嘴娃（`73031`）物攻 `105 → 147`（种族值总和 `522`，世界首领表 `[147, 55]`）；超级恰雷姆（`73081`）物攻 `100 → 140`（种族值总和 `550`，世界首领表 `[140, 80]`）。
  - 专属招式威力对齐：`oblivion-wing`（归天之翼）`150`；`thousand-arrows`（千箭齐发）、`thousand-waves`（千波激荡）、`lands-wrath`（大地神力）`110`；`core-enforcer`（核心惩罚者）、`diamond-storm`（钻石风暴）、`hyperspace-hole`（异次元洞）`130`；解放胡帕（`72001`）新增专属恶属性物理招式 `hyperspace-fury`（异次元猛攻，威力 `105`、命中 `88.18181818181819`）。
  - 达克莱伊（`491`）：66 级招式由 `hypnosis` 改为 `dark-void`（暗黑洞，恶属性睡眠状态率 `60%`，`ENG_SM[491]` 满威档同步在 69 级覆盖 `50 → 60`），字典补齐 `["dark-void", "暗黑洞"]`。
  - 8 只宝可梦习得表覆写（`De`）：波克基斯 `468`（40 级波导弹）、艾路雷朵 `475` 与超级艾路雷朵 `74751`（46 级劈瓦、50 级叶刃、54 级意念头锤）、巨钳蟹 `99`（52 级臂锤）、双弹瓦斯 `110`（55 级热风）、土台龟 `389`（70 级飞叶风暴、75 级木槌）、大剑鬼 `503`（75 级超级角击）、人造细胞卵 `579`（60 级预知未来、68 级臂锤）。重新运行 `scripts/combat-table432.cjs --write` 与 `scripts/precompute403.cjs` 同步全部 `910` 形态、`71370` 招式转换与 `311` 状态配置。
- **传说区域与超级团战重调（`chrome/calc.js`、`src/core/solvers/raid-boss.js`、`tests/bossdata441-audit.cjs`）**：
  - 同步卡洛斯传说 `717`（伊裴尔塔尔）、`718`（基格尔德）、`719`（蒂安希）、`720`（胡帕）、`72001`（解放胡帕）普通、精英 I–V 与异色倍率，将 `72001` 纳入 `ELITE_ADJ`（共 70 项）。
  - 同步全部超级团战 `71501..77191` 的体力/攻击倍率、天气与新增区域级天气属性伤害倍率表 `weatherDamage`（`wd`，如原始盖欧卡 `73821` 草系 `0.75×`、原始固拉多 `73831` 水系 `0.3×` 等）；`tests/bossdata441.test.cjs dist/public-0633-app.js` 离线全表逐项比对 `86` 组基础倍率、`71 × 6` 档位、`118` 项日常修正与 `8` 项天气配置零差异通过。

## 92、30 · 夜晚加成作用域收缩与借入异色图鉴加成 `mon.sb / 100`

- **夜晚加成（幽灵/恶 +10%）作用域修正与缓存去抖（`chrome/calc.js`、`chrome/core.js`、`chrome/compute.js`、`chrome/tower.js`、`chrome/candy-worker.js`、`chrome/giant-worker.js`、`chrome/tower-engine.js`、`chrome/candy-engine.js`、`chrome/giant-engine.js`、`src/engine/engine-core.js`）**：
  - 对齐 `0.6.33` 修复：夜晚幽灵/恶属性 `+10%` 伤害仅在**冒险模式**（含非精英野生游走传说）及 **7 个夜晚/满月传说区域**（`[484, 488, 491, 492, 644, 64801, 717]`）生效；对战塔、糖果工厂、地下通道与超级/每日团体战一律不再叠加夜晚加成。
  - 同步清理对战塔（`tower.js`）、地下阵容指纹（`ugRoster.stamp`、`compute.js`）、糖厂/巨人 Worker 与非游走首领/团战缓存中的 `bossNight` 昼夜失效键，跨昼夜切换不再触发上述四模式的无效重算。
- **好友借入异色保留主人异色图鉴加成 `mon.sb / 100`（`chrome/core.js`、`chrome/calc.js`、`chrome/compute.js`、`chrome/game.js`、`src/core/{save-slim,stats-candy,result-cache}.js`）**：
  - 借入异色个体（`borrowed / isLoan`）不再固定 `+10%`，改为按 `Number.isFinite(+m.sb) ? Math.min(20, Math.max(0, +m.sb)) / 100 : 0.1` 读取主人地区异色图鉴加成（最高 `+20%`，旧快照缺 `sb` 字段时兼容回退 `0.10`），出借快照、在线好友卡片（`cloudFriendSb559`）与队伍/地下缓存指纹全部纳入 `sb` 区分。

## 77、78、69、56 · 群战五连判石、雾莲果 2h 章节团战、推币可用宝石重抽、宝石打碎、传说 250 球保底与 `0.6.33` 自检

- **解锁卡洛斯后群战最多 5 次连续超级石判定（`chrome/core.js`、`chrome/save-worker.js`）**：
  - 对齐 `0.6.33` `Co = () => STORY.regionUnlocked("kalos", S.adv)`（`unlocked >= 84`）与 `Mega.drop(..., 5)`：解锁卡洛斯后在任意地区遇到非最终进化野生宝可梦（按官方 `EVOLUTIONS` 精确提取 284 个最终进化编号；小碎钻 `703` 为 100% 群战），触发 5 只群战（基础 `2.5%`，激活 `pomeg-berry` 榴石果翻倍至 `5%`），单场群战按顺序最多执行 5 次 `fixedRoll("gem:"+tag)` 首次掉石即停；群战仍只推进 1 个普通野生遭遇序号，不改变野生异色队列。`routeYield175`、`stoneBattles175`、`stoneRanks105` 与 `routes7` 全面同步。
- **雾莲果（`rowap-berry`）延长章节超级团体战至 2 小时（`chrome/core.js`、`chrome/game.js`、`chrome/app.js`）**：
  - 修正 `rowap-berry` 中文译名为「雾莲果」；当 `buffs.roam`（或 `roam.was`，遵守 `linkSide` 隔离）有效时段与章节超级团战原 1 小时整点窗口存在重叠时，开放窗口、洛托姆/团战天气（`stoneSky` / `wildSky` / `rotomWeatherAt`）、首领底栏与首页倒计时统一延长至下一整点（共 2 小时）。
- **推币机 `pushsky` 不可用宝石 4 参重抽与地下宝石打碎（`chrome/core.js`、`chrome/game.js`、`src/core/casino-slot-planner.js`）**：
  - 新增 `PCP.GEM_SHARDS559 = [5, 10, 20, 50]`、`PCP.ugGemShards559`（普通 5、少见 10、稀有 20、传说 50 碎片，至尊 `tier >= 4` 不可打碎返回 `0`）与 `PCP.ugGemUsable559`（如传说毒宝石 `poison:3` 仅在已拥有毒属性阿尔宙斯 `49307` 时可用）。
  - 推币机天降宝石抽到不可用宝石时，严格对齐官方 `CoinPusher3D` 用 `fixedRoll("pushsky", R, 4)` 在可用属性池中等权重新抽取，同步更新 `csPushSkyPick`、`prizePreview221` 与规划器预览。
- **传说捕获 250 球递增保底与 `0.6.33` 构建自检（`chrome/core.js`、`chrome/game.js`、`chrome/app.js`、`news-zh.json`）**：
  - 新增 `PCP.LEGEND_PITY559 = { FROM: 250, STEP: 0.001 }` 与 `PCP.legendCatch559`：对同一只合资格普通传说累计 250 球未捕获后（`legTries >= 250`，即第 251 球起），每球在乘 `buffMult("capture")` 前为基础捕获率增加 `(tries - 250 + 1) × 0.001`，并封顶于 `0.6 × mult`（世界首领阿尔宙斯 `493`、异色挑战、精英战、超级团体战与野生游走除外），接入原生传说页与规划器捕获率提示。
  - `AUDITED_BUNDLES558` 与 `auditClient558` 注册 `0.6.33`（`109dfe8b29` / `BUILD="2c808b8f01"`），保持地下确定性掉落与晶洞预览正常开启；同步更新 `news-zh.json` 中 `0.6.33` 插件影响说明。

## 验证记录与未测/待续项

- **新增与更新测试**：
  - 新增 `tests/v0633_559.test.cjs`（直接加载 `dist/public-0633-app.js` 对拍验证上述全部 8 项 `0.6.33` 改动：种族值/招式威力/暗黑洞/习得表、传说与超级团战倍率及 `weatherDamage`、夜晚四模式清零与缓存不变性、借宠 `sb/100`、群战 5 连判石与榴石果、雾莲果 2h 章节团战、推币机 `poison:3` 不可用宝石重抽与 `GEM_SHARDS`、传说 250 球保底边界及 `109dfe8b29` 自检识别，8/8 全过），并注册进 `scripts/qa-regressions519.cjs`。
  - 更新 `tests/bossdata441-audit.cjs`（覆盖 70 项 `ELITE_ADJ` 与 `weatherDamage` 离线审计）、`tests/forecast558.test.cjs`（新增 `0.6.33` 构建识别断言）与 `tests/moves440.test.cjs`（适配 `0.6.33` 原始盖欧卡 `73821` 削弱后的基准胜率差值断言）。
- **回归与多端界面实测**：
  - 静态表与引擎核验：`node tests/combat432.test.cjs`、`node tests/data445.test.cjs`、`node tests/bossdata441.test.cjs dist/public-0633-app.js`、`node tests/v0633_559.test.cjs`、`node tests/forecast558.test.cjs`、`node tests/gems445.test.cjs`、`node tests/raid417.test.cjs`、`node tests/drive496.test.cjs`、`node tests/boss518.test.cjs`、`node tests/ug472.test.cjs`、`node tests/weather445.test.cjs`、`node tests/today542.test.cjs` 全部通过。
  - **两轮核心回归套件** `node scripts/qa-core441.cjs`：第 1 轮 **`36/36` 通过**，第 2 轮 **`36/36` 通过**。
  - **双浏览器三视口界面套件** `node scripts/qa-ui443.cjs --jobs 4`（Chromium & Firefox，`390×844` / `820×1180` / `1280×800` 截图与遮挡/跳动校验）：**`20/20` 全部通过**；专项 UI 回归 `forecast558.ui.cjs`、`footer451.ui.cjs`、`tower418.ui.cjs`、`bossloan555.ui.cjs`、`push552.ui.cjs` 双端全部通过。
  - 发布包与索引校验：`node scripts/verify-release.cjs` 与 `python scripts/knowledge.py --check` 全部通过。
- **未测项与后续待办（诚实披露）**：
  - `0.6.33` 交换重平衡中的挂单前估时与离线 NPC 看板参数（`chrome/trade428.js` / `chrome/market221.js`：异色挂单上限 1 单、高需求异色最长 120 分钟与最新地区需求权重）本轮暂维持 `0.6.313` 口径以保持既有离线基准稳定，已在 `news-zh.json` 明确标注并留待专项对齐。
  - 安卓真机长挂耗电、触控手势与线上 `0.6.33` 服务端真实战斗/投球/借宠回执仍待实机验证。
- **正式包指纹（`4.0.88`）**：
  - `pcplanner-chrome.zip`：`52dfe1695a3bf57b0c10205dceb97d1cc97338054345c05e89ee315167ca36b1`
  - `pcplanner-firefox-android-nightly.xpi`：`2c2677742c4a249db4c3406eafd0a9f36a319dec956e3e6b417cef5e5fa70301`
  - `pcplanner.user.js`：`c5c0fc998f1ea8c330089e18e99cfa284825a35217484d7019a3668444392710`
