'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=(rev,name)=>require('node:child_process').execFileSync('git',['show',rev+':chrome/'+name],{encoding:'utf8',maxBuffer:8000000});
// Keep the original performance comparison and separately check the current
// wire format, including Mega defaults and the newer calculation exclusions.
function patched(){return fs.readFileSync('chrome/save-worker.js','utf8')}
let now=1800000000000;
const W={key:[1,2,3,4],shinyRate:.125,ch:[{i:1,reg:'kanto',routes:[{nm:'A',indoor:true}]}]};
function worker(src,core){
  let reply;
  const counts={rows:0,dex:0,dict:0};
  const ctx=vm.createContext({console,counts,clock:()=>now,postMessage:x=>reply=structuredClone(x),
    fetch:async url=>({json:async()=>url.endsWith('/wild.json')?W:url.endsWith('/species.json')?{regions:{kanto:[1,2]},sp:{}}:{}})});
  vm.runInContext('self=globalThis; Date.now=clock;',ctx);
  vm.runInContext(core,ctx);
  vm.runInContext(String.raw`
    const slim0=PCP.slim;
    PCP.slim=(s,m,r)=>{if(!r.mons)counts.rows+=s.mons.length;return slim0(s,m,r)};
    for(const k of ['keys','entries']){
      const orig=Object[k];
      Object[k]=o=>{if(o?.[900]?.regs)counts.dex++;return orig(o)};
    }
    const stringify=JSON.stringify;
    JSON.stringify=(v,...args)=>{if(Array.isArray(v)&&['kanto','place'].includes(v[0]))counts.dict++;return stringify(v,...args)};
  `,ctx);
  vm.runInContext(src,ctx);
  const handler=ctx.__pcpCreateSaveProcessor(ctx);
  return {counts,buff:()=>ctx.PCP.getWildBuff(),async run(data){reply=null;await handler({data});assert.ok(reply);return reply}};
}
async function pair(revision,candidate,legacy){
  const core=read(revision,'core.js');
  const a=worker(read(revision,'save-worker.js'),core),b=worker(candidate,legacy?core:fs.readFileSync('chrome/core.js','utf8'));
  const s={fmt:2,trainer:{id:42,since:100},team:['uid0'],stats:{battles:100},adv:{chapter:1,nodes:[]},
    mz:{r:['kanto','johto'],w:['place'],dx:1,m:Array.from({length:2400},(_,i)=>['uid'+i,i+1,30,0,0,0,null,{shiny:i===55}])},
    dex:Object.fromEntries(Array.from({length:900},(_,i)=>[i+1,[1,0,1,i===55]])),
    buffs:{dex:{key:'enigma-berry',until:now+30000}},pension:{mons:[{mon:{uid:'p',id:5},candy:2}]},
    under:{slots:[{mons:[{uid:'u',id:7}]}]},candy:{run:{mons:[{src:'uid2'}]}}};
  let id=0;
  async function step(extra={},sole='uid0'){
    s.stats.battles++;s.updatedAt=now;
    const data={type:'save',quiet110:true,patch123:true,active:true,ack123:id,id:++id,raw:JSON.stringify(s),...extra};
    const x=await a.run(data),y=await b.run(data);
    let expected=x;
    if(!legacy&&x.type==='result'&&!data.lockOnly){
      // NPC718 adds the only standing party member to the NPC cache key.
      // Check the full old key and every other field, including both signatures.
      const key=JSON.parse(x.save.tradeKey72);
      assert.deepEqual(key,[null,null,null,null,null,null,null,null,[]]);
      if(sole!==null)key.push(sole);
      const tradeKey72=JSON.stringify(key);
      assert.equal(y.save.tradeKey72,tradeKey72,'NPC718 key at reply '+id);
      expected={...x,save:{...x.save,tradeKey72}};
    }
    assert.deepStrictEqual(y,expected);
    if(extra.raw==='{')assert.equal(x.type,'error');else assert.notEqual(x.type,'error',x.message);return x;
  }
  const cold=await step();assert.ok(cold.wild);assert.ok(cold.snapshot.dexShiny.includes(56));
  for(const w of [a,b])for(const k in w.counts)w.counts[k]=0;
  for(let i=0;i<20;i++){now+=1000;const x=await step();assert.deepEqual(x.delta.changes,[]);assert.equal(x.wild.n0,s.stats.battles)}
  console.log('20 saves',a.counts,b.counts);
  for(const k in a.counts){
    if(legacy)assert.ok(a.counts[k]>0,k);
    else assert.equal(a.counts[k],0,k);
    assert.equal(b.counts[k],0,k);
  }
  s.mz.m[0][3]++;assert.equal((await step()).delta.changes.length,1);
  s.pension.mons[0].candy++;assert.ok((await step()).delta.changes.length);
  s.under.slots[0].mons[0].shiny=true;assert.ok((await step()).delta.changes.length);
  s.candy.run.mons[0].src='uid3';assert.equal((await step()).delta.changes.length,2);
  s.dex[900][3]=true;s.dex[900][2]=2;assert.ok((await step()).snapshot.dexShiny.includes(900));
  for(const w of [a,b])assert.equal(w.buff().here.kanto.has(900),false);
  s.mz.m[2300][7].shiny=true;assert.ok((await step()).delta.changes.length);
  s.mz.r.reverse();await step();
  for(const w of [a,b])assert.equal(w.buff().until,s.buffs.dex.until);
  now=s.buffs.dex.until;assert.equal((await step({type:'timeTick'})).unchanged,false);
  for(const w of [a,b])assert.equal(w.buff(),null);
  await step();
  s.trainer.id++;assert.ok((await step()).snapshot.mons);
  await step({ack123:-1});const lock=await step({lockOnly:true});await step({lockOnly:true,lockAck:lock.id});
  await step();await step({raw:'{'});await step();
  if(!legacy){
    s.team.push('uid1');await step({},null);
    s.mz.m[0][7].hp=0;await step({},'uid1');
    s.mz.m[0][7].hp=1;await step({},null);
  }
  console.log('parity',revision,id);
}
(async()=>{
  await pair('6dffb9f',read('dbbb765','save-worker.js'),true);
  await pair('e55029c',patched(),false);
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
