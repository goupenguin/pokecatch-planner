'use strict';
// Extract the actual optional planner listener. The visible control itself
// is tested in the game HUD without mounting the planner.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/app.js','utf8');
const start=src.indexOf('function watchHudOpacity216('),end=src.indexOf('try{watchHudOpacity216(',start);
assert(start>0&&end>start);
assert(src.includes('id="hudop" min="25" max="95" step="1"'));
(async()=>{
 for(const kind of ['chrome','browser']){
   let changed,loaded,input;
   const store={},slider={},label={};
   const env={
     document:{getElementById:id=>id==='hudop'?slider:label,addEventListener:(k,f)=>{assert.equal(k,'input');input=f}},
     localStorage:{setItem:(k,v)=>store[k]=v}
   };
   const api={storage:{onChanged:{addListener:f=>changed=f},local:{get:(k,f)=>{
     assert.equal(k,'pcpHudOp');
     if(kind==='browser')return new Promise(r=>loaded=r);
     loaded=f;
   }}}};
   env[kind]=api;
   vm.runInNewContext(src.slice(start,end)+'watchHudOpacity216('+kind+');',env);
   const update=(v,a='local')=>changed({pcpHudOp:{newValue:v}},a);
   const check=n=>{
     assert.equal(store.pcpHudOp,String(n/100));assert.equal(slider.value,String(n));assert.equal(label.textContent,n+'%');
   };
   update(.34,'sync');assert.equal(slider.value,undefined);
   update(.91);loaded({pcpHudOp:.25});await Promise.resolve();check(91);
   update(.99);update('bad');check(91);
   update(.25);check(25);update(.95);check(95);
   vm.runInNewContext('watchHudOpacity216('+kind+');',env);
   loaded({pcpHudOp:.78});await Promise.resolve();check(78);
   vm.runInNewContext('watchHudOpacity216('+kind+');',env);
   input({target:{id:'hudop'}});slider.value='46';
   loaded({pcpHudOp:.35});await Promise.resolve();assert.equal(slider.value,'46');
 }
 console.log('PASS optional display mirror in both storage APIs, initial read, stale result, manual takeover and malformed values');
})().catch(e=>{console.error(e);process.exitCode=1});
