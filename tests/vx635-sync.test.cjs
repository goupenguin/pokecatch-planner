'use strict';
// Simulate the extension background page locally. No real account or network.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=['sync-targets','sync'].map(name=>fs.readFileSync('chrome/'+name+'.js','utf8')).join('\n');
const glue=fs.readFileSync('chrome/glue.js','utf8');
assert.match(glue,/id="rlon" type="checkbox"/);
assert.match(glue,/id="pairnow"[^>]*>马上同步一次/);
const cfg={relay:'x'.repeat(24)},writes=[],events={},alarms=new Map();
const store={pcpSync:{...cfg,on:false},pcpSnap:{readAt:1,mons:[{u:1,i:3,l:25,token:'private'}],trainer:{name:'private'},target635:101,autoSwitch:false}};
const event=key=>({addListener(fn){events[key]=fn}});
const browser={storage:{local:{
  get:async keys=>structuredClone(Object.fromEntries([].concat(keys).map(k=>[k,store[k]]))),
  set:async patch=>Object.assign(store,structuredClone(patch))
},onChanged:event('changed')},tabs:{query:async()=>[{active:false}]},
  alarms:{onAlarm:event('alarm'),create:(k,o)=>alarms.set(k,o.periodInMinutes),clear:k=>alarms.delete(k)},
  runtime:{getManifest:()=>({host_permissions:['https://fixture.test/pcp-sync/v1/*']}),onMessage:event('message')}};
const ctx={browser,self:{},setTimeout,clearTimeout,AbortController,fetch:async(url,req)=>{
  assert.equal(req.credentials,'omit');
  if(req.method==='POST')writes.push(JSON.parse(req.body));
  return {ok:true,json:async()=>({ok:true})};
}};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function test(){
  vm.runInNewContext(source,ctx);
  await flush();
  assert.equal(alarms.size,0);
  const change=async value=>{
    store.pcpSync=value;
    events.changed({pcpSync:{newValue:value}},'local');
    await flush();
  };
  await change(cfg);
  assert.equal(alarms.get('pcp-sync'),30);
  assert.equal(writes[0].kind,'full');
  assert.deepEqual(writes[0].snap,{readAt:1,mons:[{u:1,i:3,l:25}],perfLog:[]});
  const tick=async()=>{events.alarm({name:'pcp-sync'});await flush()};
  await tick();
  assert.equal(writes.length,1);
  store.pcpSnap.mons[0].l++;
  await tick();
  assert.deepEqual(writes[1].mset,[{u:1,i:3,l:26}]);
  store.pcpSnap.items={'exp-candy-s':5};
  events.message({pcp:'syncnow'});await flush();
  assert.deepEqual(writes[2].set,{items:{'exp-candy-s':5}});
  // Rejected reads must not disable the timer or strand the single active run.
  const api=browser.storage.local,get=api.get,set=api.set;
  store.pcpSnap.items={'exp-candy-s':7};
  api.get=async()=>{throw Error('unavailable')};
  await tick();assert.equal(writes.length,3);assert.equal(alarms.get('pcp-sync'),30);
  api.get=get;await tick();
  assert.equal(writes.length,4);assert.deepEqual(writes[3].set,{items:{'exp-candy-s':7}});
  api.set=async()=>{throw Error('quota')};await tick();api.set=set;
  store.pcpSnap.mons[0].l++;
  await tick();assert.equal(writes.length,5);assert.equal(writes[4].mset[0].l,27);
  await change({...cfg,on:false});
  store.pcpSnap.readAt++;
  await tick();events.message({pcp:'syncnow'});await flush();
  assert.equal(alarms.size,0);assert.equal(writes.length,5);
  // A cold-start failure also recovers on an explicit request, respecting pause.
  api.get=async()=>{throw Error('unavailable')};store.pcpSync=cfg;
  store.pcpPaused=true;store.pcpSnap.mons[0].l++;
  vm.runInNewContext(source,{...ctx});
  await flush();api.get=get;
  events.message({pcp:'syncnow'});await flush();assert.equal(writes.length,5);
  store.pcpPaused=false;events.changed({pcpPaused:{newValue:false}},'local');await flush();
  assert.equal(writes.length,6);
  await change({...cfg,on:false});
  assert.equal(alarms.size,0);
  console.log('PASS sync controls, enabled, background timer, nochange, manual diff, allowlist, disabled');
}
test().catch(e=>{console.error(e);process.exitCode=1});
