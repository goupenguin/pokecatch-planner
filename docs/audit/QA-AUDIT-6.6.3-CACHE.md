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
