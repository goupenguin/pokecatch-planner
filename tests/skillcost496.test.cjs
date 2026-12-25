'use strict';
// Same roster, trials and comparison. Count work outside the simulation separately.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const cp=require('node:child_process');
const old=process.argv[2];
const source=(prior,f)=>!prior?fs.readFileSync('chrome/'+f,'utf8'):old?
 fs.readFileSync(path.join(old,'chrome',f),'utf8'):cp.execFileSync('git',['show','cca80ec:chrome/'+f],{encoding:'utf8',maxBuffer:20<<20});
const input={team:[644,74601,598,470,254,389].map((i,j)=>({u:String(j),i,l:100,r:5,s:true,bonus:.14,b:j?[]:['bolt-strike']})),
 bid:73821,status93:true,moves440:true,mode:{tier:5,chroma:false}};
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves'].map(n=>[n,require('../chrome/data/'+n+'.json')]));
function runtime(prior){
 const g={};
 for(const f of ['core.js','calc.js','compute.js'])vm.compileFunction(source(prior,f),['globalThis','self','PCP','PCC','PCP_NAMES'])(g,g,g.PCP,g.PCC,g.PCP_NAMES);
 const c=g.PCC;c.validateCombat(data);g.PCJ.setData(data);c.setTiers(null);
 let resets=0,lookups=0,sim=0;
 const st=c.setTiers,ix=c.bossIdx,win=c.bossWin;
 c.setTiers=s=>{resets++;return st(s)};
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
 assert.equal(r[1].resets,0);
 assert(r[1].lookups<r[0].lookups);
 if(i===0)console.log('Cold',r.map(({value,...stats})=>stats));
 if(i===8)console.log('Warm',r.map(({value,...stats})=>stats));
}
console.log('PASS median 7',times.map(t=>t.sort((a,b)=>a-b)[3]));
