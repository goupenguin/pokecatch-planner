# QA · VX585（一键补车头不限满培养择优与 giant.js 流式减算）

- **编号**：VX585（回写工单 94）
- **基线**：`origin/main` `a9f4851`（`5.6.1`），远端资讯 `handoff/discord-intel` `4f78cab`
- **改动范围**：`chrome/giant.js`、`chrome/game.js`、`chrome/app.js`、`scripts/qa-regressions519.cjs`、`tests/vx585-lead503.test.cjs`、`tests/vx585-lead503.ui.cjs`

## 1. 功能改动
1. **放宽补车头「仅限 100 级 5 阶异色」硬门槛，改为在 23 只巨人洞窟车头榜内按当前真实战力择优**：
   - `PCGIANT.carry503(s, fruit)` 不再拒绝未满阶（如 3 阶焰白酋雷姆）、未满级或普通（非异色）成员，仅保留全部安全与可用守卫（车头榜 23 物种、`w==='box'`、非地下/糖厂/专区占用、非重复 UID 外出、非借宠/`f:`、非团战预留 `raidGuard106`、非保护成员、非后五位乘客、符合 `BOSSRULE.plain` 含超级进化限制、地区连接隔离、`story.unlocked>=83`）。
   - 预计算 `LV_FACTOR[1..100]`（含官网 1.06^(lv-100) 等级压制与 `(2L/5+2)/42`）、`RANK_FACTOR[0..5]`（1.15^r）、`BONUS_FACTOR[0..10]`（账号真实地区异色图鉴加成 0..20%）与实际口味加减（含讨厌主攻 -20%），相对 `giant-engine.js` 真实 1 拖 5 模拟 28 组对照 Spearman 秩相关 **0.9425**；当成员均为满培养异色且同条件时 100% 保持原 160 趟车头榜顺序。
   - 原生队伍页「补车头」（`mountCarry503`）提示文案同步更新，选到非满培养车头时明确显示当前等级/阶数/普通标记（如 `第 1 名 · 焰白酋雷姆（100级3阶） 已到首位 · 已收藏`），并同步接入规划器巨人洞窟「一拖五」`bestCarry585` 候选提示。

## 2. 实测与性能对照（同输入 480 怪箱子，交替 5 轮）
- `PCGIANT.carry503`（1000 次 × 5 轮）：`541.19 → 154.69 ms`（**28.6%，-71.4%**）
- `PCGIANT.fingerprint`（200 次 × 5 轮，流式 FNV-1a，**100% BIT-EXACT**）：`2888.22 → 2076.67 ms`（**71.9%，-28.1%**）
- 合计：`3429.41 → 2231.36 ms`（**65.1%，-34.9%**）
- 自动化验证：
  - `tests/vx585-lead503.test.cjs`：**7/7 PASS**（云烨 3 阶焰白酋雷姆/普通车头、满培养顺延、战力排序与平手回退、全部安全守卫、缺 `D.species` 冷启动、`fingerprint` 100% 逐比特一致、性能 ≥20% 减算）
  - `tests/lead503.ui.cjs`（Chromium 320/390 + Firefox 390）：**PASS**
  - `tests/vx585-lead503.ui.cjs`（Chromium 320/390 + Firefox 320/390）：**PASS**
  - `scripts/audit-official569.cjs`：**0 漂移**
  - `scripts/qa-core441.cjs`（两轮）：**36/36 × 2 PASS**
  - `scripts/qa-domain569.cjs`：**12 领域 27/27 PASS**

## 3. 未验证项
- 安卓 / iPad 真机实服点击「补车头」与长挂功耗未实测；Firefox Nightly 扩展包未做 AMO 官方签名。
