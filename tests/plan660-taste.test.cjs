'use strict';
// Exercise the real change handler, simulator and stat modifiers. No game page or account.
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','boss-calc584'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,BC=PCBossCalc584;
C.setData(D);
const mons=[248,473,461,464,471,131].map((i,k)=>({u:'q'+k,i,l:89,r:4,w:'box',s:false}));
mons[0].taste={h:'def',up:{spd:9.0377,spa:1},sw:{},n:1};
mons[1].taste={h:'atk',up:{spa:25},sw:{},n:25};
const snap={seed:{id:'sim660',since:1},mons,dexCaught:[],dexShiny:[],elite:{},team:mons.map(x=>x.u)};
const before=JSON.stringify(snap),SH=C.shinyCtx(snap),ctx={C,D,PCP,SH,SNAP:snap,nm:String,monBy:u=>mons.find(m=>m.u===u)};
const handlers={},root={querySelector(){return null},addEventListener(k,f){handlers[k]=f}};
BC._state.samples=400;
BC.openWith(ctx,145,'normal',mons);
BC._state.friendsStatus='offline';
BC.bindEvents(root,ctx);
const pick=(i,value)=>handlers.change({target:{dataset:{bc584Ts:String(i)},value}});
const current=k=>BC.toSimMember(BC._state.slots[k],k);
const baseWin=BC._state.lastResult.wins;
pick(0,'dry');
assert.equal(current(0).taste.up.spa,25);
assert.equal(current(0).taste.h,'def');
assert.equal(current(0).taste.up.spd||0,0);
assert.match(BC.renderPage(ctx),/酸.*防御/);
const approved={sweet:'spe',spicy:'atk',sour:'def',dry:'spa',bitter:'spd'};
for(const [choice,stat] of Object.entries(approved)){
  pick(2,choice);
  assert.equal(current(2).taste.up[stat],25);
  assert.equal(Object.keys(current(2).taste.up).length,1);
  assert.ok(BC._state.lastResult.ok);
  const expected=mons.map((m,i)=>i===2?{...m,taste:{up:{[stat]:25}}}:i===0?{...m,taste:{h:'def',up:{spa:25}}}:m);
  C.setBattleMode(145,0,false);
  const direct=C.bossWin(145,expected,SH,400);
  C.ensureTiers(snap);
  assert.equal(BC._state.lastResult.wins,direct.trial.wins);
  assert.equal(BC._state.lastResult.dealt,direct.dealt);
}
pick(2,'');
assert.equal(current(2).taste,undefined);
pick(0,'sour');
assert.deepEqual(current(0).taste,mons[0].taste,'cannot feed the negative stat');
pick(0,'bitter');pick(0,'');
assert.deepEqual(current(0).taste,mons[0].taste);
assert.equal(BC._state.lastResult.wins,baseWin);
pick(1,'sweet');
handlers.click({target:{closest:()=>({dataset:{bc584Act:'reset-orig'}})}});
assert.deepEqual(current(1).taste,mons[1].taste);
assert.equal(JSON.stringify(snap),before,'all previews are read-only');
for(const bad of ['sweet',1,true]){
  const slots=BC._state.slots.map(s=>({...s,taste:bad,origTaste:bad}));
  assert.equal(BC.simulateTeam({bid:145,C,D,slots,snap,sh:SH,samples:400}).ok,true);
  assert.equal(C.bossWin(145,mons.map(m=>({...m,taste:bad})),SH,400).trial.n,400);
}
console.log('PASS PLAN660 five tastes, both special stats, dislike, restore, bad legacy values, real 400-trial parity, snapshot unchanged');
