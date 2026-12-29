'use strict';
// Exercise the panel's actual worker messages. Optional local unpacked
// reference package compares every result to the retired handler.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../chrome');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function worker(base,file){
  const messages=[],ctx=vm.createContext({postMessage:m=>messages.push(structuredClone(m)),performance});
  ctx.self=ctx;
  ctx.importScripts=(...files)=>{
    for(const f of files)vm.runInContext(fs.readFileSync(path.join(base,f),'utf8'),ctx,{filename:f});
  };
  ctx.importScripts(file);
  return async data=>{
    messages.length=0;
    await ctx.onmessage({data:structuredClone(data)});
    return messages.slice();
  };
}
async function run(){
  const app=read('app.js'),game=read('game.js'),picker=read('team-switch630.js');
  assert.equal((game.match(/PCTeamSwitch630\.runEvent\(/g)||[]).length,1);
  assert.equal((game.match(/PCTeamSwitch630\.runMainParty\(/g)||[]).length,1);
  assert.equal((picker.match(/function planEventOps\(/g)||[]).length,1);
  assert.doesNotMatch(game+picker,/function (nextEventMove|bossBlocker|storyMove)\(/);
  assert.match(app,/spawnWorker588\('evtworker\.js\?[^\n]*'bloc'\)/);
  const current=worker(root,'evtworker.js');
  const old=process.env.PCP_REFERENCE682&&worker(process.env.PCP_REFERENCE682,'blocworker.js');
  const data={t:'data',bloc:JSON.parse(read('data/bloc.json')),moves:JSON.parse(read('data/moves.json'))};
  for(const send of [current,old].filter(Boolean))assert.deepEqual(await send(data),[]);
  const mons=Array.from({length:15},(_,i)=>({u:'m'+i,i:30+17*i,l:91+i%10,r:i%6,s:i%2,w:'box'}));
  const tastes=['atk','def','spa','spd','spe'].map(k=>[k,k]);
  for(const [key,bid,taste,attempt,pool] of [
    ['first',71,'atk',1,mons],['second',89,'spd',2,mons.slice().reverse()],
    ['short',143,'spa',1,[]]
  ]){
    const query={key,bid,taste,attempt,mons:pool,tastes,bonus:{m4:10},today:'2026-12-29'};
    const events=await current({...query,t:'blocSummary581'});
    if(old)assert.deepEqual(events,await old({...query,t:'run'}));
    assert(events.every(e=>e.key===key));
    assert.equal(events.filter(e=>e.t==='done').length,1);
    const done=events.at(-1);
    assert.equal(done.t,'done');assert(!done.err,done.err);
    if(pool.length){
      assert.equal(new Set(done.r.team).size,10);
      assert.deepEqual(done.r.rows.map(r=>r.k),tastes.map(t=>t[0]));
    }else assert.equal(done.r,null);
  }
  console.log('PASS single event and party entry, three block summaries, one receipt each'+(old?', full reference parity':''));
}
run().catch(e=>{console.error(e);process.exitCode=1});
