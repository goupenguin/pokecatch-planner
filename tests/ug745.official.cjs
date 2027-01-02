'use strict';
// The game and all saves in this test are local, synthetic fixtures.
const assert=require('node:assert/strict');
const file=process.argv[2]||process.env.PCP_PUBLIC_APP;
if(!file){console.log('SKIP optional UG745 public 0.6.40 client');process.exit(0)}
const client=require('./client673.cjs').client(file);
assert.equal(client.id,'0640');
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:f=>setTimeout(f,0)}).win;
const G=A.Game,U=A.Underground,Z=A.LegendZones,X=A.CONFIG.UNDERGROUND;
global.self=global;require('../chrome/core');
const data=require('../chrome/data/rewards.json');
const regions=A.STORY.REGIONS.filter(r=>r.key&&r.dex&&!r.follows);
const slim=s=>PCP.slim(s,{clientVersion:client.version});
function make(){
  const s=G.reset();
  for(const r of regions)r.open=true;
  Object.assign(s,{trainer:{...s.trainer,id:1,since:2},adv:{chapter:101,unlocked:101,badges:[X.OPEN_BADGE]},
    travel:{to:regions.map(r=>r.key)},mega:{g:{},s:{}},
    mons:[64602,373,716,493,49307,49317].map((id,i)=>({id,uid:'m'+i,rank:5,level:100,reg:'sinnoh'})),
    under:{day:PCP.ugDate(),used:{},sent:0,extra:3,n:2,top:170,geodes:[120,120,120,120,120],
      slots:[],opened:[0,0,0,0,0],next:['dark','crystal','ancient','frozen']}});
  return s;
}
async function mapAndBattle(){
  const s=make(),u=s.under;
  const topics=Array.from(X.THEMES,t=>t.key);
  // A missing theme uses Math.random. A revealed one is saved and stable.
  const random=A.Math.random,seen=[];
  try{
    for(const n of [0,.999999]){
      u.next[0]=null;let calls=0;
      A.Math.random=()=>{calls++;return n};
      const rolled=U.theme(0).key;
      assert(!u.next.slice(1).includes(rolled));assert.equal(u.next[0],rolled);
      const count=calls;assert.equal(U.theme(0).key,rolled);assert.equal(calls,count);
      assert(count>=1);seen.push(rolled);
    }
  }finally{A.Math.random=random}
  assert.notEqual(seen[0],seen[1]);
  u.next[0]='dark';
  const team=s.mons.slice(0,3),seq=u.n,start=100;
  const run=n=>U.simulate(team,U.theme(0),start,n);
  const a=await run(seq),b=await run(seq),changed=await run(seq+1);
  assert(a.floors>=start&&a.foes.length&&Object.keys(a.gfoes).length);
  for(const field of ['foes','gfoes','camps','at','loot','hp','xp','steps','floors'])
    assert.deepEqual(b[field],a[field],field);
  assert.notDeepEqual(changed.foes,a.foes);
  assert.notDeepEqual(changed.loot,a.loot);
  assert.equal(u.next[0],'dark');
  const next=u.next.slice(),receipt=await U.send(team.map(m=>m.uid),0,start);
  assert(receipt?.id,receipt?.error);assert.equal(u.n,seq+1);
  assert.equal(receipt.theme,'dark');assert(topics.includes(u.next[0]));
  assert(!next.includes(u.next[0]));assert.equal(u.slots.length,1);
  assert.equal(slim(s).under.next[0],u.next[0],'next map already known while away');
  assert.deepEqual(receipt.res.foes,a.foes);assert.deepEqual(receipt.res.loot,a.loot);
  console.log('PASS unknown maps draw randomly, successful dispatch reveals next, local fights and loot replay by sequence');
}
function awards(){
  const s=make(),under=s.under;
  const pool=Array.from(U.gemKinds()[4]);
  const common=['psychic','fighting','dragon','water','ground','fire','flying','rock','fairy'];
  const added=['normal','grass','electric','ice','poison','bug','ghost','dark','steel'];
  assert.deepEqual(data.top,common.map(t=>t+':4'));
  assert.deepEqual(pool,(client.version==='0.6.421'?common.concat(added):common).map(t=>t+':4'));
  assert.equal(!!slim(s).under.allGemTypes,pool.length===18);
  assert(!U.gemKinds()[3].includes('poison:3'));
  const drop=X.LOOT.ITEMS.find(x=>x.tier===4);
  for(const weights of [drop.w,drop.g]){
    assert.equal(weights[U.bandOf(149)],0);
    assert(weights[U.bandOf(150)]>0);
    assert(weights[U.bandOf(250)]>weights[U.bandOf(200)]);
  }
  for(const key of pool){
    assert.equal(U.gemPrice(key),null);
    assert.equal(U.fuseTo(key.replace(':4',':3')),null);
    assert.equal(U.gemShards(key),0);
  }
  // An eligible elite victory adds one voucher, which remains restricted
  // to its own trio even after the current edition changes.
  assert.deepEqual([1,2,3,4,5].map(t=>Z.eliteReward(t,493)),['gem','gem','gem','gem',null]);
  s.elite={493:{ed:2,picks:[{ed:1,t:2,of:['ice','electric','poison']},{ed:2,t:1,of:['ghost','dark','normal']}]}};
  assert.equal(Z.wbPick(1,2,'ghost'),null);assert.equal(Z.wbPicks().length,2);
  assert.equal(Z.wbPick(1,2,'poison'),'poison:4');assert.equal(under.gems['poison:4'],1);
  assert.equal(Z.wbPick(1,2,'poison'),null);assert.equal(Z.wbPicks().length,1);
  assert.equal(Z.wbPick(2,1,'normal'),'normal:4');assert.equal(s.elite[493].gems[1],'normal');
  assert.deepEqual([1,2,3,4,5].map(t=>Z.eliteReward(t,73831)),['gem','gem','frame','gem','gem']);
  assert.deepEqual([1,2,4,5].map(t=>Z.eliteGem(73831,t)),['ground:4','ground:4','ground:4','fire:4']);
  assert.deepEqual(Array.from(U.rankKeys(49307)),['poison:4']);
  assert.deepEqual(Array.from(U.rankKeys(49317)),['fairy:4']);
  // Ownership never gates a type. Compare both the stock and an empty box.
  const owns=s.mons;
  s.mons=[];
  assert.deepEqual(Array.from(U.gemKinds()[4]),pool);
  s.mons=owns;
  for(const start of [0,8,43,91]){
    under.opened=Array(5).fill(start);
    const forecast=PCP.rewards174(slim(s),{opened:[...under.opened]},data);
    for(const row of forecast.rows){
      const actual=row.gems.map(()=>U.openGeode(row.tier,true)?.key);
      assert.equal(actual.length,8);
      assert.deepEqual(row.gems,actual,'tier '+row.tier+' cursor '+start);
    }
  }
  for(const cursor of [0,13,497]){
    under.geodes[4]=129;under.opened[4]=cursor;
    const snap={...slim(s),ugGoal:'mega',localUnder689:true};
    const actual=Array.from({length:128},()=>U.openGeode(4,true)?.key);
    const plan=PCP.geodePlan867(snap,data,4);
    assert.deepEqual(plan.rows.filter(r=>r.available).map(r=>r.type).sort(),pool.map(k=>k.split(':')[0]).sort());
    for(const key of pool){
      const p=PCP.gemTarget745({...snap,ugGem745:key.split(':')[0]},data.top);
      assert.deepEqual(p.hits,actual.flatMap((v,i)=>key===v?[i+1]:[]),key+' cursor '+cursor);
    }
  }
  console.log('PASS',client.version,'160 mixed and 384 supreme geode draws,',pool.length,'types, floor 150+, world choices, Mega rewards and Arceus');
}
function favorites(){
  const s=make();
  const copy={...s.mons[4],uid:'copy',shiny:true};
  s.mons.push(copy);
  const read=uid=>slim(s).mons.find(m=>m.u===uid)?.fav;
  assert(G.setFav('copy',true));assert.equal(read('copy'),1);assert.equal(read('m4'),0);
  assert(G.setFav('copy',false));assert.equal(read('copy'),0);
  s.mons.pop();s.pension.mons.push({mon:copy});
  assert(G.setFav('copy',true));assert.equal(read('copy'),1);
  assert(G.setFav('copy',false));assert.equal(read('copy'),0);
  console.log('PASS favorites retain individual identity in box and pension');
}
(async()=>{await mapAndBattle();favorites();awards()})().catch(e=>{console.error(e);process.exitCode=1});
