'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403','grad-view403'])require('../chrome/'+f+'.js');
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])D[n]=require('../chrome/data/'+n+'.json');
const {PCP:P,PCC:C,PCB:B,PCF:F,PCGraduate:G,PCGraduateView:V}=global;
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);
const mon=(i,s=1,l=98)=>({u:'unit-'+i+'-'+s,i,l,r:5,s,w:'box',taste:{n:0,h:'atk',up:{spa:3},sw:{}}});
const day=P.ugDate();
for(const [n,mult] of [[0,1],[1,1.012608],[5,1.0592],[12,1.125952],[17,1.162112],[25,1.2]]){
  const taste={up:{spa:n},h:'atk'};
  for(const fn of [F.tasteMult,B.tasteMult]){
    assert.equal(fn(taste,'spa'),mult);assert.equal(fn(taste,'atk'),.8);assert.equal(fn(taste,'hp'),1);
  }
}
let n=0;
for(const i of Object.keys(D.species.sp).map(Number)){
  const t=[mon(i,0),mon(i,1)];
  for(const legal of [B.legal,F.legal]){
    assert(!legal([t[0],{...t[0],u:'duplicate'}]));
    assert(!legal([t[0],{...t[1],u:t[0].u}]));
    assert.equal(legal(t),C.teamLegal(t,C.BOSSRULE.plain),'form '+i);
  }
  if(F.legal(t))n++;
}
assert.equal(n,809);
for(const legal of [B.legal,F.legal]){
  for(const ids of [[49305,49317],[64601,64602],[644,64601],[643,64602],[74601,71301],[74601,460]])assert(!legal(ids.map((i,j)=>mon(i,j))));
  assert(legal([mon(483,1),mon(483,0)]));
}
const mons=[483,716,64601,486,74601,382,471,365,144,638,639,640,647,68,620,534,448,106,107,539,214,297,257,286].flatMap(i=>[mon(i),mon(i,0)]);
const snap={seed:{id:1,since:2},mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{},under:{gems:{}},eventTeams:{bloc:mons.slice(0,4).map(m=>m.u)}};
const own=G.owned(snap,F.available141);
assert.equal(own.byKey.size,mons.length);
assert.equal(own.byKey.get('483:0').m.s,0);
assert(!G.qualified(mons[0],'spa'));
assert(G.qualified(G.target(mons[0],'spa'),'spa'));
const table=G.collect([[483,'spa',1],[716,'atk',1]],D.whole403);
assert.deepEqual(table.map(G.key),['483:1','483:0','716:1','716:0']);
const rows=table.map(m=>G.describe(m,own,D.whole403)),byKey=new Map(rows.map(x=>[x.key,x]));
assert.deepEqual(G.trainablePairs([rows[0]],[],byKey,[],0).map(x=>x.key),['483:1','483:0']);
const ids=[483,483,716,64601,486,382],byUid=new Map(mons.map(m=>[m.u,m]));
const base=[483,716,64601,486,74601,382].map(i=>mon(i).u);
const ts=F.shortlist314(snap,{team:base,type:'dragon',maxDex:721},{ids},day);
assert(ts.some(t=>t.includes(mon(483).u)&&t.includes(mon(483,0).u)));
assert(ts.every(t=>F.legal(t.map(u=>byUid.get(u)))));
for(const mode of ['bloc','candy']){
  const j={kind:mode,day,arg:mode==='bloc'?217:'dragon',boss:217,taste:'atk',used:0,left:2,snap};
  const s=structuredClone(snap);s.items['taste-dry']=23;s.mons[0].x=23;s.wildN=28;s.money=600;
  s.mons[0].taste={sw:{},up:{spa:3},h:'atk',n:0};
  assert.equal(V.signature(j),V.signature({...j,snap:s}));
  const changed=structuredClone(s);changed.mons[0].taste.up.spa=4;
  assert.notEqual(V.signature(j),V.signature({...j,snap:changed}));
  assert.notEqual(V.signature(j),V.signature({...j,snap:{...s,seed:{id:2,since:2}}}));
  assert.notEqual(V.signature(j),V.signature({...j,left:1,used:1}));
  const r=G[mode](j,D);
  assert(r.now&&r.reference&&r.rows.length>1);
  const legal=mode==='bloc'?B.legal:F.legal;
  assert(legal(r.now.team)&&legal(r.reference.team));
  const sim=G[mode]({...j,snap:{...snap,mons:[]}},D);
  assert.deepEqual(sim.reference,r.reference);
  const all=[...r.rows,...r.alternates];
  for(const x of [...all,...r.joint,...r.route]){
    if(!x.after)continue;
    assert(legal(x.after.team));
    for(const k of x.keys)assert(x.after.team.some(m=>G.key(m)===k),'mandatory member '+k);
    assert(Math.abs(x.after.score-x.baseline.score-x.after.gain)<1e-9);
    if(x.modeled)assert(!x.paid);
  }
  const keys=r.rows.slice(1,4).map(x=>x.key);
  const joint=G[mode]({...j,picks:keys},D).chosen;
  assert.deepEqual(joint.keys,keys);
  if(joint.after)assert(keys.every(k=>joint.after.team.some(m=>G.key(m)===k)));
  else assert(['conflict','unused'].includes(joint.reason));
  const proof={kind:mode,day,arg:j.arg,taste:j.taste,score:r.now.score,team:r.now.team.map(m=>m.u),sig:P.eventSignature(snap,mode),used:0,n:32,at:Date.now()};
  assert(P.checkedTeam403(snap,mode,j.arg,j.taste,proof));
  assert(!P.checkedTeam403(changed,mode,j.arg,j.taste,proof));
  assert(!P.checkedTeam403(snap,mode,j.arg,j.taste,{...proof,team:['ref:0',...proof.team.slice(1)]}));
  if(mode==='candy')assert(!P.checkedTeam403(snap,mode,j.arg,j.taste,{...proof,n:12}));
}
const orig=F.evalTeam;let fed;
try{
  F.evalTeam=t=>{fed=t;return {avg:1,floors:[1]}};
  const m={...mon(483),taste:{h:'atk',up:{spa:17,spe:2},sw:{}}};
  const old=JSON.stringify(m);F.tasteGain([m],'dragon',()=>0,{today:day});assert.equal(JSON.stringify(m),old);
  assert(fed[0].taste.up.spa>=17&&!(fed[0].taste.up.spa===25&&fed[0].taste.up.spe===25));
}finally{F.evalTeam=orig}
console.log('PASS graduate403 / 909 forms / '+n+' normal+shiny pairs / paid & free controls / paired proof / costs');
