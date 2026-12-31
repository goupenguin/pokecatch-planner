'use strict';
// Run with a pinned public 0.6.401 bundle. All progress is synthetic.
const assert=require('node:assert/strict'),path=require('node:path');
const file=path.join(process.env.PCP_DIST633||'dist','public-0640-app.js');
const client=require('./client673.cjs').client(file);
assert.equal(client.version,'0.6.401');
global.self=global;
require('../chrome/core.js');
const w=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
const G=w.Game;
G.load();
const ids=Object.keys(G.DEX).map(Number);
const roles=new Set();
for(const [badges,unlocked,to] of [
  [[],0,[]],[['Forêt'],55,['johto']],[['Maître Johto'],83,[]],
  [[],84,['kalos']],[['Forêt','Maître Hoenn'],101,[]],
  [['Forêt','Maître Sinnoh'],101,['kalos']],[['Forêt','Maître Unys'],83,['kalos']]
]){
  G.S.adv={badges,unlocked,gifts:{}};
  G.S.travel={to};
  for(const region of w.STORY.REGIONS)if(region.key)region.open=region.key==='kanto'||to.includes(region.key);
  const s=PCP.slim(G.S,{client640:true});
  let count=0;
  for(const id of ids){
    const role=G.supportKey(id),effect=PCP.wildSupport753(s,id);
    assert.equal(!!effect,!!role,JSON.stringify({badges,unlocked,to,id,role,effect}));
    if(role){roles.add(role);count++}
    if(role==='seek')assert(effect.startsWith('带回'));
    if(G.DEX[id]?.mega)assert(!effect);
  }
  console.log(client.version,unlocked,to.length,ids.length,count);
  if(unlocked===101&&to.includes('kalos'))assert.equal(count,65);
}
assert.equal(roles.size,18);
console.log('PASS',roles.size,'support categories, 7 progression states, all wild forms');