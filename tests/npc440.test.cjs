'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {schedule221}=require('../chrome/market221.js');
const data=require('../chrome/data/species.json'),market=require('../chrome/data/market221.json');
const ids=Object.keys(market.score).map(Number);
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const now=Date.parse('2026-12-24T03:24:01.123Z'),duration=180;
function fixture(share){
  const dex={},mons=[];
  for(const id of ids){
    const normal=share===0||id%17!==4,shiny=(id*71)%100<share;
    dex[id]={n:normal?1:0,shiny};
    if(normal&&id%4===1&&![132,442,479,636,637,610,611,612].includes(id))
      mons.push({uid:'sim-'+id,id,shiny:shiny&&id%3!==2});
  }
  return {trainer:{id:'npc-fixture-'+share},dex,mons,team:[],
    tradeWish:[{id:25,shiny:true},{id:7,shiny:false},{id:66603,shiny:true}]};
}
function rowsOf(s){return schedule221(s,data,market,now,duration).rows.map(r=>[r.at,r.end,r.tier,r.id,!!r.shiny,r.wish,r.missing])}

// Digests of ordered rows verified 100% against official 0.6.332 WorldTrade.board().
// The fixtures are synthetic. No player snapshots or game source are needed.
const golden=[
 [0,8279,'949283d770640a9cef8d65b363a92b9b23f7c46d08707732ad22123d479ab944'],
 [20,8295,'12503f4531858b570b8c05a4766f5d1f0f5665a7d8ddc0f3af367c65d825fbaa'],
 [35,8288,'7034e4feb19153b6307ed5bd03f76eaa122da57ce7c083ba4754d9c81b226b8c'],
 [61,8296,'de3879b50e500b112b40964b847f21ea048ac5c824f706bd59472e1122b28436'],
 [79,8287,'44bf67d195c49303c73e17839e1c61c7ecf97489bf1894367ed1bbcade30c8ad'],
 [98,8288,'519a142d510d99c646f05398d32929f19844965cae0e6df8fe185ede7cf4a008']
];
let total=0;
for(const [share,count,digest] of golden){
  const s=fixture(share),before=hash(s),rows=rowsOf(s);
  assert.equal(rows.length,count);
  assert.equal(hash(rows),digest,'NPC mismatch for synthetic fixture '+share);
  assert.equal(hash(s),before);
  total+=rows.length;
}
const empty=fixture(0);
empty.mons=[];
assert.ok(rowsOf(empty).length);
assert.throws(()=>rowsOf({...empty,link:true}),/跨区/);
// An existing order and one with updated coefficients must not share cached decisions.
const order={id:'fixture-1',world:true,at:now,expires:now+180*60000,mon:{shiny:true},
  tx:8,tf:.17,tp:.012,tr:.82,t0:15,tt:90,ta:.25};
assert.equal(PCP.npcTime409(order),1798083001123);
assert.equal(PCP.npcTime409({...order,tf:.13,tp:.009}),1798083769123);
assert.equal(PCP.npcTime409(order),1798083001123);
console.log('PASS NPC 0.6.313',total,'offers, six board digests, immutable inputs and cross-region guard');
