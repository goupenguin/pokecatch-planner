'use strict';
// Offline replay with an optional path to the 0.6.32 public snapshot.
const assert=require('node:assert/strict'),vm=require('node:vm');
const js=require('node:fs').readFileSync(process.argv[2]||'dist/public478-app.js','utf8');
assert.equal(require('node:crypto').createHash('sha256').update(js).digest('hex'),
 'a209244c0ee7265284ae49e44d7bfd1a301a923fc2432ec23890ff89291ccbf5');
function cut(left,right){
 const i=js.indexOf(left),j=js.indexOf(right,i);
 assert(i>=0&&j>i&&j-i<20000,left);return js.slice(i,j);
}
global.self=global;
require('../chrome/core.js');
require('../chrome/tower.js');
const data=require('../chrome/data/rewards.json');
const ids=data.by.kanto.eggs;
const monday=Date.parse('2026-12-28T00:00Z'),old='2026-12-21',week='2026-12-28';
let now=monday-1,room=false,dup=false,saves=0;
const tower={bpSince:1,paid:{'2026-12-07':200},best:{week:old,floor:200}};
const S={trainer:{since:456,id:123},tower,mons:[]};
const fixedRoll=vm.runInNewContext('const '+cut('En=[24348,41597','function co(){const h=ie()')+'Qn',{y:S});
// Supply the already eligible Kanto bases. Stub family, capacity and receipt services.
const Game={S,time:()=>now,fixedRoll,DEX:Object.fromEntries(ids.map(id=>[id,{}])),
 nativeHome:()=>'kanto',famPool:()=>S.mons,famRoot:id=>data.roots[id]||id,
 isDup:()=>dup,hasRoom:()=>room,makeMon:(id,level,x)=>({id,level,...x}),maxHp:()=>1,
 receive:m=>dup?{dup:{xp:1}}:(S.mons.push(m),{isNew:true}),save:()=>saves++};
const CONFIG=vm.runInNewContext('({'+cut('TOWER:{STEPS:{from:',',SHOP:[')+'},PENSION:{EGG_LEVEL:5}})');
const a={CONFIG,Game,STORY:{REGIONS:[{key:'kanto',dex:[1,151]}]},EVOLUTIONS:{},POKEDEX:ids.map(id=>({id}))};
vm.runInNewContext(cut('a.Tower=function(){',',a.CandyRun=function()'),{a,e:x=>x});
const T=a.Tower,queue=()=>Array.from(tower.eggs||[],x=>x.w+':'+x.f);
const forecast=()=>PCP.rewards174({seed:S.trainer,story:{unlocked:1,chapter:1},travelTo:[],
 mons:S.mons.map(m=>({i:m.id,s:true,reg:'kanto'}))},tower,data,T.weekKey());
async function run(){
 assert.equal(T.weekKey(),old);assert.equal(PCT.weekKey(now),old);
 T.catchUp();assert.deepEqual(queue(),[80,150,200].map(f=>old+':'+f));
 tower.run={week:old,floor:201};now++;
 assert.equal(T.weekKey(),week);assert.equal(PCT.weekKey(now),week);
 assert.equal(T.run(),null);assert.equal(T.eggsWaiting(),3);
 tower.best={week,floor:150};
 {
   const snapshot=JSON.stringify(tower);
   assert.deepEqual(forecast().map(x=>[x.waiting,x.catchUp]),
     [[true,false],[true,false],[true,false],[false,true],[false,true],[false,false]]);
   assert.equal(JSON.stringify(tower),snapshot);
 }
 const before=forecast().filter(x=>x.w===week).map(x=>x.f);
 T.catchUp();T.catchUp();
 assert.deepEqual(queue(),[old+':80',old+':150',old+':200',week+':80',week+':150']);
 assert.deepEqual(Object.keys(tower.paid).sort(),[old,week]);
 assert.deepEqual(forecast().map(x=>x.f),[80,150,200,80,150,200]);
 assert.deepEqual(before,[80,150,200],'missing paid');
 console.log('best=150, paid[current] absent; planner before catchUp',before,'official added',queue().slice(3));
 const start=queue(),n=saves,initial=forecast();
 assert((await T.openEgg()).error);assert.deepEqual(queue(),start);
 assert.equal(saves,n);assert.equal(S.mons.length,0);assert.deepEqual(forecast(),initial);
 room=true;
 const actual=[];
 for(const tw of start){
   const head=forecast()[0],receipt=await T.openEgg();
   assert.equal(receipt.mon.tw,tw);assert.equal(receipt.mon.shiny,true);
   assert.equal(head.id,receipt.mon.id);assert.equal(head.waiting,true);
   actual.push(receipt.mon.id);assert.deepEqual(queue(),start.slice(actual.length));
 }
 assert.equal(await T.openEgg(),null);assert.equal(saves,n+5);
 const naive=initial.slice(0,5).map(x=>x.id);assert.notDeepEqual(actual,naive);
 assert.deepEqual(actual,initial.slice(0,5).map(x=>x.chainId));
 console.log('FIFO',start,'static',naive,'recomputed + official',actual);
 tower.best.floor=200;T.catchUp();assert.deepEqual(queue(),[week+':200']);
 room=false;dup=true;
 assert.equal((await T.openEgg()).duplicate,true);assert.equal(T.eggsWaiting(),0);
 assert.equal(S.mons.length,5);assert.equal(await T.openEgg(),null);
 // Inject a nonchronological pending queue to distinguish FIFO from sorting.
 dup=false;tower.eggs=[{w:week,f:150},{w:old,f:80}];
 const blocked=forecast()[0].id;
 assert((await T.openEgg()).error);
 S.mons.push({id:blocked,shiny:true});
 const changed=forecast()[0].id;assert.notEqual(changed,blocked);
 room=true;
 const retried=await T.openEgg();
 assert.equal(retried.mon.id,changed);assert.equal(retried.mon.tw,week+':150');
 assert.deepEqual(queue(),[old+':80']);
 console.log('PC retry after synthetic ownership change',blocked,'->',changed);
 {
   assert.deepEqual(forecast().map(x=>x.w+':'+x.f),[old+':80']);
   for(const bestWeek of [old,week])for(const floor of [79,80,149,150,199,200])
   for(const paid of [undefined,{}, {[week]:0},{[week]:80},{[week]:150},{[week]:200}]){
     tower.best={week:bestWeek,floor};
     tower.eggs=[{w:old,f:200}];
     if(paid) tower.paid={...paid};else delete tower.paid;
     const summary=PCT.week477(week,{bestWeek,bestFloor:floor,paid},200,10);
     const preview=forecast(),due=preview.filter(x=>x.catchUp);
     assert.equal(summary.catchUp.eggs,due.length);
     const expected=preview.filter(x=>x.waiting||x.catchUp).map(x=>x.w+':'+x.f);
     T.catchUp();T.catchUp();
     assert.deepEqual(queue(),expected);
     assert.deepEqual(forecast().filter(x=>x.waiting).map(x=>x.w+':'+x.f),expected);
     assert(!forecast().some(x=>x.catchUp));
   }
   tower.best={week,floor:150};delete tower.paid;
   tower.eggs=[{w:week,f:150},{w:old,f:80}];
   assert.deepEqual(forecast().map(x=>[x.w,x.f,x.waiting,x.catchUp]),
     [[week,150,true,false],[old,80,true,false],[week,80,false,true],[week,200,false,false]]);
   T.catchUp();assert.deepEqual(queue(),[week+':150',old+':80',week+':80']);
   console.log('PASS 72 weekly cases + pending overlap');
 }
 console.log('PASS UTC rollover, paid cleanup, FIFO, PC full, retry, duplicate receipt');
}
run().catch(e=>{console.error(e.stack.slice(-1200));process.exitCode=1});
