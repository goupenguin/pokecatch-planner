'use strict';
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc','compute','idle416'])require('../chrome/'+f);
const D=Object.fromEntries('species ug rewards story xp live taste evo bloc moves'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const now=Date.parse('2026-12-30T02:15:00+08:00');
Date.now=()=>now;
const base={seed:{id:'route-test',since:12},story:{chapter:100,unlocked:101,badges:['Maître Kalos']},
 travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],dexShiny:[],eventTeams:{},ugGoal:'mega',ugStart:150,
 under:{day:PCP.ugDate(),sent:0,seq:123,seqKnown252:true,extra:3,used:{},best:392,slots:[],regionBlocked:[],next:['ossuary','meteor','flooded','ancient']},
 mons:Array.from({length:1544},(_,j)=>({u:'m'+j,i:1+j*317%721,l:j<90?92:45+j%45,r:j<60?5:j%4,s:j%3===0,w:'box',x:0}))};
const job={k:'ugday',fixed252:true,routeOnly:true};
const item=(s,mode='standard')=>PCPIdle416.route418(s,PCP.ugRoster(s),mode,true,'test');
function solve(s,report){
  PCJ.setData({...D});PCC.ugRouteStage689=report;
  return PCJ.run(job,s,'test');
}
const run=performance.now(),seen=new Set(),calc=PCC.ugFixed252;
PCC.ugFixed252=function(theme,team,...args){team.forEach(m=>seen.add(m.u));return calc.call(this,theme,team,...args)};
const res=solve(base,()=>{}),ms=performance.now()-run;
PCC.ugFixed252=calc;
const entry={tag:'ugday',res},checked=res.search.checkedXp689;
assert(PCPIdle416.usable418(item(base),entry));
assert.deepEqual(new Set(checked.map(r=>r[0])),seen,'include every local candidate');
const selected=new Set(res.route.flatMap(r=>r.team));
const spare=base.mons.find(m=>seen.has(m.u)&&!selected.has(m.u));
assert(spare);
const unused=base.mons.find(m=>!seen.has(m.u));assert(unused);
const choice=base.mons.find(m=>selected.has(m.u));assert(choice);
for(const mon of [spare,choice,unused]){
  const s=structuredClone(base);
  s.mons.find(m=>m.u===mon.u).x=123;
  assert.equal(item(s).basis,item(base).basis);
  assert.notEqual(item(s).key,item(base).key);
  assert.equal(PCPIdle416.usable418(item(s),entry),mon===unused);
  if(mon===unused){
    const fresh=solve(s,null),expected=structuredClone(res);
    delete expected.search.checkedXp689;expected.ugXp646=PCP.ugRoster(s).fixedStamp646();
    assert.deepEqual(fresh,expected,'ignored XP must not affect any reported quantity');
    const old=structuredClone(entry);delete old.res.search.checkedXp689;
    assert(!PCPIdle416.usable418(item(s),old));
  }
}
for(const change of [s=>s.seed.id+='x',s=>s.under.seq++,s=>s.under.sent++,s=>s.ugStart=100,s=>s.ugGoal='money',
 s=>s.mons[0].l++,s=>s.mons[1].w='pension',s=>s.eventTeams['under:1']=['m3'],s=>s.under.used.m5=1]){
  const s=structuredClone(base);change(s);
  assert.notEqual(item(s).basis,item(base).basis);
  assert(!PCPIdle416.usable418(item(s),entry));
}
assert.notEqual(item(base,'deep').basis,item(base).basis);
console.log('PASS full-route equality, simulated reserves, XP, owner, slot, goal, settings, checked',seen.size,'of',base.mons.length,'in',Math.round(ms),'ms');
