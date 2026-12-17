'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
function actor(dir){
 const code=fs.readFileSync(dir+'/game.js','utf8');
 let writes=0,published=0;
 const ctx={paused:false,pureAFK:false,economy110:false,panelActive:false,nightStats:null,
  navigator:{userAgent:'sim'},document:{querySelector:()=>null},program8:()=>null,CustomEvent:class{},
  setTimeout:()=>1,clearTimeout(){},window:{dispatchEvent(){published++}},
  worker:{postMessage(){writes++}}};
 vm.runInNewContext(code.slice(code.indexOf('let saveWorker=null'),code.indexOf('const parsedSave='))+
  ';saveWorker=worker;this.current=()=>saveCurrent;this.view=()=>saveSnapshot;this.seq=()=>saveSequence',ctx);
 return iterations=>{
  const prev=[ctx.seq(),writes,published],cpu=process.cpuUsage();
  for(let j=0;j<iterations;j++){
   const raw=JSON.stringify({id:j,stage:7});
   for(let i=0;i<101;i++)ctx.offerSave('pick',true,raw);
   while(ctx.current()){
    const {id,raw}=ctx.current();
    ctx.saveResult({type:'result',id,save:{},snapshot:{...JSON.parse(raw),mons:[]}});
   }
   assert.equal(ctx.view().id,j);
  }
  assert.equal(published-prev[2],iterations);
  const d=process.cpuUsage(cpu);
  return {requests:(ctx.seq()-prev[0])/iterations,posts:(writes-prev[1])/iterations,ms:(d.user+d.system)/1000};
 };
}
const old=actor(process.argv[2]),next=actor(process.argv[3]||'chrome');
old(30);next(30);
const a=[],b=[];
for(let i=0;i<7;i++){if(i%2){b.push(next(300));a.push(old(300))}else{a.push(old(300));b.push(next(300))}}
const med=arr=>arr.sort((a,b)=>a.ms-b.ms)[3];
console.log({baseline:med(a),candidate:med(b)});
assert.equal(b[0].posts,1);
