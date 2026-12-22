'use strict';
global.self=global;require('./core');
const assert=require('node:assert/strict');
const D=Object.fromEntries(['species','wild','capture','breed','evo'].map(k=>[k,require('./data/'+k+'.json')]));
D.pace8=3200;
const now=Date.UTC(2026,11,15,0);
for(const [instant,hours] of [['2026-03-28T23:00Z',23],['2026-10-24T22:00Z',25],['2026-12-15T00:00Z',23]]){
 const t=Date.parse(instant);assert.equal(PCP.marketEnd140(t)-t,3600000*hours);
}
const offer=(id,uid,weight,addWish=0)=>({key:id+'-'+uid,id,t:0,give:{uid},at:now,end:now+30000,weight,addWish});
const offers=[offer(1,11,5),offer(2,11,4),offer(1,12,4),offer(3,13,90,3),offer(4,14,80,4)];
assert.deepEqual(PCP.chooseTrade140(offers,[2],0,now).picks.map(x=>x.weight),[4,4]);
assert.deepEqual(PCP.chooseTrade140(offers,[2],1,now).picks.map(x=>x.weight),[90,5]);
assert.equal(PCP.chooseTrade140(offers,[1],2,now+30000).picks.length,0);
const s={trainer:{since:4,id:20},adv:{unlocked:101},travel:{to:['johto','hoenn','sinnoh','unova','kalos']},
 dex:Object.fromEntries(Array.from({length:721},(_,i)=>[i+1,{n:1,shiny:i%2===0}])),
 mons:Array.from({length:720},(_,i)=>({id:1+Math.floor(i/2)*2,level:50,uid:i+1,shiny:true}))};
const before=JSON.stringify(s),r=PCP.tradeReport72(s,D,now);
assert.equal(before,JSON.stringify(s));assert(!r.daily.actual.picks.length&&r.daily.add.length&&r.daily.list.length);
for(const picks of [r.daily.list]){
 assert.equal(new Set(picks.map(x=>x.give.uid)).size,picks.length);
 assert.equal(new Set(picks.map(x=>x.id)).size,picks.length);
 for(const x of picks){
   assert(r.daily.until>now&&r.eligible.includes(x.id)&&r.missing.includes(x.id));
   assert(x.hours===null||x.hours>0);
   assert(picks.filter(y=>y.t===x.t).length<=r.left[x.t]);
 }
}
const full={...s,tradeWish:[1,3,5,7,9].map(id=>({id,shiny:true}))};
assert.deepEqual(PCP.tradeReport72(full,D,now).daily.add,[]);
const safe=PCP.tradeReport72({...s,mons:s.mons.map((m,i)=>i%2?{...m,fav:true}:{...m,taste:{up:{spe:1}}})},D,now);
assert(!safe.safe.length&&!safe.daily.list.length&&!safe.daily.actual.picks.length);
const ledger=new Map([['a',{id:2,want:3,any:false,at:now,end:now+20,forecast:now-1}],['b',{id:1,want:3,any:false,at:now,end:now+1,forecast:now-1}]]);
const real={key:'a',id:2,want:3,any:false};
assert.equal(PCP.verifyTrade140(ledger,{...real,group:true},now),false);
assert(PCP.verifyTrade140(ledger,real,now));assert(ledger.get('a').ok);
assert(!PCP.verifyTrade140(ledger,real,now));
assert(PCP.verifyTrade140(ledger,{...real,key:'b'},now));assert(!ledger.get('b').ok);
console.log('PASS Paris DST, competing wishes, inventory safety, no writes, verified offers only');
