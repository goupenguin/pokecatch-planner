const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.resolve(__dirname,'..'),dir=__dirname,base=path.join(root,'baseline-2.0.26');
const read=n=>JSON.parse(fs.readFileSync(path.join(dir,'data',n+'.json'),'utf8'));
const live=read('live'),rt=read('route'),by={},meta={};
for(const [k,arr] of Object.entries(rt.r||{}))for(const o of arr||[]){if(!o||o.kind!=='wild')continue;const m=by[o.ci]||={};m[k]||=new Set();for(const n of o.nodes||[])if(n&&n.nm)m[k].add(n.nm);const mm=meta[o.ci]||={};const cur=mm[k],last=o.nodes&&o.nodes[o.nodes.length-1];if(last&&(!cur||(last.to||0)>cur.to))mm[k]={pos:last.pos,from:o.nodes[0].from||1,to:last.to||0,nSteps:o.nSteps||0}}
live.rtNodes=by;live.rtMeta=meta;
function worker(folder){const msgs=[],ctx={steps:0,self:{postMessage:x=>msgs.push(x)}};vm.createContext(ctx);ctx.importScripts=n=>vm.runInContext(fs.readFileSync(path.join(folder,n),'utf8'),ctx);let code=fs.readFileSync(path.join(folder,'farm-worker.js'),'utf8');if(folder===base)code=code.replace(/(for\(let k=(?:n|q|rn);k<(?:n|q|rn)\+50000[^\{]*\{)/g,'$1 globalThis.steps++;');vm.runInContext(code,ctx);ctx.self.onmessage({data:{type:'init',live}});return {send(d){ctx.self.onmessage({data:d});return JSON.parse(JSON.stringify(msgs.at(-1)))},get steps(){return ctx.steps}}}
const a=worker(base),b=worker(dir),raw=JSON.parse(fs.readFileSync(path.join(root,'save/save-real.json'),'utf8'));let comparisons=0;
for(let chapter=0;chapter<live.ch.length;chapter++){
 const s=structuredClone(raw);s.adv={chapter,node:0,nodes:Object.keys(live.ch[chapter][2]||{}).map(name=>({name,type:'wild'}))};s.mega||={};s.mega.n||={};s.mega.q||={};
 for(let n of [0,1,2,3,10,11,12,20,50,100,101,100,1000]){
  for(const d of live.drops)s.mega.n[d.tag||d.gem]=n;for(const p of live.spots)s.mega.q[p.gem]=n;
  const input={type:'farm',id:comparisons,save:s};assert.deepStrictEqual(b.send(input),a.send(input),`chapter ${chapter} step ${n}`);comparisons++;
 }
}
for(const rd of live.raids||[]){
 const s=structuredClone(raw);s.adv={chapter:0,node:0,nodes:[],battle:{megaRaid:rd.key}};s.mega||={};s.mega.r||={};
 for(const n of [0,1,2,10,11,50,51,500,500,499]){s.mega.r[rd.key]=n;const input={type:'farm',id:comparisons,save:s};assert.deepStrictEqual(b.send(input),a.send(input),`raid ${rd.key} step ${n}`);comparisons++}
}
console.log(JSON.stringify({comparisons,baselineSteps:a.steps,stats:b.send({type:'stats'}).stats}));
