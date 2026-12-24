'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;
const cache=new Map();global.localStorage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)};
require('./core');require('./calc');require('./compute');
const D={};for(const k of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides','rewards'])D[k]=require('./data/'+k+'.json');
PCJ.setData(D);PCJ.setLate();
const seed={id:46,since:12345},key=[24348,41597,15337,49222];
// Independent scalar reference based on official hash, no game execution.
function hash(text){let x=1779033703^(key[0]<<16|key[1]),y=3144134277^(key[2]<<16|key[3]);for(const c of text){x=Math.imul(x^c.charCodeAt(0),2654435761);y=Math.imul(y^c.charCodeAt(0),1597334677)}
x=Math.imul(x^(x>>>16),2246822507)^Math.imul(y^(y>>>13),3266489909);
y=Math.imul(y^(y>>>16),2246822507)^Math.imul(x^(x>>>13),3266489909);
return (4294967296*(2097151&y)+(x>>>0))/9007199254740992}
function ref(seed,seq,kind){let v=[0,1,2,3].map(i=>Math.floor(hash(seed.since+':'+seed.id+'|away|under|'+seq+'|'+kind+'|'+i)*2**32)|0);return()=>{let n=((v[0]+v[1])|0)+v[3]|0;v=[v[1]^(v[1]>>>9),v[2]+(v[2]<<3)|0,((v[2]<<21)|(v[2]>>>11))+n|0,v[3]+1|0];return(n>>>0)/2**32}}
for(const id of [1,46,9999])for(const seq of [0,1,12,9876])for(const kind of ['fight','plan']){
 const z={...seed,id},a=PCP.ugDice252(z,seq,kind),b=ref(z,seq,kind);for(let i=0;i<1000;i++)assert.equal(a(),b(),[id,seq,kind,i].join('/'));
}
assert.equal(PCP.ugDice252(seed,-1,'plan'),null);
for(let n=0;n<=60;n++)assert(Math.abs(PCP.ugStoneChance252(n)-Math.min(1,.1+Math.max(0,n+2-10)*.025))<1e-12);
const facts=D.rewards,base={trainer:seed,adv:{unlocked:101},mons:[],mega:{},under:{slots:[],geodes:[1,2,3,4,5]},travel:{to:Object.keys(facts.by)}};
const state=PCP.slim(base),p={opened:[0,1,2,3,44],fossil:6,eggs:[]};
for(const dry of [0,8,9,20,35,100]){
 state.under.stoneDry=dry;const r=PCP.rewards174(state,p,facts),bits=[0,0,0],expected=[];let d=dry;
 for(let j=0;j<128;j++){const i=p.opened[4]+j,roll=k=>hash(seed.since+':'+seed.id+'|geode4|'+i+'|'+k);
 const pool=[0,1,2].filter(k=>bits[k]!==3);if(!pool.length)break;
 if(roll(20)>=PCP.ugStoneChance252(d)){d++;continue}d=0;
 const id=pool[Math.floor(roll(21)*pool.length)],sh=bits[id]===1||(!bits[id]&&roll(22)<.1);bits[id]|=sh?2:1;expected.push({at:j+1,id,sh});}
 assert.deepEqual(r.stones,expected);assert.equal(r.dry,dry);
 const n=PCP.rewardStats174.draws;assert.deepEqual(PCP.rewards174(state,p,facts),r);assert.equal(PCP.rewardStats174.draws,n);
}
// The original counts the current opening before evaluating pity, so pre-open 44 remains 44.
state.under.stoneDry=null;assert.equal(PCP.rewards174(state,p,facts).dry,44);state.mega.g={[facts.stones[0]]:1};assert.equal(PCP.rewards174(state,p,facts).dry,0);
const saved=PCP.slim({...base,under:{slots:[{bay:0,theme:'dark',from:150,end:1000,mons:[],res:{floors:152,steps:100,loot:[[],[{k:'geode',t:4},{k:'item',id:'rare-candy'},{k:'money',n:23},{k:'shards',n:5},{k:'fossil',id:142}]]}},{bay:1,theme:'dark',from:1,end:2000,recalled:2,mons:[],res:{floors:1,steps:100,loot:[[{k:'geode',t:4}]]}}]}});
const settled=PCP.ugKnownSettlement252(saved);assert.equal(settled.rows.length,1);assert.equal(settled.total.geo[4],1);assert.equal(settled.total.candy,1);assert.equal(settled.total.money,23);assert.equal(settled.total.shards,5);assert.equal(settled.total.fossils,1);
const team=[445,149,373].map((i,n)=>({u:n+1,i,l:100,s:0,r:5})),sh={bonus:()=>0,ugLimit:721};
for(const b of PCC.ugBiomes()){
 const old=PCC.ugDepth(b,team,sh,150,16,7,[]);
 const a=PCC.ugFixed252(b,team,sh,150,seed,0);assert(a&&a.floor>=149&&a.floor<=1000);
 const calls=PCC.ugStats.simulations;assert.deepEqual(PCC.ugFixed252(b,team,sh,150,seed,0),a);assert.equal(PCC.ugStats.simulations,calls);
 const other=PCC.ugFixed252(b,team,sh,150,seed,1);assert.notEqual(other.seq,a.seq);
 assert.equal(PCC.ugDepth(b,team,sh,150,16,7,[]),old);console.log(b,old.toFixed(1),'fixed model',a.floor,other.floor);
}
console.log('PASS 24,000 plan/fight rolls; 61 pity boundaries; 6 ownership/pity streams; recall-safe settlement; 6 zones cached and legacy average retained');
// Current selected team uses a single modeled path; alternate comparison
// must never alter the original order or modify the stored save.
const ss=PCP.slim({...base,mons:team.map(m=>({uid:m.u,id:m.i,level:m.l,rank:m.r})),under:{n:0,slots:[],geodes:[0,0,0,0,0]}});
const job={k:'cur',theme:'dark',uids:team.map(m=>m.u),start:150,compare252:100,goal252:'mega',fixed252:true,fixedOnly252:true,offset252:0};
let out=PCJ.run(job,ss,'2.0.7-test');assert(out.fixed252&&out.fixed252.seq===0&&out.fixedOnly252);
const old=JSON.stringify(ss);assert.deepEqual(PCJ.run(job,ss,'2.0.7-test'),out);assert.equal(JSON.stringify(ss),old);
const next=structuredClone(ss);next.under.seq++;assert.equal(PCJ.run(job,next,'2.0.7-test').fixed252.seq,1);
const a=PCP.ugPreview(ss,150,200);a.geo[4]=999;assert.notEqual(PCP.ugPreview(ss,150,200).geo[4],999);
console.log('PASS fixed-only current job, alternate start, memo sequence isolation and no save mutations');
