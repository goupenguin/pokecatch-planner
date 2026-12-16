'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const dir=path.resolve('chrome');
function engine(dir){
 let out;
 const c=vm.createContext({console,fetch:async f=>({json:async()=>require(path.join(dir,f))}),postMessage:m=>out=m,Date:class extends Date{static now(){return 1797418800000}}});
 c.self=c;c.importScripts=()=>{};
 for(const f of ['core','calc','save-worker'])vm.runInContext(fs.readFileSync(path.join(dir,f+'.js'),'utf8'),c);
 let last=0;
 return async(raw,mode)=>{const id=++last;await c.onmessage({data:{raw,type:'save',active:true,id,device:'test',lockOnly:mode==='lock',lockAck:1,quiet110:mode==='quiet',delta174:true,patch123:mode!=='full',ack123:mode==='lost'?0:id-1}});
 assert.equal(out.type,'result',out.message);return out};
}
const n=721,seq=Array.from({length:n},(_,i)=>i+1);
const s={fmt:2,trainer:{since:71,id:11},adv:{chapter:0,unlocked:101,nodes:[{type:'wild',name:'Route 1'}],node:0},team:seq.slice(0,6),stats:{battles:400},mz:{m:seq.map(i=>[''+i,i,55,2000,0,0,0,{shiny:true,rank:3,taste:{h:'atk',up:{def:1}}}]),dx:1,r:['kanto'],w:['box']},dex:Object.fromEntries(seq.map(i=>[i,[2,150,1,true,2]])),wildN:200,mega:{},lastTick:122};
(async()=>{
 const live=engine(dir);
 let prev,changes=0;
 for(let i=0;i<18;i++){
  s.lastTick++;
  if(i===2)s.mz.m[0][3]++;
  if(i===3)s.mz.m[11][3]++;
  if(i===4)s.mz.m[12][3]++;
  if(i===5)s.mz.m[720][2]++;
  if(i===6)s.mz.r[0]='johto';
  if(i===7)s.dex[32][3]=false;
  if(i===8)s.trainer.id++;
  if(i===9)s.link={to:'johto'};
  if(i===10)s.candy={run:{mons:[{src:'6'}]}};
  if(i===11)s.tower={paid:{'2026-12-14':150}};
  if(i===12)s.mz.m.reverse();
  if(i===13)s.mz.m.splice(1,1);
  if(i===14)s.pension={mons:[{mon:{id:2,uid:'9p',level:10}}]};
  if(i===15)s.under={slots:[{mons:[{id:9,uid:'9u',level:45}]}]};
  if(i===16)s.mz.m[0][7].shiny=false;
  const raw=JSON.stringify(s),a=await live(raw,i===17?'lost':i%2?'quiet':'normal'),b=await engine(dir)(raw,'full');
  if(i===17||i===8)assert(!a.delta);
  if(a.delta){
    changes++;
    const mons=prev.slice();for(const [j,m] of a.delta.changes)mons[j]=m;
    a.snapshot.mons=mons;
  }
  prev=a.snapshot.mons;
  for(const key of ['snapshot','signature','calcSignature','wild'])assert(JSON.stringify(a[key])===JSON.stringify(b[key]),key+' '+i);
  if(i===11)assert.equal(a.save.reward174.paid['2026-12-14'],150);
 }
 assert(changes>3);console.log('PASS 18 incremental vs cold saves',changes);
})().catch(e=>{console.error(e);process.exitCode=1});
