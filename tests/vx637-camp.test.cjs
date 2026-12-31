'use strict';
// Offline 6.3.6 (or 6.4.4 with --prior) vs candidate. Alternate first position without battle counters.
const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {makeSnap,DATA}=require('./candy493.fixture.cjs');
const prior=process.argv.includes('--prior');
const day='2026-12-28',base=prior?'c20e0a2a':'317827da',bench=process.argv.includes('--bench');
function load(old,trace,revision=base){
  const env={metrics:{floors:0,teams:[]}};
  for(const file of ['combat-core569','core','calc','bloc','cf','graduation403']){
    const f='chrome/'+file+'.js';
    let src=old&&['cf','graduation403'].includes(file)?cp.execFileSync('git',['show',revision+':'+f],{encoding:'utf8',windowsHide:true}):fs.readFileSync(f,'utf8');
    if(trace&&file==='cf'){
      const target=old&&!prior?'const t0=TT,s0=SS;':'function fightFloor637(units,hp,foes,f,slot,proof,double,heal){';
      assert.ok(src.includes(target));src=src.replace(target,'$&globalThis.metrics.floors++;');
    }
    if(trace&&file==='graduation403'){
      const target='const value={team,fs,reward:F.rewardScore(fs).mean';
      assert.ok(src.includes(target));src=src.replace(target,'globalThis.metrics.teams.push(fs.slice());$&');
    }
    const keys=Object.keys(env);
    new Function('module','self','window','globalThis',...keys,src)(undefined,env,env,env,...keys.map(k=>env[k]));
  }
  const D=structuredClone(DATA);
  D.endgame565=require('../chrome/data/endgame565.json');
  env.PCC.setData(D);env.PCB.set(D.bloc);env.PCB.setMoves(D.moves);env.PCF.set(D.bloc,D.moves,D.species,D.evo);
  env.grad=job=>env.PCGraduate.candy(job,D);
  return env;
}
const a=load(true,!bench),b=load(false,!bench),snap=makeSnap();
// Exact unbatched oracle on the current graduation403/cf rules: every camp
// evaluation delegates directly to F.run with no camp sharing or skipping.
const unbatched=!bench?(()=>{
  const env=load(false,true),origRun=env.PCF.run;
  env.PCF.campBatch637=(d,type,maxDex,waves)=>(units,start,cap)=>
    Array.from({length:12},(_,i)=>origRun(units,d,type,{waves,safeStart:start,maxDex,shift:i/12,sticky:!(i&1),cap}));
  return env;
})():null;
// Historical baselines (6.3.6 / 6.4.4 / 6.5.10) predate PLAN678/679/CF681
// additions (busy678, wall679, expanded challengers/slate654, busyWhere/BackAt,
// step679). Verify those additions by behavior and keep all core fields and
// exact batched-vs-unbatched battle traversal under strict comparison.
const reference654=load(true,false,'955ef1b5');
const makeJob=arg=>({kind:'candy',day,arg,used:0,left:2,snap:structuredClone(snap)});
const cases=process.argv.slice(2).filter(t=>!t.startsWith('--'));
const types=cases.length?cases:b.PCF.TYPES;
function coreView(res){
  const out={...res};
  delete out.busy678;delete out.wall679;delete out.challengers;delete out.slate654;
  if(out.sources)out.sources=out.sources.map(({busyWhere,busyBackAt,...rest})=>rest);
  if(out.rows)out.rows=out.rows.map(({busyWhere,busyBackAt,step679,...rest})=>rest);
  return out;
}
function checkExtensions678(cur,rel){
  if(cur.rows)for(const r of cur.rows){assert.equal(r.busyWhere,'');assert.equal(r.busyBackAt,null)}
  if(cur.sources)for(const s of cur.sources){assert.equal(s.busyWhere,'');assert.equal(s.busyBackAt,null)}
  if(rel.challengers){
    assert.ok(Array.isArray(cur.busy678));
    assert.ok(cur.challengers.length>=rel.challengers.length&&cur.challengers.length<=8);
    const byTeam=new Map(cur.challengers.map(c=>[c.team.map(m=>m.u).join(','),c]));
    for(const old of rel.challengers)assert.deepEqual(byTeam.get(old.team.map(m=>m.u).join(',')),old,'historical challenger preserved');
  }
  if(rel.slate654){
    assert.ok(cur.slate654.length>=rel.slate654.length);
    const curSet=new Set(cur.slate654.map(t=>JSON.stringify(t)));
    for(const t of rel.slate654)assert.ok(curSet.has(JSON.stringify(t)),'historical slate654 preserved');
  }
  if(cur.wall679){
    assert.ok(Array.isArray(cur.wall679.foes)&&cur.wall679.foes.length>0);
    assert.ok(Array.isArray(cur.wall679.range)&&cur.wall679.range.length===2);
    assert.ok(Array.isArray(cur.wall679.breakers));
  }
}
function cmp(job,reverse=false){
  const results=[],times=[],cpu=[];
  for(const i of reverse?[1,0]:[0,1]){
    const e=i?b:a,x=structuredClone(job);
    e.metrics.teams.length=e.metrics.floors=0;
    const start=process.cpuUsage(),t=performance.now();results[i]=e.grad(x);times[i]=performance.now()-t;
    const spent=process.cpuUsage(start);cpu[i]=(spent.user+spent.system)/1000;
  }
  if(unbatched){
    unbatched.metrics.teams.length=unbatched.metrics.floors=0;
    const oracle=unbatched.grad(structuredClone(job));
    assert.deepEqual(b.metrics.teams,unbatched.metrics.teams,'every team in traversal order, all 12 floors');
    assert.deepEqual(results[1],oracle,'full current result matches unbatched F.run oracle');
    assert.ok(b.metrics.floors<=unbatched.metrics.floors);
  }
  const released=reference654.grad(structuredClone(job));
  checkExtensions678(results[1],released);
  const compat=coreView(results[1]);
  assert.deepEqual(compat,coreView(released),'core 6.5.10 result including graduation654');
  const {graduation654,...historical}=compat;
  assert.deepEqual(historical,coreView(results[0]),'recommendations, rewards, training costs and ordering');
  return {times,cpu,res:results[1]};
}
const median=xs=>xs.slice().sort((x,y)=>x-y)[xs.length>>1];
if(bench){
  const totals=[[],[]],usage=[[],[]];
  for(let round=0;round<=5;round++){
    const ms=[0,0],work=[0,0];
    for(const [i,type] of types.entries()){
      const {times,cpu}=cmp(makeJob(type),!!((i+round)%2));
      for(let k=0;k<2;k++){ms[k]+=times[k];work[k]+=cpu[k]}
    }
    if(round)for(let i=0;i<2;i++){totals[i].push(+ms[i].toFixed(1));usage[i].push(+work[i].toFixed(1))}
    console.log('round',round,...ms.map(Math.round),'process CPU ms',...work.map(Math.round));
  }
  const [x,y]=totals.map(median);
  console.log('median process CPU ms',...usage.map(median));
  console.log('PASS paired median ms',x,y,'change %',((y/x-1)*100).toFixed(1));
}else{
  let before=0,after=0,teams=0;
  for(const type of types){
    cmp(makeJob(type));const n=a.metrics.teams.length;
    assert.ok(n>0&&a.metrics.teams.every(x=>x.length===12)&&b.metrics.floors<=a.metrics.floors);
    before+=a.metrics.floors;after+=b.metrics.floors;teams+=n;
  }
  assert.ok(after<before*.8);
  console.log('PASS exact',types.length,'types',teams,'teams',teams*12,'runs',before,'->',after,'battles');
  const job=makeJob('normal'),r=cmp(job).res;
  for(const extra of [{left:0},{held:[r.search440.team[0]]},{includeFuture:true},{deep:true},
    {picks:['638:1','376:0'],search440:r.search440},{day:'2026-12-21',snap:{...job.snap,autoSwitch:false}}])cmp({...job,...extra});
  let checks=0;
  for(const chance of [0,.3,1])for(const n of [1,2,5,6]){
    const F=b.PCF;F.DOUBLE=chance;
    const waves=[],batch=F.campBatch637(day,'water',721,waves),units=snap.mons.slice(0,n).map(m=>F._ally(m,()=>.2));
    for(const start of [1,5,6,66,121])for(const cap of [1,4,5,9,60,88,300]){
      const want=Array.from({length:12},(_,i)=>F.run(units,day,'water',{waves,safeStart:start,maxDex:721,shift:i/12,sticky:!(i&1),cap}));
      assert.deepEqual(batch(units,start,cap),want);checks++;
    }
  }
  b.PCF.DOUBLE=.3;
  const timed=[a,b].map(({PCF:F})=>{
    const trace=[],units=snap.mons.slice(0,6).map(m=>F._ally(m,()=>.2));
    return [F.run(units,day,'rock',{trace,through:true,cap:125,sticky:true}),trace];
  });
  assert.deepEqual(timed[0],timed[1]);
  console.log('PASS',checks,'caps, camps, party sizes, double chances, alternative teams and timing trace');
}
