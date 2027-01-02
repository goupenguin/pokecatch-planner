# 多人并行开发和交付

## 2027-01-02 起的单发布窗口

功能窗口只交独立 side 分支、对应 QA 文件和测试证据。`HANDOVER.md`、`REQUESTS.md`、`REQUIREMENTS.md` 和 `docs/memory/index.md` 由唯一发布窗口在集成时一次更新，避免多个窗口同时改公共文档。

发布窗口从最新 `origin/main` 建立一个集成工作树。只有 `[ready]` 分支进入集成，草稿祖先留在 side 分支。集成前运行 `node scripts/project-preflight.cjs --base origin/main`，再运行 `node scripts/verify-release.cjs --require-pin`。公共入口正在被其他任务改动时，先排队，不在第二个窗口重复改同一函数。

窗口不能在 T3 中物理合并成一个聊天线程。工程上按一个发布负责人、一个集成工作树和一个共享进度库收口，其他窗口只回传提交号和证据。发版后再回收已经合并的工作树，未合并工作树保留到负责人确认没有未提交改动。

本项目从当前远端主线接手。按 [反馈账本](../../REQUESTS.md) 的编号拆任务，共用的入口由一个人接入。先看 [89 项核对表](../../QA-UX440-status.md)，这是 4.0.39 的基线，后续状态以账本为准。

## 4.0.47 满队保护和重复计算

两浏览器分进程跑 filled449.ui.cjs 和 legend448.ui.cjs，另跑 nonbattle449、pay449 的千组差分。详见 [4.0.47](../../QA-4.0.47.md)。后续测试草稿按版本单独纳入。

## 4.0.46 差分复测

运行 `node scripts/qa-diff448.cjs 7`，七个阵容分进程比较，再穿插结算、洛托姆、名单、回执测试。7f20820 必须在本地历史中。按战斗、非战斗负载、活动筛选、选择器和界面分开验收，单一入口统一合并。并发数服从本机限制。

## 4.0.45 并行验收

VX445 八路与 VX446 六路，按[增量表](../../QA-VX445-status.md)汇总。运行 `python scripts/knowledge.py 27 87 --coverage` 查原件，版本关联数不代表完成数。界面测试先排长任务，重复登记先核对。保留两轮核心和三端正式包验证。等页面就绪减少了固定等待，仍需按相同包、并发和机器核对总耗时，未证实开发提速 20 倍。

## 接手与合并

1. 在同一仓库查看 `git worktree list`、`git status -sb` 和 `git rev-parse origin/main`。检查远端交接、待合并提交和开放 PR。不要用过期的本地 main 作为基线。
2. 每项注明编号、复现步骤、负责人、前置任务、允许改动的文件或函数、起点提交、验收动作和不能触发的操作。每位负责人使用独立工作树。依赖项可以先写测试或复现，公共入口只由集成人员修改。
3. 各自提交 [draft]，附具体提交号、比较数据、失败日志位置与未测项。用 `git show --stat` 和代码差异复核后，按提交号合并。有相同函数变更时逐段处理并重跑相关场景。已经通过的提交如有改动，需要复验改动范围。
4. 同一问题同一版连续失败，把复现和首个失败步骤送回原负责人，保留失败证据。只对临时网络故障等可恢复问题重试。不能因为等一个无关草稿让整批停下。
5. 主窗统一更新账本和索引。对合并后的同一份代码完成两轮核心回归和正式安装包检查。推送前再次确认主线未移动。发布后从固定提交和主线分别下载核对。换机时先恢复代码和测试，账号存档与私有样本另行授权。

## 4.0.41 起的核心复测

运行 `node scripts/qa-core441.cjs`，固定 36 项离线测试，慢项先启动。默认并发数为可用逻辑处理器的一半，至少 1 路、最多 6 路。例行发布连续执行两次，同时复核新增专项、三端安装包和实际界面。运行 `node tests/hidden441.test.cjs` 检查隐藏与恢复。参见 [本机对照](../../QA-4.0.41.md)。

开发提速以需求到验收、合并和发布的总时间为准。把独立模块、测试、性能测量和复核分开。共用入口只有一位集成人员写入。对有依赖的任务，先定参数和预期，测试可先行。同一基准独占运行，不用并行测试的时间推算手机降耗。

## 在本机并行复测

从仓库根目录运行，Node.js 与 Playwright 的路径按本机配置。浏览器测试使用临时目录。真实游戏、账号操作和原版文件均不纳入公共仓库。

```powershell
node scripts/qa-parallel.cjs --jobs 3 tests/slot423.test.cjs 'tests/slot423.ui.cjs 390' 'tests/slot423.ui.cjs 820' 'tests/slot423.ui.cjs 1280'
node scripts/qa-parallel.cjs --jobs 3 tests/crew440.test.cjs tests/aim427.test.cjs tests/raidboss440.test.cjs tests/grad440.test.cjs tests/npc440.test.cjs tests/lend440.test.cjs
```

- 只并发互不写同一文件的测试。一般从 2 或 3 路开始。性能基准、共用端口及会写同一路径的项目单跑。任一失败或超时整组失败。运行器验证见 [专项结果](../../QA-UX440-parallel.md)。
- 对同一输入和设备比较总墙钟时间、首次给出结果的时间、重复计算次数和复发情况。开发效率按同长时间内独立验收通过并发布的功能计，不使用版本数或并发人数计算。没有匹配的对照样本就不报整体倍数。
- 升级游戏时按 [版本差异检查](../../QA-UX440-diff.md) 比对两个官方版本，再挑受影响的原生入口复测。自动差异报告不能替代运行验收。

## 对照过的开源实践

- [Vibe Kanban](https://github.com/BloopAI/vibe-kanban/blob/09576b3e6589abe3ee11d090fc1abd506bc39272/crates/worktree-manager/src/worktree_manager.rs#L59-L115) 按工作树路径加锁并复核目录。
- [OpenAI Symphony](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/SPEC.md#L756-L811) 采用有上限的并行与退避。任务前置由本项目自行记录。
- [Agent Orchestrator](https://github.com/OrchestratorInc/agent-orchestrator/blob/347932998c185d4736d6306fa5e4f50785315aeb/backend/internal/adapters/scm/github/merge_queue.go#L34-L62) 按预期提交号入队。这里用本地工作树和固定提交，不依赖额外服务。

## 4.0.43 的三端回归

同一集成目录中执行。PCP_PLAYWRIGHT 指向本机 Playwright，PCP_OFFICIAL 只指向已核的离线游戏文件，PCPSAVE 只指向本机授权只读样本。不要把这些样本或运行目录加入 git。

- 新批次在版本一致的基线上运行 `node scripts/qa-release443.cjs --next 新补丁版本 "一句更新说明"`，同步清单及首页说明、构建和校验三端。已有相同版本仅重建时用 `node scripts/build.cjs`。
- `node scripts/qa-release443.cjs --core 4` 执行双轮核心、追加专项及分浏览器隔离的 20 项界面测试。两轮相同用例各自完整执行。变更涉及的其他测试仍要单独跑。
- `node scripts/qa-release443.cjs --native 6` 在独立临时浏览器中核验三端 36 个结果。任务缺失、重复、错引擎及失败均阻止通过。并发上限按本机实测调低。也可一次运行 `node scripts/qa-release443.cjs --all 4`。
- 这些命令不提交或发布。按正常队列复核改动、文档、实际工作树、远端增量及每个包的固定链接。实测时只与相同输入、相同版本和相同验收数量对照。详见 [4.0.43](../../QA-4.0.43.md)。
