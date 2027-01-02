'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const f of ['combat-core569','core','calc','compute','decisions','strategy'])require('../chrome/'+f+'.js');
const {PCC:C,PCP:P,PCJ:J,PCStrategy:strategy}=global;
const D={};for(const f of ['species','bloc','evo','moves','taste','ug','rewards','live','xp'])D[f]=require('../chrome/data/'+f+'.json');
J.setData(D);
const keys=C.ugBiomes(),tiers=require('../chrome/data/endgame565.json').ug;
const now=Date.parse('2026-12-28T10:05:00+08:00'),day=P.ugDate(now);
const fixture=(from=0,n=4,peak=150)=>{
  const selected=keys.slice(from,from+n);
  const mons=selected.flatMap(b=>tiers[b]).map(([i,s],j)=>({i,s,u:'m'+j,l:95,r:5,w:'box'}));
  if(n===4)for(const i of [6,9,130,149,248,260,376,384,445,448,635,658])
    mons.push({i,s:0,u:'extra'+i,l:85,r:3,w:'box'});
  const s={seed:{since:11,id:25},mons,story:{unlocked:120,badges:['forest','indigo','johto-champ','hoenn-champ','sinnoh-champ','unova-champ','kalos-champ']},
    dexShiny:mons.map(m=>m.i),under:{day,extra:3,sent:10-n,top:peak,best:0,seq:10,slots:[],used:{},next:selected,regionBlocked:[],plateOpen:true},ugGoal:'legend',ugStart:75};
  const route=selected.map((b,bay)=>({b,bay,wave:0,team:mons.slice(3*bay,3*bay+3).map(m=>m.u),start:P.ugStart(s),seconds:300,floor:200,value:.22,legend:.22}));
  return {s,result:{goal:'legend',route,plan:route,ugSig:P.ugRoster(s,day).stamp()}};
};
function inspect({s,result}){
  const before=JSON.stringify([s,result]),events=[],starts=[];
  strategy.scenario(s,result,now,0,r=>events.push(r),[],r=>starts.push(...r));
  assert.equal(JSON.stringify([s,result]),before);
  assert.equal(events[0].kind,'current');
  assert.equal(starts.length,result.plan.length,'one comparison per known current trio');
  return {starts,events};
}
let n=0;
const startTime=performance.now();
for(let from=0;from<12;from+=4){
  const f=fixture(from),{s,result}=f,{starts,events}=inspect(f);
  assert.deepEqual(events.map(e=>e.kind).filter(k=>k!=='byBay665'),['current','start150','balanced','focus']);
  const mix=events.find(e=>e.kind==='byBay665');
  const bestStarts=starts.map(g=>g.options.slice().sort((a,b)=>b.value-a.value||a.seconds-b.seconds)[0]);
  const changed=bestStarts.some((r,i)=>r.start!==result.route[i].start)&&bestStarts.some(r=>r.start!==150);
  assert.equal(!!mix,changed);
  if(mix)for(const [i,t] of mix.trips.entries()){
    assert.deepEqual(t.team,result.route[i].team);
    assert.equal(t.start,bestStarts[i].start);
    assert.equal(t.value,bestStarts[i].value);
    assert.equal(t.finish,bestStarts[i].seconds);
  }
  for(const [i,g] of starts.entries()){
    const row=result.plan[i],team=row.team.map(u=>s.mons.find(m=>m.u===u));
    assert.equal(g.bay,i);assert.equal(g.b,row.b);
    assert.equal(g.best,bestStarts[i].start);
    assert.equal(g.quick,g.options.slice().sort((a,b)=>b.value/b.seconds-a.value/a.seconds)[0].start);
    assert.deepEqual(g.team,row.team);
    assert.deepEqual(g.options.map(r=>r.start),[1,25,50,75,100,150]);
    const sh=C.shinyCtx(s);
    for(const r of g.options){
      const samples=[],meta={};
      const floor=C.ugDepth(g.b,team,sh,r.start,128,7,samples,meta);
      const ev=samples.map(x=>C.ugLootEV(x,r.start,{plateOpen:true}));
      const mean=fn=>ev.reduce((t,v)=>t+fn(v),0)/samples.length;
      assert.equal(samples.length,128);assert.equal(r.floor,floor);assert.equal(r.seconds,meta.seconds);
      assert.equal(r.passed,samples.reduce((a,v)=>a+Math.max(0,v-r.start+1),0)/128);
      assert.equal(r.failed,samples.filter(x=>x<r.start).length);
      for(const [a,b] of [[r.legend,mean(J.ugLegend)],[r.direct,mean(x=>x.geode3)],[r.mega,mean(x=>x.geode4)],[r.value,r.legend]]){
        assert(Math.abs(a-b)<1e-10,[g.b,r.start,a,b]);
      }
      if(r.start===150)assert.equal(r.value,events[1].trips[i].value);
      n++;
    }
  }
}
assert.equal(n,72);
const locked=fixture(0,1,50);
locked.s.ugGoal=locked.result.goal='money';
locked.s.story.badges=[];locked.s.story.unlocked=100;
assert(P.stoneCheck(null,'',locked.s).block);
locked.result.ugSig=P.ugRoster(locked.s,day).stamp();
const {starts,events}=inspect(locked);
assert.deepEqual(starts[0].options.map(x=>x.start),[1,25,50]);
assert(!events.some(e=>e.kind==='start150'));
assert(starts[0].options.every(o=>o.value>0));
assert(starts[0].options.some(o=>o.mega>0),'early start can still reach floor 150');
locked.s.ugGoal=locked.result.goal='mega';
locked.result.ugSig=P.ugRoster(locked.s,day).stamp();
assert(inspect(locked).starts[0].options.every(o=>o.mega===o.value));
const stale=fixture();
stale.s.under.used.m0=1;
assert.throws(()=>inspect(stale),/更新地下计划/);
const loss=fixture(0,1);
loss.s.mons=loss.s.mons.map(m=>({...m,l:1,r:0}));
loss.result.ugSig=P.ugRoster(loss.s,day).stamp();
const lost=inspect(loss).starts[0].options.at(-1);
assert.equal(lost.failed,128);assert.equal(lost.passed,0);assert.equal(lost.legend,0);assert(lost.seconds>0);
const read=fixture(1,1),team=read.s.mons;
for(const s of [0,1])for(const bonus of [0,3,6,10,15]){
  const test=(hp,seed)=>{
    const t=team.map((m,i)=>i===2?{...m,s,hp,borrowed:true,bonus,statMult:1}:m);
    const meta={},samples=[];
    C.ugDepth(keys[1],t,C.shinyCtx(read.s),75,16,seed,samples,meta);
    return [samples,meta.seconds];
  };
  // Changing the HP recorded in a prior activity cannot reduce starting HP.
  const a=test(1,94);J.setData({...D,ug:{...D.ug}});assert.deepEqual(test(100,94),a);
}
const closed=fixture(0,1);
closed.s.under.plateOpen=false;
closed.result.ugSig=P.ugRoster(closed.s,day).stamp();
const closedRun=inspect(closed).starts[0].options;
const openRun=inspect(fixture(0,1)).starts[0].options;
assert(closedRun.every((v,i)=>v.legend>openRun[i].legend));
const depleted=C.ugLootEV(300,25,{plateOpen:true,plateRemaining252:0});
assert.equal(depleted.plate,0);
assert.equal(depleted.geode3,C.ugLootEV(300,25).geode3,'empty plates draw nothing, keep their weight');
console.log('PASS 12 maps × 6 starts × 128 runs, locked starts, previous HP, wipe, stale roster, elapsed ms',Math.round(performance.now()-startTime));

// Reopening the same comparison keeps depth and loot immutable. A stat,
// goal, owner, unlocked floor or limited pool change cannot hit this memo.
{
  const depth=C.ugDepth,raw=C.ugLootEV;
  let calls=0,prices=0;
  try{
    C.ugDepth=(...a)=>{calls++;return depth(...a)};
    C.ugLootEV=(...a)=>{prices++;return raw(...a)};
    const f=fixture(),memo={},run=(arg,cache)=>{
      const rows=[],starts=[];
      strategy.scenario(arg.s,arg.result,now,0,r=>rows.push(r),[],g=>starts.push(...g),cache);
      return [rows,starts];
    };
    const original=run(f,memo);
    assert(calls>20&&prices>0);
    f.s.mons[0].x=10;
    calls=prices=0;
    assert.deepEqual(run(f,structuredClone(memo)),original);assert.equal(calls,0);assert.equal(prices,0);
    for(const change of [s=>s.seed.since++,s=>s.mons[0].l--,s=>s.under.top=100,s=>s.under.plateOpen=false,s=>s.ugGoal='mega']){
      const item=structuredClone(f);
      change(item.s);item.result.goal=P.ugGoal(item.s);item.result.ugSig=P.ugRoster(item.s,day).stamp();
      calls=prices=0;
      run(item,structuredClone(memo));assert(calls>0&&prices>0);
    }
    const fixed=fixture();
    run(fixed,structuredClone(memo));
    fixed.result.fixedPlan252=true;fixed.result.ugXp646=P.ugRoster(fixed.s,day).fixedStamp646();
    // Fractional XP is reusable only when the exact fixed-route replay
    // persisted an XP interval proof. A hand-built result without that proof
    // is rejected so an old unsafe cache cannot silently pass.
    fixed.s.mons[0].x=20;
    assert.throws(()=>run(fixed,structuredClone(memo)),/更新地下计划/);
    fixed.s.mons[0].l++;
    fixed.result.ugSig=P.ugRoster(fixed.s,day).stamp();
    assert.throws(()=>run(fixed,structuredClone(memo)),/更新地下计划/);
  }finally{C.ugDepth=depth;C.ugLootEV=raw}
}
// Compare the same four teams, goals and scenarios. No persistent profile.
function benchmark(){
  const {execFileSync}=require('node:child_process');
  const old=execFileSync('git',['show','90cbaf0d:chrome/strategy.js'],{encoding:'utf8',windowsHide:true});
  const oldStrategy=Function('globalThis',old+'\r\nreturn globalThis.PCStrategy')({PCC:C,PCJ:J,PCP:P});
  const counters={};
  const loot=C.ugLootEV,depth=C.ugDepth;
  function trial(key,impl,withStarts=false){
    const {s,result}=fixture(),events=[],stats={loot:0,depth:0,starts:0},unique=new Set();
    J.setData({...D,ug:{...D.ug}});
    C.ugLootEV=(...args)=>{stats.loot++;return loot(...args)};
    C.ugDepth=(...args)=>{
      stats.depth++;
      const [zone,team,,start,n,seed]=args;
      const token=JSON.stringify([zone,start,n,seed,team.map(m=>m.u)]);
      assert(!unique.has(token));unique.add(token);
      return depth(...args);
    };
    const t=performance.now(),cpu=process.cpuUsage();
    try{
      impl.scenario(s,result,now,0,r=>events.push(r),[],withStarts?g=>{stats.starts=g.reduce((s,x)=>s+x.options.length,0)}:null);
    }finally{C.ugLootEV=loot;C.ugDepth=depth}
    const spent=process.cpuUsage(cpu);
    stats.wall=Math.round(performance.now()-t);stats.cpu=Math.round((spent.user+spent.system)/1000);
    (counters[key]??=[]).push(stats);
    return events;
  }
  for(let i=0;i<5;i++){
    const go={old:()=>trial('old',oldStrategy),same:()=>trial('same',strategy),full:()=>trial('full',strategy,true)};
    const order=[['old','same','full'],['full','same','old'],['same','old','full']][i%3],runs={};
    for(const k of order)runs[k]=go[k]();
    assert.deepEqual(runs.same,runs.old);assert.deepEqual(runs.full.filter(r=>r.kind!=='byBay665'),runs.old);
  }
  const median=items=>items.slice().sort((a,b)=>a-b)[Math.floor(items.length/2)];
  const data=Object.fromEntries(Object.entries(counters).map(([key,rows])=>[key,Object.fromEntries(Object.keys(rows[0]).map(k=>[k,median(rows.map(r=>r[k]))]))]));
  assert.equal(data.old.depth,data.same.depth);assert.equal(data.full.starts,24);
  assert(data.same.loot<=data.old.loot*.8);
  assert(data.full.depth<=data.old.depth+20);
  console.log('PASS PLAN665 median 5 cold simulations, same output, wall/cpu ms',JSON.stringify(data));
}
if(process.argv.includes('--benchmark'))benchmark();
