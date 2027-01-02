'use strict';
// Exercise the public roster API on a synthetic box. No player save is required.
const assert=require('node:assert/strict');
const path=require('node:path');
global.self=global.window=global;
const source=process.env.CHROME515||path.resolve(__dirname,'../chrome');
require(path.resolve(source,'core.js'));
const day='2026-12-29';
function fixture(mons){
 return {mons,seed:{id:12,since:1},story:{chapter:94,unlocked:94,badges:[]},
   under:{day,extra:3,sent:0,slots:[],used:{},next:['flooded','dark','crystal','hot'],regionBlocked:[]},
   eventTeams:{'under:0':[],'under:1':[]},items:{}};
}
const mons=Array.from({length:1544},(_,j)=>({u:j+1,i:j%720+1,l:j%95+5,w:'box',r:j%5,s:j%4===0,x:j}));
let reads=0;
const box=new Proxy(mons,{get(src,id){
 if(typeof id==='string'&&/^\d+$/.test(id))reads++;
 return src[id];
}});
const s=fixture(box);
for(let i=0;i<12;i++){
 const r=PCP.ugRoster(s,day);
 assert.equal(r.runs,10);
 assert.equal(r.bayOf('dark'),1);
 assert.equal(r.canPick('dark',1),true);
 assert.equal(r.matches(null,'ugday'),false);
}
const idle=reads;
console.log('12 collapsed views, member reads:',idle);
assert.equal(idle,0,'a collapsed view should not scan the entire box');
const r=PCP.ugRoster(s,day);
assert.equal(r.reason('7',0),null);
assert.equal(reads,mons.length);
const index=r.byUid;
assert(index instanceof Map);
assert.equal(index.size,mons.length);
assert.equal(index.get('7'),mons[6]);
assert.equal(r.byUid,index);
assert.equal(r.available(1).length,1544);
assert.equal(r.pool('dark'),r.available(1));
assert.equal(r.valid([1,'2',3],1),true);
assert.equal(r.valid([1,'1',3],1),false);
assert.equal(reads,mons.length,'public map, pools and eligibility should share one index');
const exhausted=PCP.ugRoster({...s,under:{...s.under,sent:10}},day);
assert.equal(exhausted.runs,0);
assert.deepEqual(exhausted.available(0),[]);
assert.equal(exhausted.valid([1,2,3],0),false);
assert.equal(reads,mons.length,'no candidates required after final launch');
const partial=PCP.ugRoster(fixture([null,undefined,{i:2},mons[0],{...mons[0],u:'1',l:80},mons[1]]),day);
assert.deepEqual([...partial.byUid.keys()],['1','2']);
assert.equal(partial.byUid.get('1').l,80);
assert.equal(partial.available(1).length,2);
assert.match(partial.reason(3,0),/找不到/);
const v=fixture(mons.slice(0,24).map(m=>({...m})));
v.mons[1].w='pension';v.mons[2].w='under0';v.mons[3].w='other';
v.under.used={5:1};v.under.regionBlocked=[6];v.candy={run:{mons:[7]}};
v.under.slots=[{bay:0,theme:'flooded',mons:[3,8],end:Date.now()+40000}];
v.eventTeams={'under:0':[17,18,19],'under:1':[9,10,11],'under:2':[11,12,13]};
v.zoneTeam218=['14'];
const reserved=PCP.ugRoster(v,day);
assert.equal(reserved.canPick('flooded',0),false);
assert.deepEqual([1,2,3,4,5,6,7,8,9,10,11,12,13,14,17].map(u=>!!reserved.reason(u,1)),
 [false,true,true,true,true,true,true,true,false,false,true,true,true,true,false]);
assert.equal(reserved.valid([9,10,15],1),true);
assert.equal(reserved.valid([9,10,15],2),false);
assert.equal(reserved.valid([11,12,13],2),false);
assert.equal(reserved.valid([12,13,15],2),true);
assert.equal(reserved.reason(11,2),'已在其他地下队伍中');
for(let bay=0;bay<4;bay++){
 assert.deepEqual(reserved.available(bay),v.mons.filter(m=>!reserved.reason(m.u,bay)));
 assert.equal(reserved.bayStamp560(bay),PCP.ugRoster(structuredClone(v),day).bayStamp560(bay));
}
const changed=structuredClone(v);
changed.mons[8].x++;
const fresh=PCP.ugRoster(changed,day);
assert.notEqual(fresh.byUid,reserved.byUid);
assert.equal(fresh.byUid.get('9').x,reserved.byUid.get('9').x+1);
assert.equal(fresh.stamp(),reserved.stamp());
// Fixed-route cache identity includes exact XP, even for a same-level change.
assert.notEqual(fresh.fixedStamp646(),reserved.fixedStamp646());
assert.equal(fresh.freshXp646({fixedPlan252:{},ugXp646:reserved.fixedStamp646()}),false);
changed.mons[8].l++;
assert.notEqual(PCP.ugRoster(changed,day).fixedStamp646(),reserved.fixedStamp646());
assert.equal(PCP.ugRoster(changed,day).freshXp646({fixedPlan252:{},ugXp646:reserved.fixedStamp646()}),false);
assert.notEqual(PCP.ugRoster(changed,day).stamp(),reserved.stamp());
const wrong=PCP.ugRoster({...v,seed:{id:20,since:222}},day);
assert.notEqual(wrong.stamp(),reserved.stamp());
const stale=PCP.ugRoster(v,'2026-12-30');
assert.equal(stale.runs,0);assert.match(stale.reason(9,1),/同步/);
console.log('PASS underground lazy lookup, reservations, duplicate IDs, pools, XP, owner and rollover');
