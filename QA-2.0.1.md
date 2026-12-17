# Poke’Catch Planner 2.0.1 稳定性修复

2026-12-17 · 上版 2.0.0（17f0005）。按核心回归通过后先发修复版的条件交付。保留原功能、权限、偏好和游戏存档格式。

**核心 63/63 通过。** 本轮 230 套测试分批运行，按每套最后一次结果统计，197 套通过，32 套缺输入，1 套性能未过。最后一次 Firefox 修改后重跑全部 63 套核心，另跑安装包检查。其他套件未逐套在最终包复跑。没有安卓实机或真实账号长时间运行结果。

## 实际复现和处理

- **UG201**　在 2.0.0 的地下页，正常选择 Mega 可以成功。在输入与系统确认之间插入一次读档，界面和存储都会回到 legend。现在两个页面共用选择逻辑，输入时先接受新值，合并连续写入，迟到通知重新读取，不重置未变化的控件。旧目标的计算和派遣不能接管新目标。保留通关卡洛斯联盟的解锁规则。
- **CORE200**　页面注入的测试通过后，实际安装 XPI 到桌面 Firefox 153，刷新后切换首领，发现增量读档会尝试把队伍写入浏览器保护的对象。此时读档超时计时器已撤销，异常会导致后续等待无法完成。改为在本地创建新对象，精简读档同样处理。当前任务在合并时异常会走备用读档。不能由此推断过去所有读档问题都是同一原因。
- **HUD201**　主线提示、首领进度分别显示。正常、小时钟和省电状态均可更新。体力完整时显示剩余比例，否则使用本队已结算胜率，缺数据时只显示进行状态。投球次数来自存档。战绩按本页、训练家和队伍区分，刷新不导入旧版未区分账号的记录。地下余量用新存档，异常或跨日标为待核。
- **SR27**　在并行复测中，9 次有 3 次出现自动首次解锁等地图时拦住手动刷石。只让尚未发出点击的自动解锁让路，已点击、手动任务和临近闪光等仍受保护。修改后同样的 9 次通过，再纳入核心复测。

## 复测范围

- 运行 python src/check-stability.py，使用 CHROMIUM_PATH 指定 Chromium。核心从 51 扩展至 63，含 19 个规划分区、暂停恢复、换号、读档、地下、首领、轮班、锁闪、重置和省电。24/72 小时用模拟时钟。单独跑主线两个分片。
- test-goal201.cjs 验证 16 项选择、重建控件、读档插队和后台返回两支队伍的 Mega 方案，未点击出发。test-races201.cjs 对 Chrome 和 Firefox 两种模拟存储接口各执行 1000 次切换与乱序响应，同时复核跨日、异常额度、蛋、糖果和活动资源。test-panel201.cjs 核对规划页地下资源、图鉴筛选、地区、盒子筛选和排序。
- test-hud201.cjs 复核首领、异色、世界首领、超级团战、计数变化、时钟、换号和暂停。test-yield201.cjs 检查自动解锁让路条件。test-core20.cjs 增加 100 次只读增量和精简复用。test-recovery20.cjs 注入读取异常，验证恢复后不再忙。
- **实际加载扩展**　使用 Node 22 以上和 Playwright Firefox，运行 python src/verify-release.py --firefox。临时安装本版 XPI 到桌面 Firefox 153，360 像素宽，离线模拟页面和数据。核对选择 Mega 后刷新保留，首领投球 18、19、20、21、22 次，体力 35、34、33、32、31／70。第 20 次开启省电并核对开关，进度条宽 312 像素，数值逐次相符。此检查也已加入 --tests。
- Chrome 从最终 ZIP 解包，在 Chromium 131 用模拟扩展接口重跑地下、HUD 和规划页。未在完整 Chrome 中安装。没有使用玩家私有存档。未重新核验外部游戏公告和新机制。

## 未通过项

### 历史存档（27）

`test-farm-worker.cjs`、`test-hotfix-workers.cjs`、`test-round2-capture.cjs`、`test-stage2b.cjs`、`test-stage3.cjs`、`test-stage4-joint.cjs`、`test-stage4.cjs`、`test-stage5.cjs`、`test-stage7.cjs`、`test-w7-perf.cjs`、`test-wave10-wild-cache.cjs`、`test-wave2-candy.cjs`、`test-wave2-raid.cjs`、`test-wave2-underground.cjs`、`test-wave4-theory-all.cjs`、`test-wave4-theory-pages-actual.cjs`、`test-wave4-theory-pages.cjs`、`test-wave4-theory-parity.cjs`、`test-wave7-calc-parity.cjs`、`test-wave7-current-jobs.cjs`、`test-wave8-full-output-diff.cjs`、`test-wave8-save-perf-isolated.cjs`、`test-wave8-save-perf.cjs`、`test-wave8-story.cjs`、`test-wave9-game-perf.cjs`、`test-wave9-save-perf.cjs`、`test-wave9-wild-guide.cjs`

### 原游戏源码（2）

`test-giant-source.cjs`、`test-wave8-team-source.cjs`

### 手机负载（1）

`test-phone-064.cjs`

### 旧版对照（3）

`test-save-worker-parity.cjs`、`test-wave5-farm-parity.cjs`、`test-wave8-boss-compare.cjs`

## 性能

125 个任务按手机调度在宿主 CPU 上测试。首轮 52.372 秒，再测 40.472 秒，仍有受限结果。再测主线 0.809 秒、当日地下 5.814 秒、各地形 15.333 秒、地下理论 6.261 秒、首领 9.804 秒、升级 2.439 秒。保留 30 秒阈值。环境负载有波动，不能直接推断手机耗时。

对照 2.0.0，单位毫秒。括号内是新版相对上版的耗时比例，未达到全路径降耗 20% 目标。

| 项目 | 第一次 | 第二次 |
| --- | --- | --- |
| 首页构建 | 2.6 → 2.6（100%） | 2.9 → 1.9（66%） |
| 收益页构建 | 0.3 → 0.3（100%） | 0.4 → 0.3（75%） |
| 100 只轮换 | 0.071 → 0.766（1079%） | 0.386 → 0.377（98%） |
| 721 只轮换 | 0.186 → 0.710（382%） | 0.227 → 0.233（103%） |

轮换每次测 180 次检查，输出对照相同，亚毫秒测量波动大，无法证明改善。benchmark-hud201.cjs 对照 100 个正常输入，重复使用游戏日格式化器。含世界首领时段的资源条计算每批 500 次，交替八轮 CPU 中位数 94.85 → 6.00 毫秒（6.3%）。这是局部数据，未测整机功耗。

## 发布核对

本地缺完整 Git 工作树，标准 --tests --baseline 命令停在分支检查。改用 GitHub 比较远端提交、分支和开放 PR，分开检查上一版反馈连续性、全项目测试、性能、两份包逐文件内容、版本摘要、语法和指南。安卓包为未签名 Firefox Nightly XPI，普通签名渠道未更新。

Chrome SHA-256 为 `5e7e0b6195711944155a0312fef5a360d5842c42de915f70fc45141faf7f344b`。

Firefox Nightly SHA-256 为 `79c1c161179b686f744732ddc1855d94ddfabe352999c7f34285bb283ad8de13`。
