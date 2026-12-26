# QA-4.2.2 · VX568（推币机算回币净花/投光控制、地下推荐与四区自动配队同源对齐、更新失败原因细化）

- **版本**：`4.2.2`（基线 `4.2.1` / `a6cfe5d`，资讯交接 `origin/handoff/discord-intel:DISCORD-HANDOFF.md` `6ec2df3`）
- **安装包 SHA-256**：
  - `pcplanner-chrome.zip`（`4,293,817` B，100 文件）：`0063fc5f72b06396461305e8fe2f7bc9bd82011b62e66f810fbe2ac59fd63c42`
  - `pcplanner-firefox-android-nightly.xpi`（`4,293,975` B，100 文件）：`362d29c35ee488824008f950e1137aa7d6bf0fb7768d4a7edfcc8d690de7fe0d`
  - `pcplanner.user.js`（`8,258,343` B）：`41d161e14355b92e141b2b6e6409eabbd28db21f04fa7e4e7ff90a1009688a46`

## 1. 功能与机制改动验收

1. **推币机「算回币」净花额度控制与投光续投（`#34`、`#36`、`#70`）**：
   - `chrome/push425.js`：在 `[data-budget474]` 预算条新增 `算回币`（`data-recycle568`）开关（320px/390px/768px 零溢出）；关闭时保持原固定枚数行为 100% 不变，开启后自动把推币掉回来的代币计入可投额度：
     - 选 `10%` / `25%` / `50%` + `算回币` → 按起手余额锁定净花上限与保底留币线 `keepCoins = startCoins - floor(startCoins × pct / 100)`，推回来的币自动续投，直到余额触及保底线（余额 - 保底 < 10 币）为止；
     - 选 `全部` + `算回币` → `keepCoins = 0`，将起手代币及全部推回币连续投光至余额 `< 10` 代币为止；
     - 触底前保留 2.2s「等回币落袋」缓冲窗，期间回币到账自动无缝续投；全程保留胡地进化石停投、原生自动接管、手动接管、异常扣款、换号及离页停止守卫。
   - `chrome/game.js`：游戏城大厅快捷推币按钮同步透传 `recycle` 状态标签（`投光(含回币)` / `净花(含回币)`）。
   - **验证**：`tests/vx568.ui.cjs` 双端（Chromium + Firefox）验证 30 初始 + 30 回币连续投完 6 枚（含落袋缓冲续投）、100 币 50% 净花严格保底留 50 币、胡地进化石阻断及 320px/390px 零溢出；既有 `pushui502`、`push474`、`push552`、`aim427`、`aim474`、`lane475` 全绿。
2. **地下推荐与四区自动换队同源对齐（`#27`、`#32`、`#62`）**：
   - `chrome/game.js`：`batch8('prepare')` 完成后写入按 `(owner, day, goal)` 隔离的 `ugUnified568`，原生地下推荐卡 `[data-ug-teams]` 优先展示与四区自动配队完全一致的含好友终稿（标示 `🤝` 与好友加成及「✓ 已合入好友 · 与四区自动配队同源」）；未合排好友前清晰标注「纯自有底稿 · 点自动配队将合入好友联合升级」；单槽回退求解 `solve161` 新增 `dayReserved568` 预留其他待派槽位在 `ugday` 中的主力，杜绝单槽贪心抢走其余三区主力。
   - `chrome/app.js`：规划器地下全天计划卡明确标注「纯自有全天底稿 · 游戏内地下页点『自动配队』将自动合入好友 +15% 联合升级」。
   - **验证**：`tests/vx568.ui.cjs`、`tests/ug-turbo566.ui.cjs`（11/11）、`tests/autoswitch565.ui.cjs`（双端）、`tests/batch514.ui.cjs` 全绿。
3. **顶部更新检查 Banner 失败原因细化与 1 分钟 CDN 同步退避（`#52`、`#54`）**：
   - `chrome/bg.js`：`checkPublic` 新增 `classifyPubErr568`（区分 `sync` / `offline` / `timeout` / `network` / `stale` / `http xxx`）并写入独立键 `pcpPubErrorReason`（保持 `pcpPubError: true` 向后兼容）；放宽请求超时至 20s，Firefox 命中 `release in progress`（CDN 同步窗）自动重试退避由 5 分钟缩至 1 分钟。
   - `chrome/app.js`：`showPubBanner` 按失败原因展示直白提示（如「新版本同步中 · 1分钟后重试」「连接 GitHub 超时 · 5分钟后重试」「GitHub 暂忙（HTTP 503）· 5分钟后重试」）并在横幅内直接提供「立即重试」按钮（`#retry-pub431`）。
   - **验证**：`tests/vx568.ui.cjs` 与 `tests/update431.test.cjs`（Chrome / Firefox / Userscript 6/6）全绿。

## 2. 性能与减算 A/B 对照（基线：`4.2.1` / `a6cfe5d`）

| 基准项 | 旧值（`4.2.1`） | 新值（`4.2.2`） | 比率 / 变化 | 说明 |
|---|---:|---:|---:|---|
| `PCP.cue427`（8,000 行 2D+3D 投币口像素扫描，交替 9 轮中位） | `6.07 ms` | **`1.53 ms`** | **`25.2%`（-74.8%）** | 跳过 98% 非红/白像素冗余读取与浮点除法，输出逐像素一致 |
| `PCP.pushAim474`（8,000 盘面，交替 9 轮中位） | `26.68 ms` | `26.90 ms` | `100.8%`（持平） | `isRare568` 无正则分配，200 盘面 JSON 逐比特一致 |

## 3. 全量回归门禁结果

- `node scripts/qa-release443.cjs --all 4`：**PASS（424.9s）**
  - 双轮核心回归：`36/36 × 2` + `6/6 × 2`（441–443）全绿
  - 双端 UI 回归：`20/20` 全绿
  - 三端正式包原生视图：`36/36` 全绿
  - 历史与新增专项回归：**`98/98` 任务、`389/389` 检查全绿**（含新增双端 `tests/vx568.ui.cjs`）
  - 额外复测：`tests/ug-turbo566.ui.cjs` 11/11 PASS、`tests/aim427.test.cjs` / `aim474.test.cjs` / `lane475.test.cjs` 全绿

## 4. 明确未完成项与合规边界披露

1. **真实设备与线上实服待测**：推币机「算回币」长局真实物理掉币与回币落袋耗时、安卓真机耗电/触控、Firefox Android 实机更新 Banner 重试与四区好友实服合排仍需真机实测。
2. **合规边界不变**：推币机仍为逐枚 `×1` 发射、全守卫生效、不预读隐藏掉落；不新增任何未授权自动挂机。
3. **Firefox AMO 官方签名（`#54`）**：仍需开发者个人 AMO 凭据，继续提供未签名 Nightly `.xpi` 与油猴 `pcplanner.user.js`。
