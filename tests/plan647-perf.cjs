'use strict';
// Same teams, account, boss, RNG and precision. Count executed trials, including
// failed and cut challengers. No private snapshot or app data is required.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
function engine(rev){
  const g=global;g.self=g.window=g;
  for(const k of ['PCP','PCJ','PCC','PCP_NAMES'])delete g[k];
  for(const f of ['core','calc','compute']){
    const path='chrome/'+f+'.js';
    let body=rev?execFileSync('git',['show',rev+':'+path],{windowsHide:true,encoding:'utf8',maxBuffer:16e6}):fs.readFileSync(path,'utf8');
    if(f==='calc'){
      assert.equal(body.split('ran++;totalTurns+=turn;').length,2);
      body=body.replace('ran++;totalTurns+=turn;','globalThis.runs++;ran++;totalTurns+=turn;');
    }
    Function(body)();
  }
  g.PCJ.setData(D);
  return g;
}
const mon=(i,k)=>({u:'m'+k,i,l:100,r:5,w:'box',s:false});
function bench(rev,ids){
  const g=engine(rev),C=g.PCC,J=g.PCJ,pool=ids.map(mon),team=pool.slice(0,6);
  const snap={seed:{id:'fixture647',since:1},dexCaught:[],dexShiny:[],elite:{},mons:pool,team:team.map(m=>m.u)};
  C.setTiers(snap);
  const sh=C.shinyCtx(snap),rule=C.BOSSRULE.plain,job={k:'boss',bid:145,size:6,rule,noUps:1};
  const measure=(fn,n=1)=>{
    g.runs=0;
    const start=performance.now();let r;
    for(let i=0;i<n;i++)r=fn(i);
    return {r,ms:+((performance.now()-start)/n).toFixed(3),trials:g.runs};
  };
  const cold=measure(()=>C.raidTempo(145,pool,sh,rule,team,C.bossWin(145,team,sh,2000)));
  const echo=measure(()=>C.raidTempo(145,pool,sh,rule,team,C.bossWin(145,team,sh,2000)),10);
  assert.deepEqual(cold.r,echo.r);
  const result=C.raidReplay91(145,cold.r.team,sh);
  const first=measure(()=>J.run(job,snap,'test'));
  const again=measure(i=>J.run(job,{...snap,money:i,mons:pool.map(m=>({...m,x:i}))},'test'),12);
  assert.deepEqual(JSON.parse(JSON.stringify(first.r)),JSON.parse(JSON.stringify(again.r)));
  const r={rev:rev||'new',members:pool.length,cold:cold.ms,runs:cold.trials,echo:echo.ms,echoRuns:echo.trials,job:first.ms,again:again.ms,extra:again.trials,team:cold.r.team.map(m=>m.i),wins:result.trial.wins,steps:result.trial.meanWinSteps};
  console.log(JSON.stringify(r));
  return r;
}
const start=[248,473,461,464,471,131,409,142,376];
for(const ids of [start,[...start,74,76,306,348,697,308,362,450,650,632,246,260,150,112,151,149]]){
  const old=bench('e8406edb',ids),next=bench(null,ids);
  assert.equal(next.wins,4000);
  assert(next.steps<=old.steps);
  assert.equal(next.extra,0);
  assert.equal(next.echoRuns,0);
}
