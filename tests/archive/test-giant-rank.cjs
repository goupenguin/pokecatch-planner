// The leaderboard no longer embeds a player's old box or needs a private save.
const assert=require('node:assert/strict');
global.window=global;
require('./giant.js');
const board=PCGIANT_GLOBAL;
assert.equal(board.passengers,0);
assert.equal(board.rows.length,Object.keys(require('./data/species.json').sp).length);
assert.equal(new Set(board.rows.map(x=>x.id)).size,board.totalForms);
assert(board.rows.every(row=>row.shiny&&row.clean<=row.wins&&row.wins<=board.trials));
assert(board.rows.some(row=>row.id===643));
for(let i=1;i<board.rows.length;i++){
  const a=board.rows[i-1],b=board.rows[i];
  assert(a.clean>b.clean||a.clean===b.clean&&(a.seconds??Infinity)<=(b.seconds??Infinity));
}
console.log('PASS: solo leaderboard coverage, ranking and shiny Reshiram');
