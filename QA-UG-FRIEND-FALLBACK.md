# Underground friend fallback and replan QA

## Scope

This note covers the 2027-01-02 repair for underground friend lookup, route
reuse after small XP changes, and stale route prevention while a native save is
still pending.

## Automated results

- `node tests/ug-friend-fallback.test.cjs` passed.
- `node tests/ug-pending-replan.test.cjs` passed.
- `node tests/plan646-ug-reuse.test.cjs` passed.
- `node tests/plan673-ug-index.test.cjs` passed.
- `node tests/plan665-ug-comparison.test.cjs` passed.
- `node tests/vx617-joint-watchdog.test.cjs` passed, including Chromium and
  Firefox synthetic bridge timeout cases and the 91.7% A/B lookup reduction.
- `node tests/ug-batch848.test.cjs` passed.
- `node tests/ug689-first.test.cjs` and `node tests/ug689-joint.test.cjs`
  passed.

## What the repair guarantees

- A friend bridge rejection or timeout settles the probe and leaves a visible
  retry state. A verified owned-team plan can continue through preparation.
- A fractional XP change that leaves level, species, rank, and shiny state
  unchanged reuses the route. A level, species, rank, or shiny change expires
  it.
- While a save is pending, a changed underground availability signature clears
  the old offer and waits for the acknowledged snapshot.
- A route longer than the acknowledged remaining departure count is rejected
  as stale. It is not silently truncated into a shorter offer.
- While an automatic batch owns the native picker, neutral pointer taps and modifier keys cannot trigger manual takeover or click through to the picker close button. Stop and Escape remain the explicit cancellation paths.

## Not yet proven

Playwright is not installed in this environment, so `ug-turbo566.ui.cjs`,
`ug739.ui.cjs`, and the browser scenario for manually removing an unlaunched
member were not run. Real account, real save, physical Android, and real cloud
friend data remain untested. The source-contract tests do not replace those
checks.
