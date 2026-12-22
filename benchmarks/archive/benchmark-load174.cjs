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
(async()=>{
for(const mode of ['lock','quiet','normal','xp','same']){
 const input=Array.from({length:20},(_,i)=>{s.stats.battles=400+i;s.wildN=200+i;s.lastTick=122+i;s.mz.m[1][3]=mode==='xp'?i:2000;return JSON.stringify(s)});
 if(mode==='same')input.fill(input[0]);
 const run=dirs.map(engine),times=[[],[]];
 for(const raw of input){
  const [a,b]=await Promise.all(run.map(r=>r(raw,mode)));
  for(const key of ['snapshot','signature','calcSignature','wild','lv','delta'])assert.equal(JSON.stringify(a[key])===JSON.stringify(b[key]),true,key);
 }
 for(let i=0;i<9;i++)for(const j of i%2?[1,0]:[0,1]){
  const start=process.cpuUsage();for(const raw of input)await run[j](raw,mode);
  const t=process.cpuUsage(start);if(i>1)times[j].push((t.user+t.system)/1000)
 }
 const [x,y]=times.map(med); console.log(mode,x,y,(y/x*100).toFixed(1)+'%');
}
})().catch(e=>{console.error(e);process.exitCode=1})
