'use strict';
// Re-run factory battles with the matchup, target and switch shortcuts
// disabled. Compare the order of actions too: one skipped random draw can
// change a later decision even if two teams reach the same floor.
global.self=global;
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../chrome',f),'utf8');
require('../chrome/core.js');require('../chrome/cf.js');
const F=global.PCF;
function engine(){
  const e=vm.createContext(vm.constants.DONT_CONTEXTIFY);
  Object.assign(e,{self:e,onmessage:null,postMessage(){},CustomEvent,structuredClone,performance,console,
    importScripts:(...files)=>files.forEach(f=>vm.runInContext(read(f),e,{filename:f}))});
  const source=read('candy-worker.js').replace('const events=Adventure.step();',
    'const events=Adventure.step();self.trace434(events,state.candy?.last);');
  vm.runInContext(source,e,{filename:'candy-worker.js'});
  const trace=[];
  e.trace434=(events,last)=>{
    for(const x of events){
      if(x.type==='towerEnd')trace.push(JSON.stringify([x.type,last.floor,last.ms,last.got,last.team]));
      else if(['attack','send','allyKo','enemyKo','status','reveal','towerFloor'].includes(x.type))
        trace.push([x.type,x.side,x.slot,x.uid,x.target,x.out,x.outKo,x.move?.key,x.damage,x.hp,x.maxHp,
          x.crit,x.miss,x.inflict,x.mon?.id,x.status,x.what,x.floor,x.drain,x.attHp,x.thaw,x.eff,
          x.hits&&JSON.stringify(x.hits)].join(':'));
    }
  };
  e.trace=trace;
  return e;
}
const slow=engine(),fast=engine(),day='2026-12-24';
const party=[483,483,382,716,94,471].map((i,j)=>({u:'test-'+j,i,l:98,r:4,s:j%2,w:'box',
  taste:{up:{spa:j*3+1},h:'atk'},b:j===0?['roar-of-time']:[]}));
const snap={seed:{id:7,since:1},mons:party,client640:process.argv.includes('--640'),autoSwitch:true,story:{unlocked:101,chapter:100,badges:['Maître Kalos']},
  dexCaught:[483,382,716],dexShiny:[483,716],items:{}};
let trials=0,actions=0;
const numbers=x=>structuredClone([x.floors,x.receipts,x.doubles]);
function check(q){
  fast.trace.length=slow.trace.length=0;
  const a=slow.replayTeam({...q,fast415:false,fast405:false});
  const b=fast.replayTeam(q);
  assert.deepEqual(numbers(b),numbers(a),q.type+' / '+q.day);
  assert.equal(fast.trace.length,slow.trace.length);
  const bad=slow.trace.findIndex((v,i)=>v!==fast.trace[i]);
  assert.equal(bad,-1,q.type+' / '+q.day+' action '+bad+' '+slow.trace[bad]+' vs '+fast.trace[bad]);
  assert(F.settle314(q.mons,b,b.n));
  trials+=b.n;actions+=fast.trace.length;
  return b;
}
function main(){
  for(const [index,type] of F.TYPES.entries()){
    const mons=party.map((m,j)=>({...m,l:55+((index+j)%5)*10,r:(j+index)%6,
      ...(j===5&&index%4===2?{i:132,b:[]}:{})}));
    const input=F.experiment414({...snap,autoSwitch:index%4!==1},mons,'2026-12-'+(10+index),type,12);
    check(input);
  }
  const q=F.experiment414(snap,party,day,'water',12),first=check(q);
  // The game sets hpMult=1 on ordinary opponents. A dormant foe cache
  // can pass every battle comparison while rebuilding on every run.
  const memo=vm.runInContext('batch415.memo',fast);
  const rows=memo.factory415.filter(f=>f?.foes434?.size);
  assert(rows.length>=10,'no factory opponent reuse');
  const foes=rows.map(f=>[...f.foes434.values()]);
  assert(foes.every(row=>row.length<=6),'unbounded per-floor opponents');
  const sameTeam=fast.replayTeam(q);
  assert.deepEqual(numbers(sameTeam),numbers(first));
  assert(rows.every((f,i)=>[...f.foes434.values()].every((v,j)=>v===foes[i][j])),'rebuilt identical opponent');
  for(const team of [party.slice().reverse(),party.map((m,j)=>j?m:{...m,b:[]}),
    party.map((m,j)=>j!==4?m:{...m,taste:{h:'atk',up:{spa:25}}})]){
    check(F.experiment414(snap,team,day,'water',12));
  }
  assert.deepEqual(numbers(first),numbers(check(q)));
  check({...q,autoSwitch:false});check({...q,dexShiny:[]});
  const full=check(F.experiment414(snap,party,day,'water',32));
  const resumed=fast.replayTeam(F.experiment414(snap,party,day,'water',32,first));
  assert.deepEqual(numbers(resumed).slice(0,2),numbers(full).slice(0,2));
  return full;
}
async function capacity(full){
  const data={},store={
    async get(k){return {[k]:data[k]}},async set(obj){Object.assign(data,obj)},
    async remove(keys){for(const k of keys)delete data[k]}
  };
  function checkpoint(i,n=32){
    const team=party.map((m,j)=>j?m:{...m,u:'unit-'+i});
    return F.replay404(snap,team,day,'water',n,store);
  }
  for(let i=0;i<78;i++){
    const item=checkpoint(i,12);
    assert(item.record({floors:full.floors.slice(0,12),receipts:full.receipts.slice(0,12)}));
  }
  await new Promise(resolve=>setImmediate(resolve));
  for(let i=0;i<78;i++){
    const item=checkpoint(i);
    assert.equal(item.load(data),12);
    assert(item.record(full));
  }
  await new Promise(resolve=>setImmediate(resolve));
  for(let i=0;i<78;i++)assert.equal(checkpoint(i).load(data),32);
  for(let i=78;i<193;i++)assert(checkpoint(i).record(full));
  await new Promise(resolve=>setImmediate(resolve));
  for(let i=0;i<193;i++)assert.equal(checkpoint(i).load(data),32);
  for(let i=193;i<338;i++)assert(checkpoint(i).record(full));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(new Set(data.pcpReplayKeys404).size,320);
  assert.equal(Object.keys(data).length,321);
  assert.equal(checkpoint(0).load(data),0);
  assert.equal(checkpoint(337).load(data),32);
  console.log('PASS 434 /',trials,'trials,',actions,'actions, all 18 types, paired forms, switches, move bans, transformations, 12 -> 32, bounded cache');
}
capacity(main()).catch(e=>{console.error(e);process.exitCode=1});
