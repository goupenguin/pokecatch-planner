# QA-AUDIT-6.6.3-CACHE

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