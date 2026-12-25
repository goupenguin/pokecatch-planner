'use strict';
// Known plate pools, stop at uncertain dispatches, and measure equal synthetic saves.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {performance}=require('node:perf_hooks');
const read=f=>fs.readFileSync(require.resolve('../chrome/'+f+'.js'),'utf8');
const before=cp.execFileSync('git',['show','945151d:chrome/core.js'],{encoding:'utf8'});
function load(src){const ctx={Date:class extends Date{static now(){return 1798159900000}}};ctx.self=ctx;vm.runInNewContext(src,ctx);return ctx.PCP}
const old=load(before),now=load(read('core')),code=read('compute');
const link=new Function('PCP',code.slice(code.indexOf('function linkLoot499('),code.indexOf('function dispatchDay('))+';return linkLoot499')(now);
const types=Object.values(require('../chrome/data/rewards.json').arceus).map(a=>a[0].split(':')[0]);
const raw={trainer:{id:1,since:2},adv:{chapter:101,unlocked:101,badges:['Maître Kalos']},seen:{493:1},
  travel:{to:['kanto','johto','hoenn','sinnoh','unova','kalos']},mons:[],
  under:{n:0,extra:3,slots:[],plates:Object.fromEntries(types.slice(0,16).map(k=>[k,1]))}};
const snap=now.slim(raw);
const row=i=>({b:'ancient',team:[1,2,3],start:150,conditional252:{seq:i},fixed252:{floor:260,seq:i}});
const route=[0,1,2].map(row);
assert.equal(snap.under.plateRemaining252,1);
const points=(row,p)=>p.geo[4];
assert.equal(link(snap,route,points),3);
assert.equal(route[0].fixed252.loot.plateRolls,1);
assert.equal(route[1].fixed252.loot.plateRolls,0);
const emptied={...snap,under:{...snap.under,plateRemaining252:0}};
for(let i=1;i<=2;i++){
 const r=route[i],q=now.ugPreview(emptied,150,260,i);
 assert.deepEqual(r.fixed252.loot,q);
 assert.deepEqual(r.conditional252.geo,q.geo);
 assert.equal(r.mega,q.geo[4]);assert.equal(r.value,r.mega);
 assert.equal(r.expectedGeodes,q.geo.reduce((a,b)=>a+b));
}
for(const change of [r=>r[1].b=null,r=>r[1].fixed252.seq=3,r=>r[1].team.pop(),r=>r[1].fixed252=null]){
 const r=[0,1,2].map(row);change(r);
 assert.equal(link(snap,r,points),0);assert.equal(r[2].fixed252.loot,undefined);
}
assert.equal(link({...snap,under:{...snap.under,seqKnown252:false}},[0,1].map(row),points),0);
assert.equal(now.ugPreviewChain(snap,[{start:0,last:150}]),null);
assert.equal(now.ugPreviewChain(snap,[{start:25,last:6}]),null);
assert.equal(now.ugPreviewChain(snap,[{start:150,last:149}])[0].plateRolls,0);
const cache=new WeakMap(),reuse={drops499:cache};
const slots=raw.under.slots;
for(let b=0;b<4;b++){
 const loot=Array.from({length:500},(_,i)=>[{k:'geode',t:i%5},{k:'money',n:8},{k:'shards',n:2},
   ...(i%17===0?[{k:'fossil',id:138,reg:'kanto'}]:[]),...(i===30?[{k:'plate',type:'fairy',t:3}]:[])]);
 slots.push({bay:b,from:1,mons:[],res:{floors:500,at:loot.map((_,i)=>i+1),loot}});
}
const a=now.slim(raw,{},reuse);
const key=slots[0];
assert.deepEqual(now.slim(raw),a);
assert.equal(cache.get(key).list.length,30);
assert.equal(a.under.slots[0].loot.fossils,30);
assert.equal(now.ugKnownSettlement252(a).total.geo[3],403);
raw.under.plates.fairy=1;
const full=now.slim(raw,{},reuse);
assert.equal(now.ugKnownSettlement252(full).total.geo[3],404);
assert.deepEqual(now.slim(raw),full);
delete raw.under.plates.fairy;
slots[0]={...key,start:1000,recalled:3800};
const rec=now.slim(raw,{},reuse);
assert.equal(rec.under.slots[0].loot.direct,1);
assert.deepEqual(now.slim(raw),rec);
slots[0]=key;
function cycle(p,n,cold){
 let money=0;
 const start=performance.now();
 for(let i=0;i<n;i++){
   const s=p.slim(raw,{},cold?{drops499:new WeakMap()}:reuse);
   money+=s.under.slots.reduce((k,r)=>k+r.loot.money,0);
 }
 assert.equal(money,n*16000);
 return performance.now()-start;
}
for(const cold of [true,false]){
 const times=[[],[]];
 for(let i=0;i<11;i++)for(const j of i%2?[0,1]:[1,0]){
   const t=cycle([old,now][j],160,cold);if(i>1)times[j].push(t);
 }
 const [b,n]=times.map(t=>t.sort((a,b)=>a-b)[4]);
 console.log(cold?'cold':'warm',b.toFixed(3),n.toFixed(3),(100*n/b).toFixed(1)+'%');
}
console.log('PASS known prefix, unknown barriers, plate depletion, all fossils, recall, cache invalidation');
