'use strict';
const assert=require('node:assert/strict');
global.window=global.self=global;
for(const name of ['combat-core569','core','calc','tower-engine','tower','cf'])require('../chrome/'+name);
const ids=[493,...Array.from({length:17},(_,n)=>49301+n)];
const row=(i,s,r=5)=>({uid:(s?'s':'n')+i,id:i,level:100,rank:r,shiny:s});
function sample(a,b,version='0.6.422'){
 const mons=[...ids.map((i,n)=>row(i,false,n<a?5:4)),...ids.map((i,n)=>row(i,true,n<b?5:4)),
  {...row(493,false,4),uid:'dup',rank:a?5:4},{...row(49317,true),uid:'f:guest',lent:{}}];
 const raw={trainer:{id:'case',since:1},mons,team:[],adv:{chapter:1,unlocked:1}};
 const before=JSON.stringify(raw);
 const snap=PCP.slim(raw,{clientVersion:version});
 assert.equal(JSON.stringify(raw),before);
 return snap;
}
const old=sample(3,2,'0.6.421');
assert.equal(old.god736.bonus,.03);
assert(!old.god736.colours);
for(const [a,b] of [[3,2],[0,0],[1,0],[0,1],[17,18],[18,0],[0,18],[18,18]]){
 const snap=sample(a,b),g=snap.god736;
 const expected=[a,b].map(n=>n===18?.2:n*.01);
 assert.deepEqual(g.colours.map(x=>x.bonus),expected);
 for(const m of g.faces)assert.equal(m.god736,expected[+!!m.s]);
 assert.equal(g.faces.length,37);
}
const s=sample(17,18),swapped=sample(18,17);
assert.notEqual(PCT.signature(s),PCT.signature(swapped));
assert.notDeepEqual(PCP.ugRuleStamp736(s),PCP.ugRuleStamp736(swapped));
const upgrade=m=>({...m,r:5});
const train=PCT.trained736(s,m=>m.u==='n49317',upgrade);
assert.deepEqual(train.god736.colours.map(x=>x.bonus),[.2,.2]);
assert.equal(s.god736.colours[0].bonus,.17);
assert.equal(PCP.auditClient558('/bundle/app.6dc1e3bcd9.js','fee7176d66').version,'0.6.422');
assert(!PCP.clientRules('0.6.423').colourBonus);
console.log('PASS separated 0/1/17/18, duplicates, loan exclusion, legacy, tower promotion, signatures, immutable input');
