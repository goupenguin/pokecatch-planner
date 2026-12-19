'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
global.self=global;require('./core');
const ids=Array.from({length:100},(_,i)=>i+1);
for(const [n,v] of [[0,.015],[1,.015],[15,.015],[50,.05],[100,.10]]){
 const r=PCP.tradeStats210(ids,()=>0,new Set(ids.slice(0,n)));
 assert.equal(r[0].attempt,v);assert.equal(r[2].attempt,null);
}
const source=fs.readFileSync(__dirname+'/worker.js','utf8');
let release;const gate=new Promise(r=>release=r),rows=[];
const c={console,importScripts(){},PCJ:{setCancel(){},setDeadline(){},run(j,s){return s.id}},PCC:{},postMessage:m=>rows.push(m),performance};
c.self=c;vm.createContext(c);
vm.runInContext(source,c);
const loads=[],installed=[];
c.fetch=async url=>{
 loads.push(url);
 if(url.startsWith('old'))await gate;
 return {ok:true,json:()=>url};
};
c.PCC.validateCombat=()=>{};
c.PCJ.setData=d=>installed.push(d.species);
const run=(gen,id,base,snap)=>c.onmessage({data:{t:'run',base,id,gen,snap,jobs:[{job:{k:'lv'}}]}});
(async()=>{
 const late=run(1,1,'old',{id:'old'});
 await c.onmessage({data:{t:'cancel',gen:2}});
 await run(2,2,'new',{id:'new'});release();await late;
 await run(2,3,'new',null);
 assert.deepEqual(rows.filter(x=>x.t==='done').map(x=>x.res),['new','new']);
 const count=loads.length;
 await run(1,4,'cancelled',{id:'cancelled'});
 assert.equal(loads.length,count);
 assert.deepEqual(installed,['newspecies.json']);
 assert.deepEqual(rows.filter(x=>x.t==='idle').map(x=>x.id).sort(),[1,2,3,4]);
 assert.equal(rows.filter(x=>x.t==='fail').length,0);
 console.log('PASS cancelled account and market weight');
})().catch(e=>{console.error(e);process.exitCode=1});
