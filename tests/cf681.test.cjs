'use strict';
// Offline, synthetic teams only. The earlier UID is deliberately the weaker one.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.self=global;
for(const f of ['core','calc','combat-core569','cf','graduation403','grad-view403'])require('../chrome/'+f+'.js');
const D=Object.fromEntries(['species','bloc','moves','evo','live','taste','shortlist403','whole403','endgame565','candy-best'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const F=PCF,P=PCP,G=PCGraduate,day='2026-12-29',type='steel',eg=D.endgame565;
PCC.setData(D);F.set(D.bloc,D.moves,D.species,D.evo);
const mk=(u,i,r,s=0)=>({u,i,s,w:'box',l:100,r,taste:{up:{[eg.tastes[i]?.[0]||'spa']:25},h:eg.tastes[i]?.[1]||'atk'},b:[]});
const mons=[mk('a',64602,5),mk('b',73831,0),mk('c',382,5),mk('d',642,5),mk('e',641,5),mk('f',250,5),mk('z',73831,2,1)];
const old=mons.slice(0,6).map(m=>m.u),next=old.with(1,'z');
const snap={seed:{id:681,since:1},mons,story:{unlocked:101,chapter:83,badges:['Maître Hoenn','Maître Kalos']},
  program8:{day,candy:type},items:{},under:{slots:[],gems:{}},eventTeams:{candy:old},candy:{runs:0},dexShiny:[],dexCaught:[]};
const by=new Map(mons.map(m=>[m.u,m])),real=t=>t.map(u=>by.get(u));
const ref=F.graduation654(mons,eg,type),base={type,maxDex:721,team:old,top314:old};
const list=(s=snap,b=base,held=[])=>F.shortlist314(s,b,{},day,ref,held);
const has=(ts,t)=>ts.some(a=>F.same654(a,t));
for(let i=0;i<6;i++){
  const ids=old.slice();[ids[i],ids[1]]=[ids[1],ids[i]];
  const ts=list({...snap,eventTeams:{}},{...base,team:ids});
  assert(has(ts,ids),'keep original team');
  assert(has(ts,ids.with(i,'z')),'higher rank shiny omitted at slot '+(i+1));
  assert.equal(ts.length,2,'only one exact-form challenger, no other permutations');
}
const mixed={...snap,mons:[...mons,mk('unc',383,2,1),mk('other',383,1),mk('f:shiny',73831,5,1)]};
// The same-slot original form is now also replayed as the no-Mega control.
const baseOnly=old.with(1,'unc');
assert.deepEqual(list(mixed),[old,baseOnly,next]);
assert.deepEqual(list(mixed,base,['z']),[old,baseOnly]);
assert.deepEqual(list(mixed,base,['z','unc','other']),[old]);
for(const patch of [{w:'under0'},{w:'pension'},{w:'candy'},{link89:true},{w:'away'},{l:20}]){
  const s={...snap,mons:mons.map(m=>m.u==='z'?{...m,...patch}:m)};
  assert.deepEqual(list(s),[old],JSON.stringify(patch));
}
assert.deepEqual(list({...snap,mons:mons.slice().reverse()}),[old,next]);
const dual={...snap,mons:[...mons,mk('phoenix',250,5,1)]};
const both=old.with(2,'phoenix');
assert(F.legal(both.map(u=>dual.mons.find(m=>m.u===u))));
assert(list(dual,{...base,team:both}).every(ids=>F.legal(ids.map(u=>dual.mons.find(m=>m.u===u)))));
const worker=vm.createContext(vm.constants.DONT_CONTEXTIFY);
const load=f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../chrome',f),'utf8'),worker,{filename:f});
Object.assign(worker,{self:worker,onmessage:null,CustomEvent,structuredClone,performance,console,importScripts:(...files)=>files.forEach(load)});
load('candy-worker.js');
function replay(t,n){
  let rec;worker.postMessage=x=>rec=structuredClone(x);
  worker.onmessage({data:{experiment:structuredClone(F.experiment414(snap,real(t),day,type,n))}});
  const row=F.settle314(t,rec,n);assert(row);return row;
}
const quick=F.best(mons,type,PCC.shinyCtx(snap).bonus,{maxDex:721,today:day});
const q={...base,team:quick.team,top314:quick.top.map(x=>x.u),specialists678:quick.specialists678,wall679:quick.wall679};
const ts=F.shortlist314(snap,q,D['candy-best'][721][type].obtainable,day,ref,[]);
assert(has(ts,old)&&has(ts,next),'the saved team also needs an exact swap even if quick search put the shiny elsewhere');
for(const n of [12,32]){
  const rows=ts.map(t=>replay(t,n)),win=F.final314(q,rows,ref,by);
  const normal=rows.find(r=>F.same654(r.team,old)),shiny=rows.find(r=>F.same654(r.team,next));
  assert(shiny.payout.mean>=normal.payout.mean);
  assert(win.team.includes('z')&&!win.team.includes('b'),'settled normal lost its same-position challenge');
  assert.deepEqual(win.rows314[0].team,win.team);assert.deepEqual(win.floors,win.rows314[0].floors);
  console.log('steel',n,'trials',normal.rewards['exp-candy-big'],shiny.rewards['exp-candy-big'],'winner',win.team.join(','));
}
const measured=(t,f,n=12)=>{
  const floors=Array(n).fill(f);
  return F.settle314(t,{floors,receipts:floors.map(x=>F.predictRewards(x))},n);
};
for(const n of [12,32,256]){
  const choose=(a,b)=>F.final314(base,[a,b],ref,by).team;
  assert.deepEqual(choose(measured(old,82,n),measured(next,82,n)),next);
  assert.deepEqual(choose(measured(next,82,n),measured(old,82,n)),next);
  assert.deepEqual(choose(measured(next,82,n),measured(old,85,n)),old,'never forfeit a candy tier');
}
const raw=G.candy({snap,day,arg:type,kind:'candy',left:1,used:0,held:[]},D);
assert(has(raw.slate654,next));
const pair=G.compare405({...raw,slate654:[old,next],now:null,actual:null,previous:null,matchup:null,chosen:null,rows:[],joint:[],route:[],challengers:[]},snap,12);
for(const row of pair.before)Object.assign(row,{score:82,floors:Array(12).fill(82),reward:1,rewardLow:1,pay:{}});
assert(F.same654(pair.current().rows[0].team,next));
console.log('PASS CF681 exact form, all slots, held/absent, current team, same payout and higher reward, training');
