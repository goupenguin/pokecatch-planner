# QA-UG535 - Underground all-owned baseline gate (6.5.86)

## Goal
The underground planner solves the same batch twice. It first solves the all-owned candidate, then the candidate that may use friends. A friend is used only when the mixed candidate is strictly better in the objective order `gain -> floors -> loot`. A tie keeps the all-owned teams. Explicit friend-priority mode keeps the user choice.

## Offline checks
- `node tests/ug-global-gate.test.cjs`
  - Full-batch comparison, not one-bay comparison.
  - Synthetic two-bay case: owned total 22, mixed total 40, so 2 friend cards are used.
  - Synthetic tie keeps 0 friend cards.
  - Explicit friend priority bypasses the maximize-output gate.
- `node tests/ug689-conflicts.test.cjs`
- `node tests/ug689-order.test.cjs`
- `node tests/bonus505.test.cjs` (with the built `dist` tree)
- `node --check chrome/joint-loans.js`
- `node --check chrome/game.js`
- `node scripts/build.cjs`
- `node scripts/verify-release.cjs`

## Rule check
`ugLendPayout440` applies the friend multiplier only to money, shards, and item goals. Geodes, plates, fossils, and depth stay unmultiplied. Underground battle scoring still includes the player's regional shiny-dex bonus and owned Arceus bonus. A borrowed shiny uses the bonus recorded on the friend's card.

## Not tested
No latest private save, real friend list, Android handset, or live dispatch was used. The native game receipt remains authoritative.
