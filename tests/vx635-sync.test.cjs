'use strict';
// Simulate the extension background page locally. No real account or network.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('chrome/sync.js','utf8');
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
  runtime:{onMessage:event('message')}};
const ctx={browser,self:{},setTimeout,clearTimeout,AbortController,fetch:async(url,req)=>{
  assert.equal(req.credentials,'omit');
  if(req.method==='POST')writes.push(JSON.parse(req.body));
  return {ok:true,json:async()=>({})};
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
  await change({...cfg,on:false});
  store.pcpSnap.readAt++;
  await tick();events.message({pcp:'syncnow'});await flush();
  assert.equal(alarms.size,0);assert.equal(writes.length,3);
  console.log('PASS sync controls, enabled, background timer, nochange, manual diff, allowlist, disabled');
}
test().catch(e=>{console.error(e);process.exitCode=1});
