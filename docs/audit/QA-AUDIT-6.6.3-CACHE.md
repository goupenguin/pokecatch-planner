## Candidate 5 · 2027-01-02 北京时间

本轮继续处理地下缓存正确性，未升版本，未重打正式包。固定路线请求使用独立的精确 XP 指纹，缓存记录仍按证明区间决定是否复用。新增在途成员从非满级变为 Lv100 的失效回归，旧路线被拒绝。好友比较的 `mons` 数组即使原地修改等级或 XP，也会重新生成内容指纹。规划页比较 worker 现在收到完整 `search` 和 `fixedPlan252` 证明，避免固定计划被压成布尔值。

通过的关键命令：

- `node tests/ug-mutable-cache.test.cjs`
- `node tests/plan646-ug-reuse.test.cjs`
- `node tests/plan665-ug-comparison.test.cjs`
- `node tests/plan673-ug-index.test.cjs`
- `node tests/ug689-reserves.test.cjs`
- `node tests/ug689-path.test.cjs`
- `node tests/ug689-replay.test.cjs`
- `node tests/ug-pending-replan.test.cjs`
- `node tests/ug-friend-fallback.test.cjs`
- `node tests/ug762-depth.test.cjs`
- `node tests/ug762-pairs.test.cjs`
- `node tests/ug874-shared.test.cjs`
- `node tests/ug888.test.cjs`
- `node tests/ug895.test.cjs`
- `node tests/night689-route.test.cjs`
- `node tests/ug664-idle-accept.test.cjs`
- `node tests/ug664-night-cache.test.cjs`
- `node tests/fix884-cache.test.cjs`
- `node tests/replay-cache-wiring.test.cjs`

`node --check`、`git diff --check`、`project-db.py audit --strict` 和 `knowledge.py --check` 通过。`tests/ug689-route.test.cjs` 仍保留历史 XP 合同冲突，不能把它的失败隐藏成通过。真实存档、实体 Android、Playwright 三尺寸、线上回执、耗电、正式签名和发布包回读仍未测。

# QA-AUDIT-6.6.3-CACHE

## Candidate 4 · 2027-01-02 21:45 Beijing time

The candidate now records XP proof intervals for every fixed candidate that
was actually simulated, including reserves that were not selected for the
final route. A reserve without a baseline or proof is treated as stale. A
change outside its interval invalidates the cached route before the next
dispatch.

The offline 72-member fixture is synthetic and does not represent a player
save. It reproduced the stale-cache shape with baseline floors
`[43,48,39,46]` and a changed lead XP producing `[52,45,39,49]`. The same
fixture passed from the working tree, extracted Chrome ZIP, and extracted
Firefox XPI. The userscript compressed bundle was decoded and checked for the
reserve proof recorder and strict baseline comparison.

Passed checks

- `node --check chrome/compute.js`
- `node --check chrome/core.js`
- `node tests/plan646-ug-reuse.test.cjs`
- `node tests/plan665-ug-comparison.test.cjs`
- `node tests/plan673-ug-index.test.cjs`
- `node tests/ug-friend-fallback.test.cjs`
- `node tests/ug-pending-replan.test.cjs`
- `node tests/vx617-joint-watchdog.test.cjs`
- `node tests/ug762-depth.test.cjs`
- `node tests/tower736.test.cjs`
- `node tests/night689-route.test.cjs`
- `node tests/push474.test.cjs`
- `node tests/vx582-push-smart.test.cjs`
- `node tests/ug874-shared.test.cjs`
- `node tests/ug-perf570.test.cjs`
- `node tests/ug664-idle-accept.test.cjs`
- `node tests/ug664-night-cache.test.cjs`
- `node scripts/build.cjs`
- `node scripts/verify-release.cjs`
- direct extracted ZIP/XPI `plan646` replay
- decoded userscript reserve-proof wiring check

The candidate remains version 6.6.4 and is not a formal release. Real account,
current save, physical Android, Playwright UI screenshots, live receipts,
power use, and formal signing remain untested. The underground reroll is still
probability-based and read-only. No hidden random sequence has been proven
recoverable.

## Candidate 3 · 2027-01-02 (Beijing time)

The underground fixed-route cache now records proof-backed XP windows per member. XP changes inside a proven interval reuse the route. Changes outside the interval, level or member identity changes, and missing proof force recalculation. Statistical rows are excluded from fixed-route proof aggregation.

Targeted offline checks passed.

- `node tests/plan646-ug-reuse.test.cjs`
- `node tests/plan665-ug-comparison.test.cjs`
- `node tests/plan673-ug-index.test.cjs`
- `node tests/ug-pending-replan.test.cjs`
- `node tests/ug-friend-fallback.test.cjs`
- `node tests/vx617-joint-watchdog.test.cjs`
- `node tests/ug762-depth.test.cjs`
- `node tests/tower736.test.cjs`
- `node tests/push474.test.cjs`
- `node tests/vx582-push-smart.test.cjs`

The watchdog suite passed in Chromium and Firefox. Its A/B/B/A benchmark measured 34.76 ms before the change and 2.75 ms after it, a 92.1% reduction in that synthetic path. The push solver benchmark measured 52.11 ms before and 6.13 ms after, an 88.2% reduction.

`python -X utf8 scripts/knowledge.py --check` passed with 441 modules and 2204 indexed files after adding support for `docs/audit/*.md` entries.

Not tested in this candidate: real account, current save, physical Android device, Playwright UI screenshots, live server receipts, power use, formal signing, and fixed download URL readback. The underground reroll remains probability-based and read-only. No hidden random sequence has been proven recoverable.
## Candidate 6 · 2027-01-03 北京时间 · 6.6.5 当前结论

前面 Candidate 2–5 对 6.6.3 和 6.6.4 的拒绝结论保留为历史记录，不能当作当前正式版本状态。6.6.5 已把固定地下路线改为严格 XP 回执校验，参与固定回放的成员必须同时匹配 UID、等级、种族、阶位、异色和精确 XP。XP 安全区间只用于诊断展示，不能授权缓存命中。缺少完整证明、候补证明或固定计划外壳时直接失效并重算。

当前正式主线为 `ef9412e2`，版本 `6.6.5`，包内容固定在 `60ed593d`。当前回归实测如下：

- `node tests/ug-xp-threshold-20270102.test.cjs` 通过，`728957 → 728958` 为 `39 → 52` 层。
- `node tests/plan646-ug-reuse.test.cjs` 通过，包含候补 XP 和在途 Lv99→100 失效回归。
- `node tests/plan665-ug-comparison.test.cjs` 通过。
- `node tests/plan673-ug-index.test.cjs` 通过。
- `node scripts/verify-release.cjs --require-pin` 通过。
- `python scripts/check-downloads.py` 通过，三端固定下载逐字节一致。

真实存档、实体 Android、Playwright 三尺寸、线上回执、耗电和正式签名仍未测。历史拒绝结论不被删除，当前正式状态以 6.6.5 证据为准。

\n