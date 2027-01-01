# SHOP886 · 逐项勾选生效、保留/清空分离与全经验糖保护

2027-01-02 北京时间。主线基线 `4d03cc86`（6.5.102），复现提交 `52489ce5`，本地实现基于独立工作树 `side/SHOP886-opt-in`。固定离线官方客户端 0.6.41（`8d943327fc`），全部验证均使用离线合成存档。

## 改动范围

- `chrome/core.js`：`pushItemEconomy570` 将所有 `exp-candy-*`（含 S/M/XL/特大及未来新规格）统一按 `training` 处理、`sellMoney: 0`、`coinEq: 0`，保留 `SELL_PRICE570` 官方单价表与神奇糖果 5,000 ₽。
- `chrome/game.js`：
  - 原生出售页 `#screen-shop .sh-sell[data-id^="exp-candy-"]` 全部锁定并拦截出售点击与回车，购买和详情喂糖保持不变。
  - 商店卡片移除「全卖」开关与留 0 卖光，改为每件商品先勾选「生效」，再选「保留（正整数）」或「清空」；取消勾选后重勾恢复「保留」模式并保留原正整数；支持单选框键盘方向键切换。
  - 新增按账号隔离的 v2 规则校验（`shopKey886` / `currentRules886` / `keep886` / `autoRules886` / `autoQty886`）：旧分类规则、旧版 v1 逐项规则、旧全卖及含 `all` 字段的数据默认停用且加载时不改写存储，保留原正整数；存储写入失败立即暂停该账号出售（`blockedSales886`）。
  - 统一 `cycle166`、`shop224`、`pending224` 与 `eligibleSales486` 的授权入口，禁止未勾选或旧规则绕过自动出售；`cycle166` 出售回执改按 `w.before - w.qty` 与到账增加核对，避免保留数高于基线库存时误判；`eligibleSales486` 按已授权且可售的历史掉落计算单球回款估值，不受已清空背包影响。
- 直接相关测试：`tests/shop760-native.ui.cjs`、`tests/sellqa505.test.cjs`、`tests/pachi486.test.cjs`、`tests/vx635-shop.ui.cjs`、`tests/vx635-target.test.cjs`、`tests/vx636-native-shop.ui.cjs`。

## 同输入验证与性能对照

- 语法与格式：`node --check` 全部改动文件通过，`git diff --check` 无告警。
- 单元测试与 0.6.41 官方机制（纯 Node，离线合成）：
  - `tests/vx635-target.test.cjs`：通过（`exp-candy-s/m/xl/big/future` 的 `pushItemEconomy570` 与 `farmSale160` 均为 0，`rare-candy` 为 5,000，`fire-stone` 为 25,000）。
  - `tests/vx635-sync.test.cjs`：通过。
  - `tests/vx636-receipt.test.cjs`：通过。
  - `tests/sellqa505.test.cjs`：7/7 通过（覆盖 5 类经验糖保护、无授权/旧规则/错账号拦截、`keep > stock` 与 `clear` 精确回执、推币机 `value` 模式不因经验糖偏移、`eligibleSales486`/`rate217`/`slotDetails424` 估值与 `farm150` 一致性）。
  - `tests/pachi486.test.cjs`：9/9 通过（含 XL/特大糖计入留糖、不计入可售与 `cycle166` 排空路径）。
  - `tests/cycle484.test.cjs`：17 项循环中断 + 8 项托管回执全部通过。
  - `tests/vx570-overhaul.test.cjs`：7/7 通过（正常优先级 50x 缓存汇总 1.360ms；注：BelowNormal 后台批次中曾测得 4.67ms 触发 2ms 门槛，正常优先级复跑通过）。
  - `tests/qa-scope848.test.cjs`：通过。
  - `tests/ug736-mechanics.official.cjs`（0.6.41）：76 组区段与化石/收益校验通过。
- 独立临时无头 Playwright 回归（经 `qa_run.py` 单批串行包裹，Chromium 1260 / Firefox 1589）：
  - `tests/vx635-shop.ui.cjs`：Chromium（390/820/1280）与 Firefox（390）通过，5 类经验糖全部锁定、回车拦截，火之石出售与 S 糖购买正常。
  - `tests/vx636-native-shop.ui.cjs`：Chromium 与 Firefox（390，离线 0.6.41）通过，S/M 正常喂糖，S/M/XL/特大出售与回车全部拦截。
  - `tests/vx636-safety.ui.cjs`：Chromium 与 Firefox（390，离线 0.6.41）各 10/10 通过（含慢回执、取消、换宠、库存变化、换号、失焦、重建等）。
  - `tests/shop438.ui.cjs`：Chromium 与 Firefox 通过（2,688 组推币机换币估价与 150 次零重绘）。
  - `tests/perf756-wallet.ui.cjs`：Chromium 与 Firefox（390，1,544 只合成箱子）通过，钱包/同级经验/屏外改动均为 0 次评分调用。
  - `tests/vx635-target.ui.cjs`：Chromium（390）通过。
  - `tests/shop760-native.ui.cjs`：Chromium 与 Firefox 完整通过（各 24 项）：
    - 390×844、820×1180、1280×800 布局零遮挡、零横向溢出，12 次原生重绘后焦点保留、`shift: 0`、`changes: 0`。
    - 逐项 4 种 12 件到账 `+98,500 ₽`；全目录 58 项中 4 类经验糖锁定不动，逐项勾选清空的 54 种 133 件全部按原生回执完成，到账 `+6,255,500 ₽`，插件写入存档次数为 0。
    - 覆盖 7 类非法保留数、11 类 DOM 篡改、11 类异常回执不重试、中途手动停止（`midstop`：已确认第 1 项 6 件后停手，第 2 项不动）、中途换号（`midaccount`：已确认第 1 项 6 件后换号停手，第 2 项不动）、取消清空重挂载再勾恢复保留数、键盘方向键切单选、4 种旧规则迁移默认关闭、跨页改动、存储失败暂停与钱包千分位格式。
    - 同输入性能对照（同一 12 次 `berry-oran` 保留数编辑）：
      - 基线 `52489ce5`：Chromium / Firefox 均为 `catalogs: 12, reads: 288, controls: 12`（1 种 · 6 件 · +3,000 ₽）。
      - 本次候选：Chromium / Firefox 均为 `catalogs: 12, reads: 156, controls: 10`（1 种 · 6 件 · +3,000 ₽），DOM 读取降至基线 **54.2%**（-45.8%）；20 次重复存档通知商品布局读取为 **0**。

## 未测项与剩余风险

- 未读取真实玩家存档、未登录账号、未测实体安卓手机/平板及三端打包安装后实机行为。
- `tests/vx570-overhaul.test.cjs` 第 4 项的 `<2ms` 微基准在 BelowNormal 后台高负载下对调度抖动敏感，正常优先级复核为 1.360ms。
- 公共文档更新（`REQUESTS.md`、`REQUIREMENTS.md`、`HANDOVER.md` 等）、三端构建与发布按分工留待主窗统一处理。
