# 4.0.55 · VX477（官方 v0.6.32 数据同步）

基线 c5bfd39（4.0.54）。官网 v0.6.32，公开包 app.a209244c0e.js（发布日期 2026-12-24）。核心战斗、掉落、地下、团体战、糖果工厂、宝可方块、对战塔公式与随机序列（fixedRoll / Math.random）均未改动。

## 改动与兼容适配

- 新增特殊宝可梦 90125「圣诞皮卡丘」（Pikachu de Noël，base: 25，电/冰双属性，noShiny: true，种族值 45/60/50/70/60/95 总和 380）及 15 项等级招式表；同步编译 `moves.json`、`bloc.json`、`species.json`、`dex.json`、`obtainable.json`、`rewards.json`、`wbstats.json`、`wild.json`、`market221.json`、`whole403.json`、`shortlist403.json`、`skills.json` 与四套内置引擎，`chrome/data` 与 `src/data` 共用 27 份数据文件逐字节一致。
- 同步圣诞日历 `NOEL.UPTO = 25` 与第 25 天圣诞礼物 `{ k: "poke", id: 90125, level: 30 }`（30 级非异色圣诞皮卡丘，归属关都）；形态图鉴兼容 90125 仅普通色状态，不误列缺异色。
- `news-zh.json` 顶部补充 0.6.32 中文更新说明。未改动界面布局与悬浮条。

## 校验与回归

- `combat432.test.cjs` 核验 910 种形态、212,563 个学招节点、35,087 个禁招场景与 9,664 场方块调用，三套引擎形态招式完全一致。
- `data445.test.cjs`、`graduate403.test.cjs`（910 形态 / 810 双色合法对）、`menu445.test.cjs`、`menu445.ui.cjs`（Chromium 与 Firefox × 390/820/1280 三尺寸）及 4.0.53 / 4.0.54 离线专项回归通过。
- `qa-core441.cjs` 核心 36 项回归 36/36 通过。`verify-release.cjs --require-pin` 校验三端产物与固定地址一致。安卓实体设备与 Firefox 正式签名未测。
