'use strict';
// Same roster, trials and comparison. Count work outside the simulation separately.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
// Benchmark the old full reset (cca80ec) on the same battle engine and
// search space. Otherwise unrelated game balance changes alter both results
// and candidate counts before the reset cost can be measured.
function source(prior,f){
 const src=fs.readFileSync('chrome/'+f,'utf8');
 if(!prior||f!=='calc.js')return src;
 const a=src.indexOf('const bi=zoneIndex736(id);',src.indexOf('C.skillAudit=spec=>'));
 const b=src.indexOf('return runSkillAudit496(spec,sh,id,bi,isDaily);',a);
 assert(a>0&&b>a);
 return src.slice(0,a)+'C.setTiers(null,undefined,spec);if(mode?.tier&&!C.setBattleMode(id,mode.tier,!!mode.chroma))throw Error("mode");const bi=C.bossIdx(id);'+src.slice(b);
}
const input={client640:true,team:[644,74601,598,470,254,389].map((i,j)=>({u:String(j),i,l:100,r:5,s:true,bonus:.14,b:j?[]:['bolt-strike']})),
 bid:73821,status93:true,moves440:true,mode:{tier:5,chroma:false}};
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves'].map(n=>[n,require('../chrome/data/'+n+'.json')]));
function runtime(prior){
 const g={};
 for(const f of ['combat-core569.js','core.js','calc.js','compute.js'])vm.compileFunction(source(prior,f),['globalThis','self','PCP','PCC','PCP_NAMES'])(g,g,g.PCP,g.PCC,g.PCP_NAMES);
 const c=g.PCC;c.validateCombat(data);g.PCJ.setData(data);c.setTiers(null);
 let resets=0,lookups=0,sim=0;
 const st=c.setTiers,ix=c.bossIdx,win=c.bossWin;
 c.setTiers=(...args)=>{resets++;return st(...args)};
 c.bossIdx=id=>{lookups++;return ix(id)};
 c.bossWin=(...a)=>{sim++;return win(...a)};
 return ()=>{
   resets=lookups=sim=0;
   const start=performance.now(),value=c.skillAudit(input),ms=performance.now()-start;
   return {resets,lookups,sim,ms,value};
 };
}
const versions=[runtime(true),runtime(false)],times=[[],[]];
for(let i=0;i<9;i++){
 const r=[];
 for(const v of i%2?[1,0]:[0,1]){
   r[v]=versions[v]();
   if(i>1)times[v].push(r[v].ms);
 }
 assert.deepEqual(r[0].value,r[1].value);
 assert.equal(r[0].sim,r[1].sim);
 assert.equal(r[0].resets,1);
 assert.equal(r[1].resets,0);
 assert(r[1].lookups<r[0].lookups);
 if(i===0)console.log('Cold',r.map(({value,...stats})=>stats));
 if(i===8)console.log('Warm',r.map(({value,...stats})=>stats));
}
console.log('PASS median 7',times.map(t=>t.sort((a,b)=>a-b)[3]));
