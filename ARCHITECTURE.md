# Poke'Catch Planner v4.0.0 — Clean Architecture & Non-Negotiable Contributor Rules

This document defines the mandatory architectural guardrails for **all human and AI contributors** (Carbon, Codex, Grok Bot, Cursor) working on `pokecatch-planner`.

---

## 1. Single Source of Truth Battle Engine (`src/engine/engine-core.js`)
- **ONE battle engine only**: `src/engine/engine-core.js` (aligned 100% to official Poke'Catch `v0.6.31`: Electric paralysis immunity, `TOWER.ABOVE = 10` over-level reserve, `k = 6` fainted-slot stall tie-break, `DUP_XP_GAP_POW = 1.5` duplicate-catch XP, Mega Pidgeot `0.896 / 7.4`, `BlocBoss` `cardStats` zone isolation, and `CONFIG.FRIENDS` `1/15/40/80` tiers).
- **NEVER duplicate engine bundles**: Do NOT reintroduce `candy-engine.js`, `giant-engine.js`, `tower-engine.js`, or `sim-engine.js`. `scripts/build.cjs` and `scripts/verify-release.cjs` hard-fail if duplicate engines exist.
- **ONE resident compute worker**: `src/workers/sim-worker.js` (hosted via `src/workers/offscreen.html` on Chrome MV3 and background worker on Firefox MV2), communicating exclusively via typed actions in `src/bridge/actions.js`.

## 2. Strict Single-Ownership DOM Rendering (`SLOT_REGISTRY`)
- Every embedded card mounted inside a native Poke'Catch screen (`#screen-team`, `#screen-adventure`, `#screen-map`, `#screen-raid`, `#screen-tower`, `#screen-underground`, `#screen-pension`, `#screen-casino`, `#screen-trade`, `#evt-pick`) MUST be registered in **`SLOT_REGISTRY` (`src/content/native-cards.js`)** with **exactly ONE owner**.
- **NEVER remove-and-reinsert another module's DOM** (eliminates the legacy POK-94 `game.js` vs `hitech319.js` `raid8` ~326px jump). Update mounted slots idempotently via content-fingerprint diffing.
- **Fixed-height single-line HUD (`src/content/hud.js`)**: Never inject dynamic `padding-bottom` onto game containers, never toggle HUD between 1 and 2 lines, and NEVER apply `pointer-events: none` or bare `.evt-pick` lockout selectors.
- **Zero-CLS Pokémon sprites (`src/ui/mon-icon.js`)**: Always render Pokémon sprites through `PCP_MON_ICON` with explicit `width` and `height`, `loading="lazy"`, `decoding="async"`, and `image-rendering: pixelated`.

## 3. Delete / Merge Before Adding — Zero Legacy Parallel Paths
- **Zero parallel monoliths**: Never revive `game.js`, `hitech319.js`, `app.js`, or numbered patch functions (`*169`, `*319`, `*321`).
- **Zero 8-Hour Full-Auto AFK code**: The old 8-hour Full-Auto AFK module is permanently removed. Keep only read-only planning, deterministic PRNG helpers, and the user-triggered Casino Auto Slot Machine (`src/content/slot-turbo.js` + `src/core/casino-slot-planner.js`).
- **Keep `src/` strictly runtime-only**: Put all tests in `tests/` and build/verification tooling in `scripts/`.
- **Strict Read-Only Save Safety**: Read `gachamon-save-v1` via `src/core/save-slim.js` and back up locally via `src/storage/local-vault.js`. **NEVER** write to `gachamon-save-v1` and **NEVER** execute remote JavaScript (`src/core/remote-config.js` accepts validated JSON data/theme tokens only).

## 4. Volatile Combat-Tick Cache Isolation & Concrete Rewards
- Domain fingerprints in `src/core/result-cache.js` MUST exclude volatile per-battle fields (`money`, `battles`, `wildN`, `readAt`, intra-level `xp` / `x`) so 1–2.8s combat ticks cause **0 solver recomputations**.
- Heavy background precomputation runs through `src/core/idle-scheduler.js`, yielding immediately on any pointer/touch/key interaction and respecting low discharging battery.
- All cultivation and solver UIs MUST display **concrete reward deltas** (exact Pokéblocks, Mystery Candies, Rare/XP Candies, Battle Tower reward tiers, or `当前胜率 X% → 胜率 Y% (+Z%)`), NEVER vague abstract score numbers.

## 5. Mandatory Release Gates & 3-Viewport QA
Before any release:
1. Run `node scripts/build.cjs` and `node scripts/verify-release.cjs` — verifying all **3 artifacts**:
   - `pcplanner-chrome.zip` (`dist/chrome`, Chrome MV3 `4.0.0`)
   - `pcplanner-firefox-android-nightly.xpi` (`dist/firefox`, Firefox MV2 `4.0.0`, `gecko >= 142.0`)
   - `pcplanner.user.js` (single-file Tampermonkey / Violentmonkey userscript `4.0.0`)
2. Run `node tests/m0-m2.test.cjs`, `node tests/perf-benchmark.test.cjs`, and `node tests/batch-b-m3-m7.test.cjs` (all must pass 100%).
3. Perform 3-viewport real-save visual QA across Desktop (`1280×800`), Tablet (`820×1180`), and Phone (`390×844`) verifying zero layout jump and zero overlap with native controls.
