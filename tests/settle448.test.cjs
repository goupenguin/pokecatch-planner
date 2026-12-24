'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const source=require('node:child_process').execFileSync('git',['show','7f20820:chrome/cf.js'],{encoding:'utf8'});
function load(src){
 const ctx={};vm.runInNewContext(src,ctx);
 const f=ctx.PCF,original=f.predictRewards;
 f.calls=0;f.predictRewards=(...a)=>{f.calls++;return original(...a)};
 return f;
}
const old=load(source),now=load(require('fs').readFileSync('chrome/cf.js','utf8'));
for(let i=0;i<1000;i++){
 const n=[12,32,256][i%3],floors=Array.from({length:n},(_,j)=>(i*47)%110+j%7);
 const receipts=floors.map(f=>old.predictRewards(f));old.calls-=n;
 if(i%11===0)receipts[n-1]['rare-candy']++;
 const a=old.settle314([],{floors,receipts},n),b=now.settle314([],{floors,receipts},n);
 assert.equal(JSON.stringify(a),JSON.stringify(b));
 if(i%11===0)assert.equal(b,null);
}
assert(now.calls<old.calls*.2);
console.log('PASS 1000 receipts batches, calls',old.calls,now.calls);
