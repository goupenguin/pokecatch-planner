'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const dirs=process.argv.slice(2).map(d=>path.resolve(d));
function engine(dir){
 let out;
 const c=vm.createContext({console,fetch:async f=>({json:async()=>require(path.join(dir,f))}),postMessage:m=>out=m,Date:class extends Date{static now(){return 1797418800000}}});
 c.self=c;c.importScripts=()=>{};
 for(const f of ['core','calc','save-worker'])vm.runInContext(fs.readFileSync(path.join(dir,f+'.js'),'utf8'),c);
 let last=0;
 return async(raw,mode)=>{const id=++last;await c.onmessage({data:{raw,type:'save',active:true,id,device:'test',lockOnly:mode==='lock',lockAck:1,quiet110:mode==='quiet',patch123:true,ack123:id-1}});
 assert.equal(out.type,'result',out.message);return out};
}
const n=721,seq=Array.from({length:n},(_,i)=>i+1);
const s={fmt:2,trainer:{since:71,id:11},adv:{chapter:0,unlocked:101,nodes:[{type:'wild',name:'Route 1'}],node:0},team:seq.slice(0,6),stats:{battles:400},mz:{m:seq.map(i=>[''+i,i,55,2000,0,0,0,{shiny:true,rank:3,taste:{h:'atk',up:{def:1}}}]),dx:1,r:['kanto'],w:['box']},dex:Object.fromEntries(seq.map(i=>[i,[2,150,1,true,2]])),wildN:200,mega:{},lastTick:122};
const med=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
// Alternating fresh workers. Compare entire messages, including deltas,
// independently of CPU measurements. No accounts or live game input.
(async()=>{
 const rows=[];
 for(let i=0;i<100;i++){
  const mode=['normal','quiet','xp','lock','same'][Math.floor(i/20)];
  if(mode!=='same'){
   s.stats.battles++;s.wildN++;s.lastTick++;
   if(mode==='xp')s.mz.m[1][3]++;
   if(i===10)s.team.reverse();
   if(i===30)s.dex[6][3]=false;
   if(i===35)s.mz.m[520][7].fav=true;
   if(i===51)s.trainer.id++;
   if(i===72)s.adv.chapter=1;
  }
  rows.push([JSON.stringify(s),mode]);
 }
 const check=dirs.map(engine);
 for(const row of rows){
  const [a,b]=await Promise.all(check.map(r=>r(...row)));
  assert.equal(JSON.stringify(a)===JSON.stringify(b),true,'worker message '+a.id);
 }
 const data=[[],[]],cold=[[],[]],cpu=()=>{let t=process.cpuUsage();return (t.user+t.system)/1000};
 for(let i=0;i<11;i++)for(const j of i%2?[1,0]:[0,1]){
  const run=engine(dirs[j]),t=cpu();await run(...rows[0]);const first=cpu()-t;
  for(let k=1;k<rows.length;k++)await run(...rows[k]);
  const elapsed=cpu()-t;
  if(i>=2){data[j].push(elapsed);cold[j].push(first)}
 }
 for(const [label,a] of [['first',cold],['mixed100',data]]){
  const [x,y]=a.map(med);console.log(label,x,y,100*y/x);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
