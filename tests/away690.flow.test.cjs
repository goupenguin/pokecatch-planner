'use strict';
// Exercise the waiting and return handshake with isolated in-memory snapshots.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('chrome/game.js','utf8');
function part(a,b){
  const start=src.indexOf(a),end=src.indexOf(b,start);
  assert(start>0&&end>start);return src.slice(start,end);
}
const control=part('  function sameAway677(', '  // A prediction alone')+
  part('  function check690(', '  function captureState690(')+
  part('  async function dispatch690(', '  async function start690(');
const original={lastTick:120,adv:{battle:{turn:3}},team:[1,2],buffs:{capture:{until:130}},
  pension:{tick:5,mons:[{uid:'A',candy:10}]}};
async function test(patch={},options={}){
  const j={started:Date.now(),minutes:5,turn:3,token:'test',sample:{raw:JSON.stringify(original)},phase:'sampled'};
  let closed=0;
  const ctx={live690:j,document:{hidden:true,querySelector:q=>options.modal&&q.includes('#modal-root')},
    navigator:{onLine:true},dead:()=>false,paused:false,known677:()=>true,conflict103:()=>false,AUTO:{},
    rawSave:()=>JSON.stringify({...original,...patch}),close690:()=>{closed++;ctx.live690=null}};
  vm.runInNewContext(control,ctx);
  const call=(op,change)=>ctx.dispatch690({op,token:'test',turn:3,...change},j);
  assert((await call('arm',{token:'stale'})).error);
  assert.equal(closed,0);
  if(options.stop){
    const r=await call(options.arm?'arm':'probe',options.order?{turn:2}:{});
    assert(r.error);assert.equal(j.phase,'sampled');assert.equal(closed,1);return;
  }
  assert((await call('probe')).ok);assert.equal(j.phase,'sampled');
  assert((await call('arm')).ok);assert.equal(j.phase,'armed');
  assert((await call('stop')).ok);assert.equal(closed,1);
  assert((await call('settle')).error);assert.equal(closed,1);
}
(async()=>{
  await test();
  await test({updatedAt:140,pension:{tick:7,mons:[{uid:'A',candy:11}]}});
  for(const arm of [true,false]){
    for(const patch of [{lastTick:121},{adv:{battle:{turn:4}}},{team:[2,1]},
        {buffs:{}},{pension:{tick:7,mons:[{uid:'B',candy:11}]}}])await test(patch,{arm,stop:true});
    await test({},{arm,stop:true,modal:true});await test({},{arm,stop:true,order:true});
  }
  console.log('PASS AWAY690 stale token, stop, heartbeat, timer-only save fields, 14 conflict checks');
})().catch(e=>{console.error(e);process.exitCode=1});
