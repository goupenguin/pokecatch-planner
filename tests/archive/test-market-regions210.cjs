// Offline coverage of the six region boundaries in the local (unlinked) view.
const assert=require('node:assert/strict');
global.self=global;require('./core.js');
const D=Object.fromEntries(['species','wild','capture','breed','evo'].map(k=>[k,require('./data/'+k+'.json')]));
const regions=['kanto','johto','hoenn','sinnoh','unova','kalos'];
const counts=[[48,62,36],[83,92,65],[123,150,92],[146,192,120],[185,256,160],[193,279,195]];
for(let n=0;n<6;n++){
 const s={trainer:{id:38,since:45},adv:{unlocked:101},travel:{to:regions.slice(1,n+1)},mons:[],dex:{47901:{n:1,shiny:true},47902:{n:1,shiny:true}}};
 const actual=PCP.tradeReport72(s,D,Date.UTC(2026,11,18,2));
 assert.deepEqual(actual.stats.map(r=>r.size),counts[n]);
 assert.deepEqual(actual.stats.map(r=>r.seen),[0,0,n>=3?1:0]);
 assert.equal(actual.missing.includes(47903),n>=3);
 assert(!actual.missing.includes(47901)&&!actual.missing.includes(47902));
 assert.equal(actual.stats[2].attempt,.1*Math.max(.15,(n>=3?1:0)/counts[n][2]));
}
console.log('PASS 6 regional pools and same-species coverage for distinct shiny forms');
