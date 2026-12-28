'use strict';
// Same trainer, same teams and conditions. Measure lookup/hash work, not battle time.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
global.self=global.window=global;
for(const f of ['combat-core569','core'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
function setup(old){
  const read=f=>old?execFileSync('git',['show','991c19b6:chrome/'+f+'.js'],{encoding:'utf8',windowsHide:true,maxBuffer:10*1024*1024}):fs.readFileSync('chrome/'+f+'.js','utf8');
  const ctx=vm.createContext({PCP,PCPCombatCore569,performance,console,localStorage:{getItem:()=>null}});
  ctx.self=ctx.window=ctx;
  vm.runInContext(read('calc'),ctx);ctx.PCC.setData(D);
  const game=read('game');
  const sim=vm.runInContext(game.slice(game.indexOf('const sim94='),game.indexOf('const pcpDead=dead;'))+';sim94',ctx);
  return {sim,C:ctx.PCC};
}
const versions=[setup(true),setup(false)];
const mons=Array.from({length:1500},(_,i)=>({u:'u'+i,i:[248,473,461,464,471,131][i%6],l:90,r:4,w:'box',s:0}));
const rows=Array.from({length:85},(_,i)=>Array.from({length:12},(_,j)=>mons[(i*71+j*247)%mons.length].u));
function run({sim,C},snap,n,size){
  let hits=0;
  for(let i=0;i<n;i++){
    const a=rows[i%rows.length].slice(0,size);
    const value=sim.key(size===6?'zone':'duel449',snap,249,a,{elite:0});
    if(value)hits++;
  }
  assert.equal(hits,n);
}
const median=a=>a.sort((x,y)=>x-y)[a.length>>1];
for(const [label,n,size,warm] of [['single',1,6,false],['current',85,6,false],['duels',85,12,false],['warm',425,12,true]]){
  const times=[[],[]],cpus=[[],[]];
  for(let k=0;k<13;k++){
    const snap={seed:{id:671,since:1},mons:mons.slice(),under:{slots:[]},dexShiny:[],dexCaught:[]};
    for(const idx of k%2?[1,0]:[0,1]){
      const v=versions[idx];
      if(warm)run(v,snap,1,size);
      const cpu=process.cpuUsage(),start=performance.now();
      run(v,snap,n,size);
      const elapsed=performance.now()-start,c=process.cpuUsage(cpu);
      if(k>=2){times[idx].push(elapsed);cpus[idx].push((c.user+c.system)/1000)}
    }
  }
  console.log('PASS PLAN671',label,n+' x '+size,'ms',...times.map(a=>median(a).toFixed(3)),'CPU ms',...cpus.map(a=>median(a).toFixed(2)));
}
for(const v of versions){
  const [old,current]=[v.C.zoneTeam164({mons},rows[3].slice(0,6),249),v.C.zoneTeam164({mons},rows[4].slice(0,6),249)];
  assert.deepEqual([...old,...current].map(x=>x.u),[...rows[3].slice(0,6),...rows[4].slice(0,6)]);
}
