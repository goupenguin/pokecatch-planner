# Poke’Catch Planner 5.8.x / 5.9.x 生产架构

以 5.8.0 已交付代码为基线。5.9.x 的改动沿用以下入口，实际版本看 `chrome/manifest.json` 和发布清单。

## 从哪里改

- `chrome/` 是三端共用的运行源码。Chrome MV3 入口和加载顺序见 `chrome/manifest.json`，Firefox Android Nightly 使用 MV2 清单 `manifests/firefox-classic.json`。
- `scripts/classic-build.cjs` 从同一套源码构建 `pcplanner-chrome.zip`、`pcplanner-firefox-android-nightly.xpi`，再配合 `scripts/classic-user.template.js` 生成单文件 `pcplanner.user.js`。直接改生成物会在下次构建时丢失。
- `src/` 仅供旧测试和审计迁移期间对照。`scripts/audit-official569.cjs` 仍读取 `src/engine/engine-core.js`。迁完依赖再清理。新运行功能一律写在生产入口。

## 从游戏页到面板

1. `chrome/game.js` 在游戏页读取状态。`pcpGameLifecycle588` 负责全局监听和重复注入前的清理，`pcpDomCache588` 复用热点节点，节点替换后须重新定位。深度闲置仅用于可见、面板关闭、无紧急任务的页面，通常无输入 90 秒后进入，节能状态为 30 秒。夜间约 10% 是降载目标，不能当成真机耗电承诺。用户操作、临近野闪、换图和待确认操作优先，不能为省电延后保护。
2. `chrome/app.js` 管理面板。`pcpAppBus588` 统一登记事件、暂停与恢复，`pcpWorkerPool588` 按标签跟踪并回收 Worker。换号、重注入和销毁面板都要检查旧任务和监听器是否还在运行。
3. 计算先筛选候选，再做精算。`chrome/combat-core569.js` 提供共用战斗公式，`chrome/engine-data570.js` 用工厂为糖厂、巨人和对战塔引擎提供独立数据，避免共享可变状态。
4. 用户脚本的好友借宠桥在 `scripts/classic-user.template.js`。核对消息来源和令牌后，只读已加载的好友列表，向面板返回匿名借宠卡片和亲密度加成。保留原生好友页面。

**存档与诊断**　`gachamon-save-v1` 严格只读，禁止写入、删除或用测试夹具覆盖。实际操作通过游戏界面完成并核对回执。同步只用授权白名单字段。异常降级调用 `chrome/diag569.js` 的 `PCPD.swallow`，仅保留时间、静态标签和允许的错误类型，同标签 30 秒限流，最多 64 条。禁止记录错误原文、堆栈、存档、身份、种子或令牌。

## 验收与发布

从仓库根目录执行 `node scripts/qa-tier590.cjs --tier smoke`，按改动范围替换档位。需要 Playwright 与浏览器，可用 `NODE_PATH` 或 `PCP_PLAYWRIGHT` 指定本机安装。

| 档位 | 增量覆盖 |
| --- | --- |
| smoke | 解析 Chrome 脚本，跑 VX588、VX587、VX581 收敛、VX569 和 Firefox Worker 契约 |
| core | 加跑 `scripts/qa-core441.cjs`、VX590 单测和七项恢复回归，仓库检查另用 `node --check` 逐文件复核 |
| deep | 加跑 `scripts/qa-domain569.cjs`、`scripts/qa-ui443.cjs` 双浏览器矩阵、skillview496（120 秒）和 `scripts/audit-official569.cjs --check`。缺少本地 `dist/` 官方样本时报告 SKIP，离线通过不能证明官方一致性 |

发布负责人先用 `node scripts/classic-build.cjs` 构建，运行 `node scripts/verify-release.cjs` 并提交核验过的三端产物。再执行 `node scripts/classic-build.cjs --pin` 将下载链接固定到已有产物的 HEAD，运行 `node scripts/verify-release.cjs --require-pin` 后提交清单。发布后复核下载版本与 SHA-256。
