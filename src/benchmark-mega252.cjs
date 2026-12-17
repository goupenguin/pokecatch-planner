'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const current=process.argv[2]||'chrome',previous=process.argv[3]||'../main_now';
const data=n=>JSON.parse(fs.readFileSync(path.join(current,'data',n+'.json'),'utf8'));
const live=data('live'),route=data('route'),r=route.r.venusaurite.find(x=>x.kind==='wild');
live.rtNodes={[r.ci]:{venusaurite:new Set(r.nodes.map(n=>n.nm))}};
function worker(folder){
  const ctx=vm.createContext({});ctx.self=ctx;ctx.globalThis=ctx;let last;
  ctx.postMessage=x=>{last=x};
  ctx.importScripts=n=>vm.runInContext(fs.readFileSync(path.join(folder,n),'utf8'),ctx);
  vm.runInContext(fs.readFileSync(path.join(folder,'farm-worker.js'),'utf8'),ctx);
  const send=m=>{ctx.onmessage({data:m});assert.notEqual(last.type,'error',last.message);return last};
  send({type:'init',live});return {send,PCP:ctx.PCP};
}
// Predeclared 120 accounts, one missing color, 10 consecutive save reads.
// Only use cases whose next hit is actually before the pity starts and
// whose ten snapshots all precede that hit. Such cases have equal outputs.
const oracle=worker(current),inputs=[];
for(let id=1;id<=120;id++){
  const save={trainer:{id,since:11},mega:{n:{venusaurite:0},nd:{venusaurite:0},g:{venusaurite:1},s:{}},adv:{chapter:r.ci,node:0,nodes:r.nodes.map(n=>({name:n.nm,type:'wild'}))}};
  const hit=oracle.PCP.predictGem(oracle.PCP.mkRoll(live.key,11,id),'gem:','venusaurite',['venusaurite'],.01,0,save.mega,.1,2,1).next;
  if(hit.left<10||hit.left>99)continue;
  for(let j=0;j<10;j++){const s=structuredClone(save);s.mega.n.venusaurite=j;s.mega.nd.venusaurite=j;inputs.push({type:'farm',id:inputs.length,save:s})}
}
const median=a=>a.sort((a,b)=>a-b)[a.length>>1],cpu=()=>{const x=process.cpuUsage();return x.user+x.system;};
function run(folder){
  const a=worker(folder),out=[];const t=cpu();
  for(const input of inputs){const row=a.send(input).result.list.find(x=>x.tag==='venusaurite');out.push([row.pred.g,row.pred.sh,row.pred.left])}
  return {ms:(cpu()-t)/1000,stats:a.send({type:'stats'}).stats,out:JSON.stringify(out)};
}
const old=[],next=[];
for(let i=0;i<9;i++){const seq=i%2?[current,previous]:[previous,current],z=seq.map(run);assert.equal(z[0].out,z[1].out);if(i){old.push(z[i%2?1:0]);next.push(z[i%2?0:1])}}
const oldMs=median(old.map(x=>x.ms)),newMs=median(next.map(x=>x.ms));
console.log({samples:inputs.length,accounts:inputs.length/10,oldSteps:old[0].stats.steps,newSteps:next[0].stats.steps,oldSearch:old[0].stats.searches,newSearch:next[0].stats.searches,oldMs,newMs,ratio:newMs/oldMs});
