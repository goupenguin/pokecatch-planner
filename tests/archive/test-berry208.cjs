'use strict';
const assert=require('node:assert/strict');global.self=global;
const store=new Map();global.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
for(const f of ['core','calc','farm150'])require('./'+f+'.js');
const F=PCFarm150;const p=F.config162({},'smart');
function snap(id,star=40,egg=20){return {seed:{since:10,id},story:{chapter:101,unlocked:101},items:{'starf-berry':star,'belue-berry':egg},eggLaid:0,team:[1,2,3,4,5,6],mons:[25,1,2,3,4,5,64602,484,72571,74451].map((i,j)=>({u:j+1,i,w:'box',s:true,l:j>=6?100:50,r:5})),under:{slots:[],used:{}}}}
const t0=Date.parse('2026-12-17T00:00:00+01:00');
const s=snap(14,1,1);const test=F.home164(s,p,t0);assert.equal(test.ci,83);assert(test.leadUid);assert.equal(F.route162(p,s,t0,t0,t0+3600000).ci,83);
s.items['starf-berry']=90;s.items['belue-berry']=45;assert.equal(F.home164(s,p,t0+3600000).ci,101);
const other=snap(15,0,0);assert.equal(F.home164(other,p,t0+3600000).ci,83);
assert.equal(F.home164(s,p,t0+3600000).ci,101);assert.deepEqual(F.home164(s,p,t0+86400000).berry208.net,[0,0]);
const zero=snap(16,0,0);assert.equal(F.home164(zero,p,t0).ci,83);
assert.equal(F.home164(zero,{mode:'rare'},t0).ci,101);
assert.equal(F.home164({...zero,items:undefined},p,t0).ci,101);
assert.equal(F.home164({...zero,story:{unlocked:100}},p,t0),null);
let runs=[];
for(let round=0;round<2;round++){
 let x=snap(100+round,50,20),star=50,egg=20,g=0,k=0,swaps=0,last=101;
 const consumption=round?.30:.25;
 for(let i=0;i<48;i++){
   const at=t0+i*1800000;
   x.items['starf-berry']=Math.floor(star);x.items['belue-berry']=Math.floor(egg);
   x.eggLaid=Math.floor(i*consumption/2);
   const route=F.home164(x,p,at);assert(route.leadUid&&[83,101].includes(route.ci));
   const night=PCP.wildPhaseAt(at)==='night';x.story.chapter=route.ci;
   if(last!==route.ci)swaps++;last=route.ci;
   if(route.ci===83){g++;star+=(night?1.21:1.09)/2;egg+=(night?.50:.40)/2}
   else{k++;star+=(night?.32:.37)/2;egg+=(night?.11:.05)/2}
   star-=.5;egg-=consumption/2;
 }
 assert(star>=51-1e-9,JSON.stringify({star,egg,g,k}));assert(egg>=21);
 runs.push({round:round+1,giant:g/2,kalos:k/2,starNet:+(star-50).toFixed(2),belueNet:+(egg-20).toFixed(2),swaps});
}
console.log('PASS 2 daily 48-step deterministic projections, inventory & day/account isolation, no forced rare-mode change',JSON.stringify(runs));

const game=require('node:fs').readFileSync(__dirname+'/game.js','utf8');
const selector=game.match(/const key=Object.keys\(bag\).find\(k=>[^\n]+/)[0];
const policy=game.slice(game.indexOf('const evo224='),game.indexOf('let reason169='));
const select=new Function('bag','a','s',policy+selector+'return key');
const sell=(bag,a)=>select(bag,a,{mons:[{i:1}]});
assert.equal(select({'fire-stone':3},{stock:{}},{mons:[{i:37}]}),undefined);
assert.equal(sell({'fire-stone':3},{stock:{'fire-stone':3}}),undefined);
assert.equal(sell({'starf-berry':50,'belue-berry':30,'fire-stone':3},{stock:{}}),'fire-stone');
assert.equal(sell({'starf-berry':50,'belue-berry':30},{stock:{}}),undefined);
console.log('PASS real auto-sale selector excludes both berries');
