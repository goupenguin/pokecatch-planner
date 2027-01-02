# 架构审计 · 2027-01-02

本次只读检查覆盖 `chrome/`、`scripts/`、`tests/` 的运行入口和静态引用。没有删除生产文件。

## 结论

- `chrome/action-guard569.js` 没有被 manifest、worker 或页面入口加载。`scripts/classic-build.cjs`、`scripts/classic-pack.py` 明确把它排除，现有 `tests/vx569.test.cjs` 仍直接测试它。它是测试保留的动作锁旧模块，不能直接删除。若要清理，应先把测试迁到 `game-control.js` 的现行互斥实现，再删文件。
- `chrome/drive.js` 没有被内容脚本加载，但由 `chrome/backup.html` 私有备份页使用。它不是死代码，不能删除。
- 未发现其它可从运行包安全删除的 JS。入口闭包 62/64，两个例外正是上面两项。

## 已确认的拼接式计算

### 地下

- 首次全天计划在 `chrome/compute.js:496` 的 `ugJointPlan`，输入是 `PCP.ugRoster(snap)`。
- 好友卡片读取和二次比较在 `chrome/game.js:111?` 的 `previewUnified568`，以及 `chrome/game.js:16272` 的 `loanTurns689`、`chrome/game.js:16282` 的 `jointDepartures689`。手动编辑器再走 `chrome/compute.js:2769` 的 `compareLend440`。
- 这形成了“先算自有队，再异步补好友，再在编辑器重算”的三段路径。应保留一个候选快照和一个联合求解入口，手动编辑器只读取同一结果并在出发前做回执核验。
- 当前工作树已经出现 `chrome/compute.js:3798` 的 `ugPlanningSnap`、`ugFriendGroup`、`ugTeamFriendLegal`，但只有 `compute.js` 引用了它们。生产页面和 `app.js` 没有写入 `snap.ugFriends`，因此这套合并目前是死接线，不能当成已完成的好友合排。
- `roster212` 的缓存键目前没有好友卡片签名。好友列表在同一存档对象上刷新时可能沿用旧 roster。统一入口时必须把已核验好友的 UID、等级、阶位、异色、亲密度、借用组和当日配额加入输入指纹。

### 首领和每日团战

- 普通首领当前队与推荐队对比由 `chrome/game.js:15255` 的 `compareRow91` 和 `startDuel91` 触发，默认是用户点“对比当前队”后才算，不会改推荐队。
- 每日团战借宠另有 `solveDailyLend555`，使用 `friends472` worker。这两个入口目标不同，但好友卡片读取、亲密度解析和状态核验应抽成只读 `friendCandidateSnapshot`，避免再出现地下的两套读取逻辑。

### 其它模式

- 糖果工厂已是较好的单源结构。`chrome/cf.js:1314` 明确说明原生预览、培养和编辑器共用一个有序输入。暂不建议重写。
- 闲置预读集中在 `chrome/idle416.js:272` 的 `route418`、`:313` 的 `prepareRoute418`，当前主要覆盖 `ugday`。`chrome/cache.js:244-279` 又有页面热缓存和 worker warm 路径。地下统一后应让闲置任务调用同一个联合求解入口，避免预读自有队、前台再补好友。

## 清理建议（按风险）

1. P0 先完成地下单源候选快照，删掉 `previewUnified568` 对“自有方案已先展示”的依赖。编辑器只展示联合结果，出发前刷新卡片回执。
2. P1 抽出 `friendCandidateSnapshot`，供地下、首领和每日团战共用。保留现有页面 Xray/登录/换号校验。
3. P1 给 `roster212`、`friendKey507`、`ugday` 缓存加好友状态指纹，状态变化只重算受影响的地下和首领工作。
4. P2 合并 `idle416` 与 `cache.js` 的地下预读存取协议。当前两者职责不同，不能直接删除其中一层。
5. P2 归档 `action-guard569.js` 的测试后再考虑删除。现在它仍被独立测试引用。
6. 不要删除 `drive.js`，它是备份页入口。

## 验证命令

```powershell
# 运行包入口闭包
@'...静态引用脚本...'@ | python -

# 生产语法和当前核心回归
node --check chrome/compute.js
node --check chrome/game.js
node tests/ug-unify568.ui.cjs
node tests/qa-scope848.test.cjs
```

上述审计不宣称地下重构完成，尤其没有把 `ugPlanningSnap` 当成已接线功能。
