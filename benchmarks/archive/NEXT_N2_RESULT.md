# N2 result

- Cached deterministic Candy Factory floor encounters across candidate-team simulations. The bounded cache is cleared when data changes, and public callers receive a copy. This removes repeated RNG and allocation without changing team scoring or recommendations.
- Verified identical full recommendation output against the previous implementation on the real save for grass, fire and water; all 18 types also ran on the real save. All JavaScript passed `node --check`; wake-lock and background pause tests passed.
- `test-performance-lifecycle.cjs` fails its existing blanket `.click()` assertion against `game.js`; no changes were made to that file. The 0.4.9 planner auto-resume and HUD pause code remain in place.
- Incomplete: Underground pre-departure simulation/ETA, Candy Factory countdowns, Battle Tower simulation/team/ETA, and nursery max-level countdown with external family bonuses. The existing estimates do not model the required timing or family XP accurately enough to present as completed. No game save was modified. This round is not release-ready.
