'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync('chrome/game.js','utf8');

assert.match(src,/const ugTeamStateSig689=s=>JSON\.stringify\(\[/,
  'underground pending-save guard must have a dedicated team-state signature');
assert.match(src,/Object\.entries\(s\?\.eventTeams\|\|\{\}\)\.sort/,
  'team signature must include every native event-team reservation');
assert.match(src,/s\?\.under\?\.slots\|\|\[\]/,
  'team signature must include underground slot receipts');
assert.match(src,/\[m\?\.u,m\?\.w,m\?\.l,m\?\.i,m\?\.r,!!m\?\.s\]/,
  'team signature must include availability and battle-input identity');
assert.match(src,/const pendingUgTeamsChanged689=\(\)=>/,
  'pending save must be compared before reusing the visible route');
assert.match(src,/if\(!pendingUgTeamsChanged689\(\)\)return;/,
  'unchanged pending saves may keep the visible route');
assert.match(src,/ugRequested=true;localDayPlan=null;reviewPlan739=null;ugShared8=null;offer8=null;/,
  'changed pending saves must clear the trusted route and offer together');
assert.match(src,/if\(plannedRows\.length>\(roster\.runs\|\|0\)\)/,
  'a route longer than the acknowledged remaining count must trigger a replan');
assert.match(src,/地下派遣次数正在同步，旧路线已作废，等待完整重算/,
  'the UI must explain why a temporarily shorter route is withheld');
assert.doesNotMatch(src,/if\(saveApplied!==saveSequence&&saveSnapshot&&lastUgRoster\?\.day===PCP\.ugDate\(\)&&\s*!conflict103\(\)&&document\.querySelector\('\#ug-root \[data-pcp-ug-route\]'\)\)return;/,
  'old unconditional stale-route early return must be gone');
console.log('PASS underground pending-save replan guard');
