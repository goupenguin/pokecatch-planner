'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
let out;
const c=vm.createContext({console,postMessage:m=>out=m,Date:class extends Date{getHours(){return 19}}});
c.self=c;c.importScripts=()=>{};
for(const f of ['core','calc','save-worker'])vm.runInContext(fs.readFileSync('chrome/'+f+'.js','utf8'),c);
(async()=>{
  const raw=JSON.stringify({trainer:{since:4,id:9},adv:{chapter:1,unlocked:1},mons:[],dex:{},under:{}});
  let id=0,sig;
  for(const [pageHour221,night] of [[19,false],[20,true],[7,true],[8,false],[20,true],[undefined,false],[24,false]]){
    await c.onmessage({data:{type:'save',raw,id:++id,pageHour221,active:false}});
    assert.equal(out.type,'result',out.message);
    assert.equal(out.snapshot.bossNight,night);
    if(id===2)assert.notEqual(sig,out.signature);
    sig=out.signature;
  }
  console.log('PASS page hour, cached save, night boundaries, missing/invalid clock');
})().catch(e=>{console.error(e);process.exitCode=1});
