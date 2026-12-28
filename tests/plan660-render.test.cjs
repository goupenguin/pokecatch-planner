'use strict';
// Compare read-only six-slot render work with the last release that had the old calculator.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
global.self=global.window=global;
for(const f of ['combat-core569','core','calc'])require('../chrome/'+f+'.js');
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC;
C.setData(D);
const ids=[248,473,461,464,471,131];
const mons=Array.from({length:600},(_,k)=>({u:'id'+k+'<"&',i:ids[k%6],l:99-k%15,r:5-k%3,s:0,w:'box'}));
const SNAP={seed:{id:'T660',since:1},mons,dexCaught:[],dexShiny:[],elite:{},team:mons.slice(0,6).map(x=>x.u)};
const SH=C.shinyCtx(SNAP);
function runner(code){
  const globalThis={performance,PCP,PCC};
  vm.runInNewContext(code,globalThis);
  const BC=globalThis.PCBossCalc584;
  let calls=0;
  const ctx={C,D,PCP,SH,SNAP,nm:id=>{calls++;return 'No. '+id+' & 名'},monBy:u=>mons.find(m=>m.u===u)};
  BC.openWith(ctx,145,'normal',mons.slice(0,6));
  return {render(){calls=0;return BC.renderPage(ctx)},calls:()=>calls,state:BC._state};
}
const old=runner(execFileSync('git',['show','6a714ee0:chrome/boss-calc584.js'],{encoding:'utf8',windowsHide:true}));
const now=runner(fs.readFileSync('chrome/boss-calc584.js','utf8'));
const extract=s=>s.match(/<select [^>]*data-bc584-pick[^>]*>[\s\S]*?<\/select>/g);
for(const q of ['','248','No. 4','NO MATCH']){
  old.state.slotQuery[3]=now.state.slotQuery[3]=q;
  const a=extract(old.render()),b=extract(now.render());
  assert.equal(a.length,6);assert.deepEqual(b,a);
  assert.ok(now.calls()<=old.calls()-480);
}
old.state.slotQuery[3]=now.state.slotQuery[3]='';
const time=r=>{const t=performance.now();let n=0;for(let j=0;j<20;j++)n+=r.render().length;assert(n>10000);return performance.now()-t};
const med=a=>a.sort((x,y)=>x-y)[a.length>>1];
const a=[],b=[];
for(let j=0;j<10;j++){
  for(const r of j%2?[old,now,now,old]:[now,old,old,now]){
    const ms=time(r);if(j)(r===old?a:b).push(ms);
  }
}
console.log('PASS six independent selections and filters. Calls',old.calls(),now.calls(),'20 renders, median ms',med(a).toFixed(2),med(b).toFixed(2),'ratio',(med(b)/med(a)).toFixed(3));
