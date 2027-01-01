'use strict';
const assert=require('node:assert/strict');
global.window=global.self=global;
for(const file of ['combat-core569','core','calc','raid417','boss-calc584'])require('../chrome/'+file);
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,R=PCMega417,BC=PCBossCalc584;
C.setData(D);
const mons=[248,473,461,464,471,131,68,493,49317].map((i,j)=>({i,u:'a'+j,l:96,r:4,s:1,w:'box'}));
const world={n:9,types:['fire','water','fairy'],second:true,caught:true,hpx:[2,3,1.45,1.65]};
const s={client640:true,client641:true,seed:{id:'fixture',since:1},mons,team:mons.slice(0,6).map(m=>m.u),
  world736:world,elite:{493:{t:3,ed:9}},dexCaught:[493],dexShiny:[],under:{slots:[]}};
const patch=x=>({...s,world736:{...world,...x}});
const key=x=>R.signature(x,493,PCP.ugDate());
const orig=JSON.stringify(s);
assert(!PCP.megaIds417.includes(493));
assert(key(s),'Arceus needs a separate six-stage raid comparison');
assert.equal(key(s),key({...s,readAt:123,mons:mons.map(m=>({...m,x:80}))}));
for(const x of [patch({n:10}),patch({hpx:[1,4]}),patch({live:['water','fairy','fire']}),patch({types:['dragon','water','grass']}),
  {...s,elite:{493:{t:4,ed:9}}},{...s,under:{slots:[{mons:['a0']}]}},{...s,seed:{id:'other',since:2}}]){
  assert(key(x));assert.notEqual(key(x),key(s));
}
const hidden=[patch({stage:'over'}),patch({stage:'gone'}),patch({stale:true}),patch({stage:'capture',captureEnd:1}),
  patch({first:Date.now()-200*864e5}),patch({types:['fire',null,null],type:'fire'}),patch({types:null,type:'fire'}),{...s,world736:null}];
for(const x of hidden){
  assert.equal(key(x),'');
  assert.equal(C.arcRaid873(x).stage,'normal');
  const args={bid:493,snap:x,C,D,samples:64,slots:mons.slice(0,6).map(m=>({uid:m.u,species:m.i,level:m.l,rank:m.r,shiny:true}))};
  assert.equal(BC.simulateTeam({...args,mode:'elite5'}).ok,false);
  assert.equal(BC.simulateTeam({...args,mode:'normal'}).ok,true);
}
assert.equal(key({...s,client640:false}),'');
assert.equal(C.arcRaid873(s).stage,'4');
assert.equal(C.arcRaid873(patch({n:10})).stage,'1');
assert.equal(C.arcRaid873({...s,elite:{493:{t:5,ed:9}}}).stage,'capture');
const sh=C.shinyCtx(s);
C.setTiers(s);
const run=(data,team=mons.slice(0,6))=>{
  C.setTiers(data);
  return [...C.trials304(493,data,sh,team,mons,null,true)];
};
const rows=run(s);
assert(R.validRows(rows,s,true,493));
assert.equal(C.zoneInfo(493).tier,4);
for(const [idx,row] of rows.entries()){
  assert.equal(row.roster.length,6);
  assert(!row.roster.some(m=>PCP.isGod736(m.i)));
  assert.equal(row.base.samples,4000);
  C.setBattleMode(493,Math.min(idx+1,5),idx===5);
  const check=C.raidReplay91(493,row.roster,sh);
  assert.deepEqual(row.base.streams,check.streams);
  assert.equal(row.base.trial.hp,check.trial.hp);
}
const bad=structuredClone(rows);bad[0].roster[0]=mons[7];
assert.equal(R.validRows(bad,s,true,493),false);
assert(run(s,[mons[7],...mons.slice(1,6)]).every(r=>!r.current));
const changed=run(patch({hpx:[3,4]}));
assert(changed[0].base.trial.hp>rows[0].base.trial.hp);
assert(changed[5].base.trial.hp>rows[5].base.trial.hp);
const guest='f:example:1',loan={i:149,l:100,r:5,s:1},five=mons.slice(0,5);
const borrowed={...s,story:{unlocked:101},mons:five,eventTeams:{'zone:493':[...s.team.slice(0,5),guest]},
  zoneCopies507:{day:PCP.ugDate(),copies:{[PCP.inputHash(guest)]:loan}}};
const preset=C.zoneTeam164(borrowed,C.raidIds417(borrowed,493),493,1);
assert.equal(preset.length,6);assert(preset[5].borrowed);
C.setTiers(borrowed);
const borrowedRows=[...C.trials304(493,borrowed,C.shinyCtx(borrowed),preset,five,null,true)];
assert(R.validRows(borrowedRows,borrowed,true,493));
assert(borrowedRows.every(row=>row.roster[5].borrowed&&row.current&&row.base.samples===4000));
const expired={...borrowed,zoneCopies507:{...borrowed.zoneCopies507,day:'2000-01-01'}};
assert(!R.validRows(borrowedRows,expired,true,493));
assert.notEqual(key(borrowed),key(expired));
const fake=structuredClone(borrowedRows);fake[0].roster[5].i=68;
assert(!R.validRows(fake,borrowed,true,493));
assert.equal(JSON.stringify(s),orig);
console.log('PASS ARC873 six 4,000-battle replays, fresh editions, hidden/stale data, roster, borrowed slots and cache isolation');
