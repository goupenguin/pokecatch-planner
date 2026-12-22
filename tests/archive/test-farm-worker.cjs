const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm');
const dir=__dirname,game=fs.readFileSync(path.join(dir,'game.js'),'utf8'),worker=fs.readFileSync(path.join(dir,'farm-worker.js'),'utf8');
const read=n=>JSON.parse(fs.readFileSync(path.join(dir,'data',n+'.json'),'utf8'));
const live=read('live'),rt=read('route'),by={},meta={};
for(const [k,arr] of Object.entries(rt.r||{}))for(const o of arr||[]){if(!o||o.kind!=='wild')continue;const m=by[o.ci]||={};m[k]||=new Set();for(const n of o.nodes||[])if(n&&n.nm)m[k].add(n.nm);const mm=meta[o.ci]||={};const cur=mm[k],last=o.nodes&&o.nodes[o.nodes.length-1];if(last&&(!cur||(last.to||0)>cur.to))mm[k]={pos:last.pos,from:o.nodes[0].from||1,to:last.to||0,nSteps:o.nSteps||0}}
live.rtNodes=by;live.rtMeta=meta;
const raw=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')):{trainer:{id:123,since:456},mega:{n:{venusaurite:500},nd:{venusaurite:120},g:{},s:{}},adv:{}};
const orig=game.slice(game.indexOf('const pcpDropSe='),game.indexOf('const pcpLiveInfo='))+game.slice(game.indexOf('  function mkRoll(K,since,id)'),game.indexOf('  const canTxt='))+game.slice(game.indexOf('  function farmInfo(S)'),game.indexOf('  let farmKey='));
const original={LIVE:live};original.self=original;vm.createContext(original);vm.runInContext(fs.readFileSync(path.join(dir,'core.js'),'utf8'),original);vm.runInContext(orig+';this.farmInfo=farmInfo;',original);
const messages=[],ctx={postMessage:x=>messages.push(x)};ctx.self=ctx;vm.createContext(ctx);ctx.importScripts=(name)=>vm.runInContext(fs.readFileSync(path.join(dir,name),'utf8'),ctx);vm.runInContext(worker,ctx);ctx.self.onmessage({data:{type:'init',live}});
const clean=x=>JSON.parse(JSON.stringify(x));
for(let chapter=0;chapter<live.ch.length;chapter++){
 const S=structuredClone(raw); S.adv={chapter,node:1,nodes:[{name:Object.keys(live.ch[chapter][2]||{})[0],type:'wild'}]};
 ctx.self.onmessage({data:{type:'farm',id:chapter,save:S}});const actual=messages.at(-1);assert.equal(actual.type,'farm',actual.message);assert.deepStrictEqual(clean(actual.result),clean(original.farmInfo(S)),'chapter '+chapter);
}
const section=game.slice(game.indexOf("  let farmKey='',farmValue=null"),game.indexOf('  let PACE=[];'));
let workers=[],ticks=0;class MockWorker{constructor(){workers.push(this);this.messages=[];this.terminated=false}postMessage(m){this.messages.push(m)}terminate(){this.terminated=true}}
const scope={createPCPWorker:async()=>new MockWorker(),Worker:MockWorker,B:{runtime:{getURL:x=>x}},window:{},LIVE:live,queueMicrotask:()=>{},paused:false,panelActive:true,RAW0:'',RAWL:'',F:null,tick:()=>ticks++};vm.createContext(scope);vm.runInContext(section+';this.farmCached=farmCached;',scope);
(async()=>{
const save={adv:{chapter:1,node:1,nodes:[]},mega:{n:{x:1}},trainer:{id:1,since:2}};
assert.equal(scope.farmCached(save),null);await new Promise(r=>setImmediate(r));const first=workers.at(-1);assert.equal(first.messages.length,2);const id=first.messages[1].id;
first.onmessage({data:{type:'farm',id,result:{list:[],battle:null}}});assert.equal(ticks,1);assert(scope.farmCached(save));
for(let i=0;i<1000;i++){save.adv.battle={turn:i};assert.equal(scope.farmCached(save).battle.turn,i)}
assert.equal(workers.length,1,'battle turns must not start new drop predictions');
save.mega.n.x++;scope.farmCached(save);const active=workers.at(-1);const staleJob=active.messages.at(-1);save.mega.n.x++;scope.farmCached(save);save.mega.n.x++;scope.farmCached(save);
assert.equal(workers.length,1,'updates reuse the existing worker');assert(!active.terminated);assert.equal(active.messages.at(-1),staleJob,'newest job waits for current job');
active.onmessage({data:{type:'farm',id:staleJob.id,result:{bad:1}}});assert.equal(ticks,1,'stale result is discarded');const latestJob=active.messages.at(-1);assert.notEqual(latestJob.id,staleJob.id);assert.equal(latestJob.save.mega.n.x,4);
active.onmessage({data:{type:'farm',id:latestJob.id,result:{list:[],battle:null}}});assert.equal(ticks,2);assert(scope.farmCached(save));
scope.window.__pcpStopFarm();assert(active.terminated);scope.panelActive=false;scope.paused=true;active.onmessage({data:{type:'farm',id:latestJob.id,result:{bad:1}}});assert.equal(ticks,2);assert.equal(scope.farmCached(save),null);
console.log('Farm worker parity for all chapters and stale-result/cancellation checks passed.');

})().catch(e=>{console.error(e);process.exitCode=1});
