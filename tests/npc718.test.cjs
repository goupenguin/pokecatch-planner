'use strict';
// Read-only synthetic boards. Compare every offer field, including the fields
// the older hour-partition digests do not cover (want, any, can, minScore).
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.self=global;
require('../chrome/core.js');
require('../chrome/idle416.js');
require('../chrome/calc.js');
require('../chrome/save-worker.js');
const {schedule221}=require('../chrome/market221.js');
const worker=fs.readFileSync(require.resolve('../chrome/market221.js'),'utf8');
const species=require('../chrome/data/species.json'),market=require('../chrome/data/market221.json');
const H=3600000,IDs=Object.keys(market.score).map(Number),clock=Date.now;
const bytes=x=>Buffer.byteLength(JSON.stringify(x));
async function eligibility(){
  const now=Date.UTC(2026,11,26,14),s={trainer:{id:127,since:99},team:[1,2],
    adv:{chapter:0,nodes:[],unlocked:101,badges:[]},dex:{1:{n:1},4:{n:1}},stats:{battles:1},
    mons:[{uid:1,id:1,level:50,hp:60},{uid:2,id:4,level:50,hp:40}]};
  let result,seq=0;
  const worker=__pcpCreateSaveProcessor({PCP,PCC,postMessage:r=>{result=r}});
  async function key(){
    await worker({data:{type:'save',id:++seq,raw:JSON.stringify(s),active:false}});
    assert.equal(result?.type,'result',result?.message);
    return result.save.tradeKey72;
  }
  const offers=()=>schedule221(s,species,market,now,180).rows.filter(r=>r.want===1&&r.can).length;
  const k=await key(),first=offers();
  assert.ok(first>0);
  s.mons[1].hp=26;s.mons[1].xp=12;s.money=100;s.stats.battles++;
  assert.equal(await key(),k);assert.equal(offers(),first);
  s.mons[1].hp=0;const sole=await key();assert.equal(offers(),0);
  assert.notEqual(sole,k,'last healthy team member cannot be offered');
  s.mons[0].hp=10;assert.equal(await key(),sole);
  s.mons[0].hp=0;s.mons[1].hp=12;assert.notEqual(await key(),sole);
  s.mons[0].hp=1;assert.equal(await key(),k);
  s.mons[0].fav=true;assert.notEqual(await key(),k);assert.equal(offers(),0);
  delete s.mons[0].fav;s.travel={to:['johto']};assert.notEqual(await key(),k);
  console.log('PASS NPC718 standing, XP, favorite, region',first,'eligible offers removed');
}
function fixture(share){
  const dex={},mons=[];
  for(const id of IDs){
    const shiny=(id*71)%100<share;
    dex[id]={n:id%17!==4?1:0,shiny};
    if(id%4===1)mons.push({uid:mons.length+1,id,shiny});
  }
  return {trainer:{id:'board-'+share,since:100},dex,mons,team:[1,2],
    tradeWish:[{id:25,shiny:true},{id:7,shiny:false},{id:66603,shiny:true}]};
}
async function check(share){
  let now=Date.UTC(2026,11,26,20),cache={},writes=0,closed=0,valid=true;
  Date.now=()=>now;
  const save=fixture(share),raw=JSON.stringify(save),snap=PCP.slim(save,{}),calls=[];
  const store={
    async get(){return JSON.parse(JSON.stringify(cache))},
    async set(obj){cache=JSON.parse(JSON.stringify(obj));writes++}
  };
  const makeWorker=file=>{
    assert.equal(file,'market221.js');
    const api={PCP,fetch:async url=>({json:async()=>url.includes('species')?species:market}),
      postMessage:data=>w.onmessage({data:structuredClone(data)})};
    const w={terminate(){closed++},postMessage(data){calls.push(data);api.onmessage({data})}};
    api.self=api;vm.runInNewContext(worker,api);
    return w;
  };
  const run=(stamp='v1',source=snap,signal=new AbortController().signal)=>
    PCPIdle416.prepareMarketIdle577(PCPIdle416.marketIdle577(source,raw,stamp,now),
      {store,makeWorker,valid:()=>valid,signal});
  let count=0,fullBytes=0,packedBytes=0;
  function same(){
    const full=schedule221(save,species,market,now,240),data=cache.pcpMarket221Idle.data;
    assert.ok(PCP.marketBlocks718(data,now,now+4*H));
    assert.deepEqual(PCP.marketSlice718(data,now,now+4*H),full);
    const stars=PCP.marketWishes740(save.tradeWish);
    assert.deepEqual(PCP.marketSlice718(data,now,now+4*H,new Set()).rows,[]);
    for(const offset of [1,23*60000+123,H-1]){
      const from=now+offset,until=from+3*H;
      assert.deepEqual(PCP.marketSlice718(data,from,until).rows,full.rows.filter(r=>r.at<until&&r.end>from));
      assert.deepEqual(PCP.marketSlice718(data,from,until,stars).rows,
        full.rows.filter(r=>r.at<until&&r.end>from&&save.tradeWish.some(w=>w.id===r.id&&w.shiny===r.shiny)));
    }
    count+=full.rows.length;fullBytes+=bytes(full);packedBytes+=bytes(data);
  }
  // At 21:00 UTC the new tail starts at 00:00 UTC, when the weight
  // changes. Its scores must still use the 21:00 full board's reference.
  assert.equal(await run(),true);same();
  assert.equal(await run(),'hit');assert.equal(writes,1);assert.equal(calls.length,1);
  for(const [hours,minutes] of [[1,60],[2,120],[1,240],[3,180],[4,240]]){
    now+=hours*H;await run();
    assert.equal(calls.at(-1).minutes,minutes);same();
  }
  assert.equal(calls.length,6);
  assert.ok(packedBytes<fullBytes*.35,'compact cache should be smaller than 35%');
  // Foreground segments need not start on a minute. Verify every field on
  // either side of the seam, including a one-millisecond tail.
  const start=Date.UTC(2026,11,26,21,55,0,999),cut=start+3*H;
  const previous=schedule221(save,species,market,start,180);
  for(const ms of [1,5*60000+25,H-1,H+17,2*H+789]){
    const from=start+ms,until=cut+ms;
    const tail=schedule221(save,species,market,cut,ms/60000,from);
    const data=PCP.packMarket718(tail);
    assert.ok(PCP.marketBlocks718(data,cut,until));
    const rows=previous.rows.filter(r=>r.at>=from).concat(PCP.marketSlice718(data,cut,until).rows);
    const compact=PCP.packMarket718({now:from,until,rows});
    assert.deepEqual(PCP.marketSlice718(compact,from,until),schedule221(save,species,market,from,180));
  }
  now+=H;await run('v2');assert.equal(calls.at(-1).minutes,240);
  const original=cache.pcpMarket221Idle.data;
  for(const change of [v=>v.splice(-6),v=>{v.length=0},v=>{v[4]^=32}]){
    const copy=structuredClone(original);
    change(copy.blocks[1].values);
    assert.equal(PCP.marketBlocks718(copy,now,now+4*H),false,'incomplete or altered offers');
  }
  cache.pcpMarket221Idle.data.blocks[1].values.pop();
  await run('v2');assert.equal(calls.at(-1).minutes,240);same();
  cache.pcpMarket221Idle.owner='old';
  await run('v2');assert.equal(calls.at(-1).minutes,240);
  const before=writes;
  const stop=new AbortController();stop.abort();
  await assert.rejects(run('v3',snap,stop.signal));
  valid=false;await assert.rejects(run('v4'));
  assert.equal(writes,before);assert.equal(closed,calls.length);
  assert.equal(raw,JSON.stringify(save));
  console.log('PASS NPC718',share,{count,fullBytes,packedBytes,minutes:calls.map(x=>x.minutes).join(',')});
}
(async()=>{try{await eligibility();for(const share of [0,35,98])await check(share)}finally{Date.now=clock}})()
  .catch(e=>{console.error(e);process.exitCode=1});
