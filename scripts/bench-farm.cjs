const fs=require('fs'),vm=require('vm'),cp=require('child_process'),assert=require('assert/strict');
const live=require(process.cwd()+'/src/data/live.json'),rt=require(process.cwd()+'/src/data/route.json');global.self=global;require(process.cwd()+'/src/core.js');live.rtNodes={};
for(const [k,arr] of Object.entries(rt.r))for(const o of arr)if(o.kind==='wild')(live.rtNodes[o.ci]||={})[k]=o.nodes.map(n=>n.nm);
function load(js){let ctx={self:{postMessage:()=>{}},PCP,importScripts:()=>{}};vm.createContext(ctx);vm.runInContext(js,ctx);ctx.self.onmessage({data:{type:'init',live}});return ctx.farmInfo}
const old=load(cp.execSync('git show 5a3bd4a:src/farm-worker.js').toString()),next=load(fs.readFileSync('src/farm-worker.js','utf8'));
const data=live.ch.map((c,chapter)=>{let names=Object.keys(c[2]);return {trainer:{id:41,since:15},mega:{},adv:{chapter,node:0,nodes:Array.from({length:38},(_,i)=>({type:i%5?'wild':'trainer',name:names[i%names.length]}))}}});
for(const s of data)assert.equal(JSON.stringify(old(s)),JSON.stringify(next(s)));
for(const run of [old,next,old,next]){let t=performance.now();for(let k=0;k<25;k++)for(let s of data)run(s);console.log(run===old?'old':'new',data.length*25,performance.now()-t)}
