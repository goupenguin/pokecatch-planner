# Poke’Catch Planner 2.0.0 验收记录

2026-12-17 · 以正式版 1.6.36（3ce6b95）为基线。按用户确认的发布条件，核心回归全过后发布，历史资料和其他未达标项目公开保留。

**51 套核心回归全部通过。** 项目 225 套分批汇总为 192 套通过、32 套缺资料、1 套性能测试未通过。未进行安卓真机长时间验证。

## 运行控制

- 统一管理操作的有效期和等待。暂停、隐藏、页面离开、换号、离线和失去控制权会撤销旧操作，迟到的结果不能释放下一次操作。取消单个标签页的后台任务只终止该请求，其他标签页继续排队。
- 在读档期间暂停，主动释放没有返回的读档线程。恢复时重读。校验账号和当前结果后才执行挂机检查，写档密集时合并等待。精简存档在展开规划页时可升为完整存档，页面不再提供存档时停止依赖旧内容的操作。
- 读档连续失败时按 1、2、4、8、16、30 秒逐步延长重试间隔。原文改变或手动核对可立即触发新读取。前台操作记录显示排队和最近中断原因。切换训练家会清除上一个人的操作记录。
- 一键老虎机原来用了规划面板专属计时器，与要求关闭面板的操作条件冲突。现在在游戏城前台核对每一把结算，条件不符停止。首领配队等待读档也能在规划面板关闭时复查。地下派遣、切章、换队和重置增加中断复核。
- 更新后重载脚本直接使用安装清单的顺序，补齐先前遗漏的 giant.js、farm150.js。同一页的多个更新请求共享一次加载。两端各 70 个文件，和上版包逐一比较，仅 app.js、bg.js、game.js 与 manifest.json 不同。清单除版本号外相同，未变更安装权限、游戏存档格式或偏好键。
- 2.0 延续现有规划算法和页面。仍有模块自己的定时器和读档保护。没有验证全部游戏状态组合，也未重新核对 Discord 新机制。

## 可复测证据

- python src/check-stability.py 使用 CHROMIUM_PATH 选择浏览器。包含原 33 套和新增回归范围。先跑 50 套和单独的页面恢复用例，再完整执行 51 套。主线另跑两个分片。24/72 小时是模拟逻辑时钟，浏览器为 Chromium 131 手机尺寸。
- test-lifecycle200.cjs 执行 100 次暂停恢复，100 次连续写档，覆盖旧线程迟到、失去前台和切换账号。test-restore200.cjs 加载实际扩展内容脚本，在 360 像素宽浏览器模拟读档无响应、切号、存档消失和恢复。test-sync169.cjs 使用实际调度规则，在 320 像素宽浏览器推进连续结算。
- test-background200.cjs 模拟两种浏览器注入接口，每端 40 个并发事件只加载一次脚本。另测取消同一标签的运行项和排队项，第二个标签照常执行。接口模拟不等于在安卓 Firefox 安装。
- 先扫描已有的 222 套，修正旧版测试截取边界与新监听的冲突，test-rare-hunt.cjs 单独复核和核心回归均通过。增加 3 套后按最近执行结果汇总。不是一次性全量通过。旧资料按首个报错分类，未用合成输入冒充历史存档。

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

同输入、同设备环境与 1.6.36 比较。数据为毫秒。短耗时存在波动。

| 工作 | 第一次 | 第二次 |
|---|---|---|
| 300 批相同强制读档 CPU | 18.788 → 23.043 | 17.614 → 20.212 |
| 首页构建 | 1.7 → 2.5 | 2.9 → 2.6 |
| 收益页构建 | 0.3 → 0.4 | 0.3 → 0.3 |
| 100 只轮换 | 0.747 → 0.228 | 0.559 → 0.117 |
| 721 只轮换 | 0.618 → 0.485 | 0.152 → 0.175 |

每批 101 次相同读档在两版中都只发给解析线程一次。benchmark-lifecycle200.cjs 模拟一分钟故障，重复解析 60 → 6 次，有效存档恢复时均立即发布一次。未达到所有路径降耗 20% 的目标，普通重复读档的 CPU 耗时增加。没有测手机电量。

125 个任务并发测试环境为 45.430 秒，独立复测 35.270 秒并有受限结果。主线 0.434 秒、当日地下 3.917 秒、各地形 12.999 秒、地下理论 4.780 秒、首领 11.350 秒、升级 1.782 秒。未调整 30 秒断言。额外低层缓存试验变慢，已放弃，保留原计算引擎及模拟数。

## 发布检查

标准 --tests --baseline 命令在本地 Git 检查处阻断，当前环境无法鉴权克隆完整仓库。通过 GitHub 提交关系对照所有分支及开放 PR，另行执行全项目扫描、核心回归、性能对照、上一版登记连续性检查和双包版本、摘要、语法、源文件、挂机指南校验。主分支更新使用原提交校验，禁止强制覆盖。安卓为未签名 Firefox Nightly 包，未更新历史签名包。

Chrome SHA-256 为 `1e9dabda77395de009ba9f06c8c846c29ae205de2d13b1f006d6e9daceaa8de6`。

Firefox Nightly SHA-256 为 `53e1ad76d055207da8aa24a3d04ee291c020bd6f296d7561fb5d2f7b482310dc`。
