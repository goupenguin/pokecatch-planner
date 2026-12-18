// Compare complete worker messages against the previous published extension.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const raw=require('../save/save-real.json');
const mutations=[()=>{},x=>{x.stats=x.stats||{};x.stats.battles=(x.stats.battles||0)+1},x=>{x.adv=x.adv||{};x.adv.hp=123;const m=(x.mons||[]).find(m=>m.uid===(x.team||[])[0]);if(m)m.hp=123},x=>{if(x.fmt===2&&x.mz&&x.mz.m&&x.mz.m[0])x.mz.m[0][3]=(x.mz.m[0][3]||0)+1;else if(x.mons&&x.mons[0])x.mons[0].xp=(x.mons[0].xp||0)+1}];
async function run(dir){
 const clock=class extends Date{constructor(...a){super(...(a.length?a:[1765500000000]))}static now(){return 1765500000000}};
 let msg;const c={console,Date:clock,Intl,structuredClone,postMessage:m=>msg=m};
 c.self=c;vm.createContext(c);
 c.importScripts=(...args)=>args.forEach(f=>vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c));
 c.fetch=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dir,'data',path.basename(url))))});
 c.importScripts('save-worker.js');
 const out=[];
 for(const [i,mutate] of mutations.entries()){
  const save=structuredClone(raw);mutate(save);msg=null;
  await c.onmessage({data:{type:'save',id:i+1,raw:JSON.stringify(save),active:true,device:'test',why:'test'}});
  assert.equal(msg?.type,'result');assert(msg.snapshot.mons.length>0);if(msg.observation)assert.equal(msg.observation.b,save.stats.battles);
  out.push(JSON.parse(JSON.stringify(msg)));
 }
 return out;
}
(async()=>{assert.deepEqual(await run(__dirname),await run(path.join(__dirname,'../baseline-2.0.26')));console.log('PASS all save worker outputs across battle, HP and XP changes')})();
