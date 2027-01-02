'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','compute'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species ug rewards story xp live taste evo bloc moves'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCC.setData(D);PCJ.setData(D);

const seed={id:'yield-test',since:12};
const base={
  seed,
  story:{chapter:100,unlocked:101,badges:['Maître Kalos']},
  travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
  under:{day:PCP.ugDate(),sent:3,seq:123,seqKnown252:true,extra:0,used:{},slots:[],next:['dark']},
  mons:[445,149,373].map((i,j)=>({u:'u'+j,i,l:65,r:1,s:false,x:j?0:728957,w:'box'}))
};
const rules=PCC.candyRules(base);
const sh=()=>({...PCC.shinyCtx(base),ugXp123:rules,ugActors689:new Map()});
const run=xp=>{
  const team=base.mons.map(m=>({...m}));
  team[0].x=xp;
  return PCC.ugFixed252('dark',team,sh(),1,seed,123,false,{});
};

const before=run(728957),after=run(728958);
assert.equal(before.floor,39,'baseline fixed replay');
assert.equal(after.floor,52,'one XP point crosses the fixed replay outcome');
assert.notEqual(after.floor,before.floor);

// The proof interval is retained for diagnostics, but exact XP is the cache
// identity. A warm route must be rejected even when the new value lies inside
// the old interval reported by the worker.
const snap=structuredClone(base);
const roster=PCP.ugRoster(snap);
const entry={
  fixedPlan252:{xpWindows689:before.xpWindow},
  search:{checkedXp689:before.xpWindow.map(w=>[w.u,w.l,w.i,w.r,w.s]),
    checkedXpValue689:Object.fromEntries(before.xpWindow.map(w=>[w.u,w.startX]))},
  route:[{fixed252:true,team:['u0','u1','u2']}]
};
assert.equal(roster.freshXp646(entry),true,'unchanged checked XP accepts the route');
const changed=structuredClone(snap);
changed.mons[0].x=728958;
assert.equal(PCP.ugRoster(changed).freshXp646(entry),false,
  'one-point checked XP change rejects the old route');
console.log('PASS UG-XP-THRESHOLD 728957→728958',JSON.stringify({before:before.floor,after:after.floor}));
