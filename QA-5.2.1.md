# 5.2.1 验证记录（VX576）

- 日期：2026-12-26
- 基线：`9bc4e90`（`5.2.0`）
- 资讯核对：`origin/handoff/discord-intel` = `6ec2df3`（无未适配新增确认项）
- 包校验：
  - `pcplanner-chrome.zip`：`3,945,355` bytes，SHA-256 `a36ce8cde89d7c895bf21f8e30af6b062b0dc883359dc7627b80d99cc769c893`
  - `pcplanner-firefox-android-nightly.xpi`：`3,945,518` bytes，SHA-256 `8c876fdc17abab96e3b14e3735e5cb7b60f4c616b9eb733fd760411afc7ae801`
  - `pcplanner.user.js`：`7,890,118` bytes，SHA-256 `ee90b8b07d0c34bec735307e64897dca2ec261d2fb72bbb8c70b09057fdb4bf4`

## 1. 一键喂糖提速 7–13 倍并彻底移除冗余计算（`chrome/game.js`）
1. **移除每颗糖的整档解析与多余计算**：
   - 新增 `fastReceipt576`、`jsonSlice576` 与 `extractMon576`：喂糖循环中仅核验缓存的 `trainer` 片段、`"items"` 小段与当前宝可梦单条 `level`/`xp`（同时校验全部 5 枚原生糖果按钮计数与 `.xpbar > span`），无需每点 1 颗糖都对整份 65KB–650KB 存档做 `JSON.parse` + `PCP.unpack` + 5 次 `:has()` DOM 查询 + `JSON.stringify`。
   - 任何异常、切号、跨页改库存、格式不符或后台战斗涨经验漂移都会立即无缝回退完整 `read503` 与 `replan556` 动态补差，安全校验零降级。
   - 新增 `candyRulesFast576` 替代 `run503` 启动时对全盒 1,000+ 只宝可梦运行完整 `PCP.slim`。
   - 喂糖进行中（`active.job` / `feedBusy576`）静默 `cardObs` 的 `scheduleRefresh`/`paint185` 重绘与非强制后台 `offerSave` 读档风暴，喂糖结束时仅统一同步 1 次。
2. **打破固定长延迟并保持随时可打断**：
   - 经验糖步间改用 `MessageChannel` 零钳位宏任务让出（`yieldTask576`，消除 Windows/Firefox `setTimeout` 的 15.6ms 时钟对齐），神奇糖步间由 `145ms` 降至 `12ms`，慢存盘回执轮询由 `80ms` 降至 `12ms`。
   - 保留首颗糖 `24ms` 取消窗与经验糖切神奇糖 `20ms` 跨页设置同步窗；`finally` 统一关闭 `MessagePort` 无泄漏。
3. **极速喂满 100 级即时切「升阶」（`reached100` + `domFull`）**：
   - 提速后原生等级数字跳字动画可能仍在 Lv.90–98 追赶；当 `run503` 确认满 100 级且经验条已显示最高等级时即时切换「升阶」按钮，立即点击也能安全等待 `.rk-btn` 就绪并打开原生升阶确认窗。

## 2. 同输入真实官方客户端 A/B 实测（`tests/vx576-fast-feed.ui.cjs`，600+ 怪存档）
| 场景 | 浏览器 | 5.2.0 旧耗时 | 5.2.1 新耗时 | 提速倍率 | 整档 `JSON.parse` | 喂糖中 `paint185` | 后台 `offerSave` | 最终等级/经验/库存 |
|---|---|---|---|---|---|---|---|---|
| 经验糖冲线（Lv.5→79，88 颗） | Chromium | `5,801.0 ms` | `420.5 ms` | **`13.80×`** | `89 → 1` (`-98.9%`) | `281 → 3` (`-98.9%`) | `6 → 1` | 100% 一致 |
| 经验糖冲线（Lv.5→79，88 颗） | Firefox | `6,478.0 ms` | `607.0 ms` | **`10.67×`** | `89 → 1` (`-98.9%`) | `279 → 3` (`-98.9%`) | `7 → 1` | 100% 一致 |
| 混合喂满（Lv.78→100，43 颗） | Chromium | `4,484.6 ms` | `561.6 ms` | **`7.99×`** | `44 → 1` (`-97.7%`) | `139 → 2` (`-98.6%`) | `5 → 1` | 100% 一致 |
| 混合喂满（Lv.78→100，43 颗） | Firefox | `4,732.0 ms` | `650.0 ms` | **`7.28×`** | `44 → 1` (`-97.7%`) | `149 → 2` (`-98.7%`) | `5 → 1` | 100% 一致 |
| 完整喂满 R4（Lv.53→100，112 颗） | Chromium | `9,466.0 ms` | `922.5 ms` | **`10.26×`** | `113 → 1` (`-99.1%`) | `379 → 3` (`-99.2%`) | `10 → 1` | 100% 一致 |
| 完整喂满 R4（Lv.53→100，112 颗） | Firefox | `10,376.0 ms` | `1,145.0 ms` | **`9.06×`** | `113 → 1` (`-99.1%`) | `384 → 2` (`-99.5%`) | `10 → 1` | 100% 一致 |
| 后台战斗涨经验动态补差（81 颗） | Chromium | `6,896.7 ms` | `688.6 ms` | **`10.02×`** | `82 → 2` (`-97.6%`) | `253 → 2` (`-99.2%`) | `7 → 1` | 100% 一致 |
| 后台战斗涨经验动态补差（81 颗） | Firefox | `7,485.0 ms` | `940.0 ms` | **`7.96×`** | `82 → 2` (`-97.6%`) | `240 → 3` (`-98.8%`) | `8 → 1` | 100% 一致 |

## 3. 自动化回归清单
- `node tests/vx576-fast-feed.ui.cjs`：Chromium 4/4 PASS + Firefox 4/4 PASS
- `node tests/feed503.ui.cjs 390`：12/12 PASS（含 `cancel`/`swap`/`owner`/`change`/`reserve`/`missing`/`noRare`/`big`/`full`/`v`/`hold`/`baseline`）
- `node tests/feedthumb551.ui.cjs 390 chromium` & `firefox`：双端 24/24 PASS（含 `eighty`/`largest` 极速满级秒升阶/`rarechange`/`partial`/`twin`/`reset`）
- `node tests/candy514.ui.cjs 390`：Chromium 12/12 PASS + Firefox 11/11 PASS（含 104 颗长喂与 350ms 慢存盘 `delay`）
- `node tests/wild556.ui.cjs chromium` & `firefox`：双端 8/8 PASS（含 `5502.jpg` 未落盘战斗经验与喂糖中途动态补差）
- `node tests/doses550.test.cjs`、`tests/feedcost554.test.cjs`、`tests/yellow554.test.cjs`、`tests/vx574.test.cjs`、`tests/vx572.test.cjs`、`tests/vx574.ui.cjs`、`tests/vx572.ui.cjs`、`tests/perf434.test.cjs`、`tests/towercf566.official.cjs`：全绿
- `node scripts/audit-official569.cjs`：PASS（`drift=0`）
- `node scripts/qa-domain569.cjs`：12 领域 27/27 PASS
- `node scripts/qa-core441.cjs` × 2 轮：第 1 轮 36/36 PASS（8.9s），第 2 轮 36/36 PASS（9.0s）
- `node scripts/build.cjs` + `python scripts/knowledge.py --check` + `python scripts/check-downloads.py`：全绿

## 4. 未测与诚实披露
- 安卓手机 / iPad 真机触控喂糖、长挂耗电与 AMO 正式签名待实机确认。
- 未新增任何自动挂机行为。
