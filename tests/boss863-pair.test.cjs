'use strict';
// BOSS863 regression checks. Synthetic offline data only.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..');
const read=rel=>fs.readFileSync(path.join(ROOT,rel),'utf8');
const json=rel=>JSON.parse(read(rel));
const ctx=vm.createContext({console,Math,Date,Number,Object,Array,Map,Set,WeakMap,WeakSet,RegExp,JSON,Error,TypeError,
  Float32Array,Float64Array,Int32Array,Uint8Array,Uint16Array,Uint32Array,performance,setTimeout,clearTimeout});
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
for(const f of ['combat-core569.js','core.js','calc.js','boss-calc584.js'])
  vm.runInContext(read('chrome/'+f),ctx,{filename:f});
const D=Object.fromEntries('meta species boss bloc moves guides live mega ug xp taste wx'.split(' ').map(k=>[k,json('chrome/data/'+k+'.json')]));
const C=ctx.PCC,BC=ctx.PCBossCalc584;
C.setData(D);
const snap={seed:{id:42,since:1000},story:{unlocked:95,chapter:90,badges:['Maître Kanto','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos']},
  dexCaught:[150,248,257,376,384,445,448,491,635,717],dexShiny:[248,445,448,635],elite:{150:{t:2}},
  mons:[{u:'m1',i:248,l:85,r:2,s:0,w:'box',b:[]},{u:'m2',i:635,l:82,r:2,s:1,w:'box',b:[]},{u:'m3',i:445,l:88,r:3,s:1,w:'box',b:[]},
    {u:'m4',i:376,l:86,r:2,s:0,w:'box',b:[]},{u:'m5',i:448,l:84,r:2,s:1,w:'box',b:[]},{u:'m6',i:257,l:80,r:1,s:0,w:'box',b:[]}]};
C.ensureTiers(snap);
const full={team:['m1','m2','m3','m4','m5','m6'],win:.82,trial:{n:2000,wins:1640}};
assert.equal(BC.cachedBossPlanReady584(full),true);
for(const bad of [
  {...full,quick:true}, {...full,partial:true}, {...full,first:true}, {...full,stale:true},
  {...full,altQuick:true},
  {...full,anyBusy:true,alt:{team:full.team,win:.8,trial:{n:2000,wins:1600},quick:true}},
  {...full,anyBusy:true,alt:{team:full.team,win:.8,trial:{n:2000,wins:1600},partial:true}},
  {...full,anyBusy:true,alt:{team:full.team,win:.8,trial:{n:2000,wins:1600},stale:true}},
  {...full,anyBusy:true,alt:null}
])assert.equal(BC.cachedBossPlanReady584(bad),false,JSON.stringify(bad));
assert.equal(BC.cachedBossPlanReady584({...full,anyBusy:true,alt:{team:full.team,win:.81,trial:{n:2000,wins:1620}}}),true);
console.log('PASS 1/2 cached BOSS plan gate rejects quick/partial/stale main and reserve results');

// Exercise the actual one-click fill path. A quick cached plan must fall back
// to the live shortlist, while a completed plan may be copied directly.
const originalTeam=C.bossTeam;
const fallback=snap.mons.slice().reverse();
C.bossTeam=()=>({team:fallback});
const ctx0={SNAP:snap,C,D,SH:C.shinyCtx(snap),nm:id=>D.species.sp[id]?.n||String(id),PCP:{ugOwner:()=>''},
  bossPlanFor:()=>({...full,quick:true})};
const entry=BC.listBosses(D,C,snap,ctx0.nm).find(x=>x.bid===150);
BC.openWith(ctx0,150,entry.defaultMode);
assert.equal(BC._state.slots.map(x=>x?.uid).join(','),fallback.map(x=>String(x.u)).join(','),'quick cache must not be copied');
ctx0.bossPlanFor=()=>({...full});
BC.openWith(ctx0,150,entry.defaultMode);
assert.equal(BC._state.slots.map(x=>x?.uid).join(','),full.team.join(','),'completed cache should be copied');
const reserve={...full,team:full.team.slice(2).concat(full.team.slice(0,2))};
for(const [plan,expected] of [
  [{...full,anyBusy:true,alt:reserve},reserve.team],
  [{...full,anyBusy:true,alt:{...reserve,first:true}},fallback.map(m=>m.u)],
  [{...full,anyBusy:true,alt:null},fallback.map(m=>m.u)],
  [{...full,partial:true},fallback.map(m=>m.u)],
  [{...full,stale:true},fallback.map(m=>m.u)],
  [{...full,win:1,trial:null},fallback.map(m=>m.u)],
  [{...full,trial:{n:2000,wins:1999}},fallback.map(m=>m.u)],
  [{...full,anyBusy:true,alt:{...reserve,trial:{n:2000,wins:2001}}},fallback.map(m=>m.u)]
]){
  BC.openWith({...ctx0,bossPlanFor:()=>plan},150,entry.defaultMode);
  assert.equal(BC._state.slots.map(x=>x?.uid).join(','),expected.join(','));
}
C.bossTeam=originalTeam;
console.log('PASS 2/2 one-click fill falls back until the cached plan is fully verified');
