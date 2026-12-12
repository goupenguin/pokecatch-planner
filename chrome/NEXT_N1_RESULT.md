# N1 result

- `storyState` now searches backwards for the last champion, stopping at the first match instead of constructing and filtering a list on every HUD/planner refresh. The chosen champion is identical, including when a chapter has multiple champions.
- Active side activities are reported even when the player is away from the story frontier, and cannot be misidentified as an active story gym.
- All `*.js` files passed `node --check`. `test-wave8-story.cjs` (real save), `test-wave10-story.cjs`, `test-wave9-raid-cycle.cjs`, `test-wave10-raid-short.cjs`, `test-wake-lock.cjs`, and `test-background-pause.cjs` passed.
- Incomplete: main-story battle simulation and recommendations are not implemented. `test-wave2-raid.cjs` still fails for all ten chapter raids because their boss matrices have not been derived. Do not treat this round as release-ready.
