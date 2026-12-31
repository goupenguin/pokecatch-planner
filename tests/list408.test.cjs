'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403','grad-view403'])require('../chrome/'+f+'.js');
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug'])D[n]=require('../chrome/data/'+n+'.json');
const {PCP:P,PCC:C,PCB:B,PCF:F,PCGraduate:G,PCGraduateView:V}=global;
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);
const mons=[483,716,64601,486,74601,382,471,365,144,638,639,640,647,68,620,534,448,539,214,297,257,286,73821].flatMap(i=>[0,1].map(s=>({u:'unit-'+i+'-'+s,i,s,l:95,r:4,w:'box',taste:{n:3,h:'atk',up:{spa:3},sw:{}}})));
const snap={seed:{id:1,since:2},mons,dexShiny:[],dexCaught:[],autoSwitch:true,story:{chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},items:{},under:{gems:{}},eventTeams:{}};
const snap640={...snap,client640:true};
const day=P.ugDate(),wh=D.whole403;
for(const i of [493,...Array.from({length:17},(_,i)=>49301+i)]){
 assert(G.open408({i,s:0},wh));assert(!G.open408({i,s:1},wh));
 assert(G.open408({i,s:0},wh,false,snap640));assert(G.open408({i,s:1},wh,false,snap640));
}
assert(G.open408({i:90125,s:0},wh));assert(!G.open408({i:90125,s:1},wh));
assert(G.open408({i:90125,s:0},wh,false,snap640));assert(!G.open408({i:90125,s:1},wh,false,snap640));
for(const i of [90025,90225])for(const s of [0,1]){
 assert(!G.open408({i,s},wh));assert(!G.open408({i,s},wh,true,snap640));
}
for(const i of [71501,71502,73811,73841,77191])for(const s of [0,1]){
 assert(!G.open408({i,s},wh));assert(!G.open408({i,s},wh,false,snap640));
 assert(G.open408({i,s},wh,true));assert(G.open408({i,s},wh,true,snap640));
}
for(const i of [73801,73821,73831,384,74601,716])for(const s of [0,1]){
 assert(G.open408({i,s},wh));assert(G.open408({i,s},wh,false,snap640));
}
for(const kind of ['candy','bloc']){
 const j={kind,day,arg:kind==='bloc'?217:'dragon',boss:217,taste:'atk',used:0,left:2,snap};
 assert.equal(V.signature(j),V.signature({...j,includeFuture:false}));
 assert.notEqual(V.signature(j),V.signature({...j,includeFuture:true}));
 const r=G[kind](j,D),catalog=G[kind]({...j,includeFuture:true},D);
 assert(r.rows.length>=10&&catalog.rows.length>=10);
 assert.equal(r.route.length,0);assert.equal(r.chosen,null);
 // Since 453 the bloc panel also shows automatic, paired comparisons.
 if(kind==='bloc'){
  assert.deepEqual(r.joint.map(x=>x.keys),r.focus453.slice(1).map((_,i)=>r.focus453.slice(0,i+2)));
  for(const x of r.joint)assert(x.keys.every(k=>x.after.team.some(m=>G.key(m)===k)));
 }else assert.equal(r.joint.length,0);
 assert.deepEqual(r.now,catalog.now,'switch must keep the live baseline');
 assert.equal(new Set(r.rows.map(x=>x.key)).size,r.rows.length);
 assert(r.rows.some(x=>x.now)&&r.rows.some(x=>!x.now));
 assert(r.rows.some(x=>x.s)&&r.rows.some(x=>!x.s));
 assert(r.reference.team.every(m=>G.open408(m,wh)));
 for(const x of r.rows){
   assert(G.open408(x,wh));assert(x.after.team.every(m=>G.open408(m,wh)));
   assert(x.after.team.some(m=>G.key(m)===x.key));
   assert.equal(x.after.n,r.now.n);
 }
 assert(catalog.rows.some(x=>!G.open408(x,wh)));
 if(kind==='candy'){
  assert(catalog.rows.some(x=>x.s&&x.i===49317));
  assert(r.rows.some(x=>x.i===49317&&!x.s));
  const plan=G.compare405(r,snap);assert.equal(plan.groups.size,r.rows.length);
  assert([...plan.before].every(row=>row.team.every(m=>!String(m.u).startsWith('ref:'))));
  assert(!G.candy({...j,picks:['49317:1','716:1']},D).chosen,'never silently shorten a requested team');
  const j640={...j,snap:snap640};
  assert.notEqual(V.signature(j),V.signature(j640));
  const r640=G.candy(j640,D);
  assert(r640.rows.some(x=>x.i===49317&&x.s),'0.6.40/0.6.401 opens shiny Arceus forms');
  assert(r640.rows.every(x=>G.open408(x,wh,false,snap640)&&x.after.team.every(m=>G.open408(m,wh,false,snap640))));
  assert(!G.candy({...j640,picks:['71501:1','716:1']},D).chosen,'never silently shorten a closed mega-raid pick');
 }
}
console.log('PASS 408 / eligible forms, both scopes, one ranked list, same live baseline, paired comparisons without a manual selection');