'use strict';
// Compare exactly the same read-only lineups across a cold and a warm planner.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
global.self=global.window=global;
for(const f of ['combat-core569','core'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const file='chrome/calc.js';
function api(source){
  const win={PCP,PCPCombatCore569,performance,console};
  win.self=win.window=win;
  vm.runInNewContext(source,win);
  win.PCC.setData(D);
  return win.PCC;
}
const a=api(execFileSync('git',['show','71575f10:'+file],{encoding:'utf8',windowsHide:true}));
const b=api(fs.readFileSync(file,'utf8'));
const mons=Array.from({length:1500},(_,j)=>({u:'u'+j,i:[248,473,461,464,471,131][j%6],l:95,r:4,s:0,w:'box'}));
const saved=Array.from({length:85},(_,i)=>Array.from({length:6},(_,j)=>mons[(i*71+j*247)%mons.length].u));
const calls=(c,s,n)=>{
  let check=0;
  for(let i=0;i<n;i++){
    const team=c.zoneTeam164(s,saved[i%85],150,0);
    check+=team.length+team[0].i;
  }
  return check;
};
const median=arr=>arr.sort((x,y)=>x-y)[arr.length>>1];
for(const [label,count] of [['one',1],['page',85],['warm',425]]){
  const samples=[[],[]],cpu=[[],[]];
  for(let i=0;i<13;i++){
    const s={mons:mons.slice(),under:{slots:[]}};
    if(label==='warm')for(const c of [a,b])calls(c,s,1);
    const results=[];
    for(const j of i%2?[1,0]:[0,1]){
      const start=process.cpuUsage(),time=performance.now();
      results[j]=calls([a,b][j],s,count);
      const elapsed=performance.now()-time;
      const use=process.cpuUsage(start);
      if(i>1){samples[j].push(elapsed);cpu[j].push((use.user+use.system)/1000)}
    }
    assert.equal(results[0],results[1]);
  }
  console.log('PASS PLAN670',label,'same',count,'lineups, median ms',...samples.map(x=>median(x).toFixed(3)),'CPU',...cpu.map(x=>median(x).toFixed(2)));
}
