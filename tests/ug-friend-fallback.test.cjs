'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const game = fs.readFileSync(path.resolve(__dirname, '../chrome/game.js'), 'utf8');
const core = fs.readFileSync(path.resolve(__dirname, '../chrome/core.js'), 'utf8');
const compute = fs.readFileSync(path.resolve(__dirname, '../chrome/compute.js'), 'utf8');

// The friend bridge is an optional optimisation. A timeout or a rejected
// bridge must leave a usable owned-team plan and a visible retry state.
assert.match(game, /const UG_FRIEND_WATCHDOG709=rosterWait709\+1200/);
assert.match(game, /settleRosterProbe709\(probe,'timeout'\)/);
assert.match(game, /settleRosterProbe709\(probe,'error'\)/);
assert.match(game, /const compared=await pending\.done/);
assert.match(game, /好友列表暂不可用，保留自有队继续配队/);
assert.match(game, /state709==='timeout'.*好友列表超时 · 已保留自有队，可直接派出/);
assert.match(game, /const ownedOnly=!anyOrigGuest&&rows\.every/,
  'owned-only batches must bypass the friend bridge');
assert.match(game, /if\(!ownedOnly\)\{[\s\S]*?if\(!memList0&&Date\.now\(\)>=rosterDeadline\)throw Error\('好友列表未加载完成/,
  'friend timeout must not abort an owned-only batch');
assert.match(game, /if\(!ownedOnly&&\(navigator\.onLine===false\|\|window\.ONLINE===0\)\)/,
  'offline friend state must not abort an owned-only batch');
assert.match(game, /已核对自有队，好友列表不可用不阻断派出/,
  'owned-only fallback must be visible');

// A few points of XP without a level transition do not invalidate the route.
// Level, species, rank and shiny state remain part of the fixed-route key.
assert.match(core, /rows\.push\(\[m\.u,m\.l,m\.i,m\.r,!!m\.s\]\)/);
assert.match(core, /m\.l===row\[1\].*m\.i===row\[2\].*m\.r===row\[3\]/);
assert.match(compute, /search\.checkedXp689\.push\(\[m\.u,m\.l,m\.i,m\.r,!!m\.s\]\)/);

console.log('PASS underground friend timeout fallback and level-threshold recalculation contract');
