'use strict';
// Compare only the unchanged ranking cases. New behavior has separate correctness tests.
process.env.TZ='Asia/Shanghai';
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const wx=null,[L,W,rt]=['live','wild','route'].map(k=>require('../chrome/data/'+k+'.json'));
const before=execFileSync('git',['show',(process.argv[2]||'63749a9e')+':chrome/core.js'],{encoding:'utf8',maxBuffer:8000000});
const after=fs.readFileSync(require.resolve('../chrome/core.js'),'utf8');
const api=[before,after].map(src=>{
  const env={};
  return new Function('self','globalThis',src+'\nreturn globalThis.PCP')(env,env);
});
const night=Date.parse('2026-12-01T22:00:00+08:00');
const snap=i=>({readAt:night,story:{chapter:i%2?1:38,unlocked:101},
  mega:{nd:{charizardite:i%150,pinsirite:i%100},g:{},s:{}},
  stonePace108:{maps:{3:{n:10,ms:3100+i,at:night}},moves:{cross:{n:3,ms:4700,at:night}}}});
const cases=Array.from({length:240},(_,i)=>snap(i));
const rank=(p,s,t)=>p.stoneRanks105(s,W,L,wx,rt,t);
for(let i=0;i<cases.length;i++){
  const result=api.map(p=>{const r=rank(p,cases[i],night+i*3600000);return [[...r],r.combos,r.joint]});
  assert.deepEqual(...result);
}
console.log('equal rankings, combos and joint',cases.length,'chapter probes',
  W.ch.length*L.drops.length,'=>',L.drops.reduce((a,d)=>a+rt.r[[].concat(d.gem)[0]].filter(r=>r.kind==='wild').length,0));
const median=xs=>xs.sort((a,b)=>a-b)[Math.floor(xs.length/2)];
for(const scenario of ['coldHour','switch','repeat']){
  const runs=[[],[]],cpu=[[],[]];
  const loops=scenario==='repeat'?12:1;
  for(let round=0;round<13;round++)for(const j of (round%2?[1,0]:[0,1])){
    const p=api[j],start=performance.now(),usage=process.cpuUsage();
    let count=0;
    for(let k=0;k<loops;k++)for(let i=0;i<cases.length;i++){
      const s=scenario==='repeat'?cases[0]:cases[i],t=scenario==='coldHour'?night+i*3600000:night;
      count+=rank(p,s,t).size;
    }
    const elapsed=performance.now()-start,used=process.cpuUsage(usage);
    assert(count>0);
    if(round<4)continue;
    runs[j].push(elapsed);
    cpu[j].push((used.user+used.system)/1000);
  }
  const [a,b]=runs.map(median);
  const used=cpu.map(median);
  console.log(scenario,cases.length*loops,'calls, median ms',a.toFixed(2),b.toFixed(2),'ratio',(b/a).toFixed(3),'cpu ms',used.every(x=>x>0)?used:'unavailable');
}
