'use strict';
// Synthetic fixtures only. Compare CPU before transport against the 5.7.1 source.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const src=(file,base=false)=>base?execFileSync('git',['show','30c19d3:chrome/'+file+'.js'],{encoding:'utf8'}):fs.readFileSync('chrome/'+file+'.js','utf8');
const tick=()=>new Promise(r=>setImmediate(r));
const event=()=>{const set=new Set();return {addListener:f=>set.add(f),removeListener:f=>set.delete(f),emit:(...a)=>{for(const f of set)f(...a)}}};
const midnight=Date.parse('2026-12-26T23:00:00Z');
let now=midnight-1000;
class Clock extends Date{static now(){return now}}
function timers(){
  const jobs=new Map();
  return {setTimeout(f,ms){jobs.set(f,ms);return f},clearTimeout(f){jobs.delete(f)},
    fire(ms){const f=[...jobs.keys()].find(k=>jobs.get(k)===ms);assert.ok(f,'timer '+ms);jobs.delete(f);f()}};
}
async function background(){
  const time=timers(),workers=[],messages=event(),suspend=event(),connect=event();
  let failPost=false,unblock;
  class Worker{
    constructor(url){this.url=url;this.posts=[];this.ends=0;workers.push(this)}
    terminate(){this.ends++}
    postMessage(data){if(failPost)throw new TypeError('private payload');this.posts.push(data)}
  }
  const api={runtime:{id:'test',onMessage:messages,onConnect:connect,onSuspend:suspend,onInstalled:event(),onStartup:event(),
    getManifest:()=>({manifest_version:2,version:'5.7.1'}),getURL:p=>p},
    action:{onClicked:event()},tabs:{onActivated:event(),query:async()=>[{id:1}]},
    scripting:{executeScript(){throw new Error('private payload')}},
    alarms:{getAll:async()=>{throw Error('offline')},onAlarm:event()},
    storage:{onChanged:event(),local:{get:async()=>({pcpSnap:{mons:[]}})}}};
  const c=vm.createContext({browser:api,Worker,Date:Clock,...time,URL,Blob,PCP:{ugOwner:()=> 'fixture'},
    fetch:async file=>{if(file==='giant-worker.js')await new Promise(r=>unblock=r);return {ok:true,text:async()=>''}}});
  vm.runInContext(src('bg'),c);await tick();
  const send=pcp=>new Promise(r=>messages.emit({pcp,owner:'fixture'},{tab:{id:1}},r));
  const ring=()=>c.bgSwallow588.ring;
  for(const query of [()=>[{id:1}],()=>Promise.reject(Error('private payload'))]){
    api.tabs.query=query;
    assert.deepEqual(structuredClone(await send('readFriendsAnyTab584')),{ok:false,cards:[]});
  }
  api.storage.local.get=()=>Promise.reject(Error('private payload'));
  await vm.runInContext("P('pcpSnap')",c);
  api.storage.local.get=async()=>({pcpSnap:{mons:[]}});
  assert.ok(ring().some(r=>r.tag==='storage.get')&&ring().some(r=>r.tag==='alarms.start'));
  assert.equal(ring().filter(r=>r.tag==='friends584.read').length,1);
  now+=29999;c.bgSwallow588('friends584.read',Error());assert.equal(ring().filter(r=>r.tag==='friends584.read').length,1);
  now++;c.bgSwallow588('friends584.read',Error());assert.equal(ring().filter(r=>r.tag==='friends584.read').length,2);
  assert.ok(!JSON.stringify(ring()).includes('private payload'));
  for(let i=0;i<75;i++)c.bgSwallow588('test.'+i,Error());
  assert.equal(ring().length,64);assert.ok(ring().some(r=>r.tag==='test.74'));

  failPost=true;assert.equal((await send('bossEval')).err,'private payload');
  assert.equal(workers[0].ends,1);assert.equal(vm.runInContext('BG_WORKERS.size',c),0);
  failPost=false;
  let done=send('bossEval');await tick();const w=workers.at(-1);
  w.onmessage({data:{t:'evalDone',res:42}});assert.equal(await done,42);
  assert.equal(w.onmessageerror,null);assert.equal(w.ends,0);
  done=send('bossEval');await tick();assert.equal(workers.at(-1),w);
  time.fire(28700);assert.equal((await done).err,'timeout');assert.equal(w.ends,1);
  done=send('bossEval');await tick();
  workers.at(-1).onmessage({data:{t:'evalDone',res:43}});await done;
  time.fire(60000);assert.equal(workers.at(-1).ends,1);
  const port=()=>{
    const p={name:'pcp-worker567',sender:{id:'test'},onMessage:event(),onDisconnect:event(),out:[],postMessage(m){this.out.push(m)}};
    connect.emit(p);p.init=file=>p.onMessage.emit({t:'init567',file});return p;
  };
  const p=port();p.init('save-worker.js');const first=workers.at(-1),late=first.onmessage;
  p.init('giant-worker.js');assert.equal(first.ends,1);late({data:1});
  p.onMessage.emit({t:'post567',data:'obsolete'});
  p.init('worker.js');const current=workers.at(-1);unblock();await tick();
  assert.equal(workers.at(-1),current);assert.deepEqual(current.posts,[]);assert.equal(p.out.length,0);
  failPost=true;p.onMessage.emit({t:'post567',data:1});failPost=false;
  assert.equal(current.ends,1);assert.equal(p.out[0].t,'err567');
  const slow=port();slow.init('giant-worker.js');time.fire(30000);unblock();await tick();
  assert.equal(slow.out[0].t,'err567');assert.equal(workers.at(-1),current);
  const blob=port();blob.init('giant-worker.js');unblock();await tick();
  assert.match(workers.at(-1).url,/^blob:/);blob.onDisconnect.emit();assert.equal(workers.at(-1).ends,1);
  const live=port();live.init('save-worker.js');done=send('bossEval');await tick();
  suspend.emit();suspend.emit();assert.equal((await done).err,'paused');
  assert.ok(workers.every(w=>w.ends===1));assert.equal(vm.runInContext('bgPorts588.size+BG_WORKERS.size',c),0);
  console.log('PASS background: bounded redacted errors, friend fallback, worker reuse, clone failure, replacement, timeout, disconnect and shutdown');
}

function runtime(){
  const c=vm.createContext({Date:Clock,...timers(),console,Math,JSON,Array,Object,Number,String,Map,Set});
  c.self=c;
  for(const name of ['combat-core569','core','calc'])vm.runInContext(src(name),c,{filename:name});
  return c;
}
function cache(base){
  const c=runtime();
  vm.runInContext(src('compute'),c);
  vm.runInContext(src('cache',base),c);
  const {PCJ:J,PCC:C,PCP_CACHE:store}=c;
  J.setData({species:require('../chrome/data/species.json')});
  const jobs=[150,488,493].map(bid=>({k:'boss',bid,size:6,noUps:1}));
  const snap={seed:{since:10,id:1},dexShiny:[2,4],dexCaught:[1,2],mons:Array.from({length:320},(_,i)=>({u:i+1,i:i+1,l:80,r:2,w:'box',s:i%5===0}))};
  const meta={game:{version:'test'}};
  let calls=0;
  const keyOf=J.keyOf;J.keyOf=(...a)=>{calls++;return keyOf(...a)};
  function prepare(s,ver){
    for(const job of jobs){
      const tag=J.tagOf(job),key=keyOf(job,s,C.shinyCtx(s),J.verOf(meta,ver));
      store.byKey[key]={res:{bossStage:C.bossStage(tag,s),bossModel:C.BOSS_MODEL,bossWeather:null,bossNight:false,
        team:s.mons.slice(0,6).map(m=>m.u),win:0.75,trial:{wins:1500,n:2000}}};
      store.byTag[tag]=key;
    }
  }
  prepare(snap,'a');
  const run=()=>store.schedule(snap,null,meta,'a',{jobs});
  function check(){
    const results=[];
    for(const [id,since,ver] of [[1,10,'a'],[2,10,'a'],[2,12,'b'],[1,10,'a']]){
      const s={...snap,seed:{id,since},mons:[{...snap.mons[0],l:79+id},...snap.mons.slice(1)]};
      prepare(s,ver);
      const before=calls,result=store.schedule(s,null,meta,ver,{jobs});
      assert.equal(result.cached,3);
      assert.equal(calls-before,base?6:3);
      results.push([result,store.runSig,{...store.byTag},store.progress()]);
    }
    return results;
  }
  function deferred(){
    const posted=[];
    c.Worker=class{postMessage(m){posted.push(m)}terminate(){}};
    const first=store.schedule(snap,null,meta,'cold',{jobs:[jobs[0]]});
    assert.equal(first.need,1);
    const changed=structuredClone(snap);
    const second=store.schedule(changed,null,meta,'pending',{jobs:[jobs[0]]});
    assert.equal(second.debounced,1);
    changed.seed.id=3;changed.mons[0].l=100;
    now+=86400000;
    c.fire(320);
    const last=posted.at(-1);
    assert.equal(last.t,'run');
    assert.equal(last.jobs[0].key,keyOf(jobs[0],changed,C.shinyCtx(changed),J.verOf(meta,'pending')));
    store.stop();
    return posted;
  }
  return {run,check,deferred};
}
function worker(base,native=true){
  const c=runtime();let result;
  c.postMessage=m=>{result=m};
  if(native)c.importScripts=()=>{};
  vm.runInContext(src('save-worker',base),c);
  const handler=native?c.onmessage:c.__pcpCreateSaveProcessor(c);
  return async data=>{
    result=null;await handler({data});
    if(result?.type!=='result')throw Error(result?.message||'missing save response');
    return result;
  };
}
const equal=(a,b)=>{
  assert.deepStrictEqual(structuredClone(a),structuredClone(b));
  assert.equal(JSON.stringify(a),JSON.stringify(b));
};
async function bench(label,n,steps){
  const times=[[],[]];
  for(let r=-1;r<7;r++)for(const i of r%2?[1,0]:[0,1]){
    const begin=performance.now();
    for(let j=0;j<n;j++)await steps[i]();
    if(r>=0)times[i].push(performance.now()-begin);
  }
  const [a,b]=times.map(x=>x.sort((a,b)=>a-b)[3]);
  console.log(label+' x'+n+' median (7): '+a.toFixed(3)+' ms -> '+b.toFixed(3)+' ms, '+(100-100*b/a).toFixed(1)+'% less time');
  assert.ok(b<=a*.8,label+' needs >=20% less time');
}
async function compare(){
  now=midnight-1000;
  const old=cache(true),next=cache(false);
  equal(old.check(),next.check());
  await bench('cache.schedule (3 boss hits, 320 mons, 6 -> 3 key calls)',80,[old.run,next.run]);
  const start=now,posted=old.deferred();now=start;
  // Boss jobs now pass the owner to the local worker. Check both the first
  // dispatch and the post-debounce account before comparing every other byte.
  const expectedOwners=[{since:10,id:1},{since:10,id:3}];
  assert.equal(posted.filter(m=>m.t==='run').length,expectedOwners.length);
  const withOwners=posted.map(m=>{
    if(m.t!=='run')return m;
    assert.ok(!Object.hasOwn(m.snap,'seed'));
    return {...m,snap:{seed:expectedOwners.shift(),...m.snap}};
  });
  equal(withOwners,next.deferred());now=start;
  const before=worker(true),after=worker(false),local=worker(false,false);
  const save={trainer:{id:1,since:10},adv:{chapter:1},stats:{battles:2},team:[1],updatedAt:now,
    mons:Array.from({length:320},(_,i)=>({uid:i+1,id:i+1,level:80,rank:2})),
    elite:Object.fromEntries(Array.from({length:85},(_,i)=>[i+1,{cx:{tries:i+.4,won:i%3===1,caught:i%2===1}}]))};
  const data={type:'save',id:1,device:'test',version:'a',pageHour221:12,raw:JSON.stringify(save)};
  async function check(){
    const a=await before(data),b=await after(data);
    // NPC718 protects the only standing member. This fixture has exactly
    // one party UID. Compare the full result against the revised key.
    const oldKey=JSON.parse(a.save.tradeKey72);
    assert.deepEqual(oldKey,[null,null,null,null,null,null,null,null,[]]);
    const tradeKey72=JSON.stringify([...oldKey,1]);
    assert.equal(b.save.tradeKey72,tradeKey72);
    equal({...a,save:{...a.save,tradeKey72}},b);
    return b.save.cxTries;
  }
  const rows=await check();assert.equal(await check(),rows);
  (await local(data)).save.cxTries[1].tries=999;
  assert.equal((await local(data)).save.cxTries[1].tries,0);
  await bench('save-worker (unchanged save, 85 elite rows, before IPC)',1200,[()=>before(data),()=>after(data)]);
  save.updatedAt++;data.raw=JSON.stringify(save);assert.equal(await check(),rows);
  now=midnight+1;const day=await check();assert.notEqual(day,rows);
  data.version='b';const ver=await check();assert.notEqual(ver,day);
  data.device='other';assert.notEqual(await check(),ver);
  save.trainer.id=2;save.elite[1].cx.tries=22;data.raw=JSON.stringify(save);
  assert.equal((await check())[1].tries,22);
  save.trainer.since=11;save.adv.zone={id:1,foe:7};save.elite[1].cxf={7:{tries:33}};
  data.raw=JSON.stringify(save);assert.equal((await check())[1].tries,33);
  delete save.adv.zone;data.raw=JSON.stringify(save);assert.equal((await check())[1].tries,22);
  console.log('PASS 30c19d3 with NPC718 sole UID: deep equality and JSON bytes, timestamp, account, game day, device, version, zone and local fallback');
}
(async()=>{await background();await compare()})().catch(e=>{console.error(e);process.exitCode=1});
