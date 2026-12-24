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

// Digests of ordered rows from a separate offline run of the 0.6.313 WorldTrade board.
// The fixtures are synthetic. No player snapshots or game source are needed.
const golden=[
 [0,8289,'58166261b2df7c592289fbf2cb0af069910eba9fc6ea8f3137275266b1ef39f7'],
 [20,8295,'4be13b2ccf3ff92560cc0805e9ae5bfd902c5b5267f2d3224d0ec9ce8c9600a1'],
 [35,8288,'dd71721db5a61f4c14b3999a2baf46f829fc6570f8cf39d2590b17acb361d67a'],
 [61,8296,'039dc00136b262677cdbeb1c65d4979d173a822e238aa23cc667e7116bab5827'],
 [79,8287,'44bf67d195c49303c73e17839e1c61c7ecf97489bf1894367ed1bbcade30c8ad'],
 [98,8286,'056bcbe39c7426e6659120941b3db0c6c060d9c7aec8b9130d596b694f42284a']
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
