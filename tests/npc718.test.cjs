'use strict';
// Read-only synthetic boards. Compare every offer field, including the fields
// the older hour-partition digests do not cover (want, any, can, minScore).
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.self=global;
require('../chrome/core.js');
require('../chrome/idle416.js');
const {schedule221}=require('../chrome/market221.js');
const worker=fs.readFileSync(require.resolve('../chrome/market221.js'),'utf8');
const species=require('../chrome/data/species.json'),market=require('../chrome/data/market221.json');
const H=3600000,IDs=Object.keys(market.score).map(Number),clock=Date.now;
const bytes=x=>Buffer.byteLength(JSON.stringify(x));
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
    for(const offset of [1,23*60000+123,H-1]){
      const from=now+offset,until=from+3*H;
      assert.deepEqual(PCP.marketSlice718(data,from,until).rows,full.rows.filter(r=>r.at<until&&r.end>from));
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
  now+=H;await run('v2');assert.equal(calls.at(-1).minutes,240);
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
(async()=>{try{for(const share of [0,35,98])await check(share)}finally{Date.now=clock}})()
  .catch(e=>{console.error(e);process.exitCode=1});
