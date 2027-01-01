'use strict';
// Use the production manifests, scheduler, event calculation and message listeners.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const test=require('node:test');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'..',f),'utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const event=()=>{const f=[];return {addListener:fn=>f.push(fn),emit:(...a)=>f.map(fn=>fn(...a))}};
async function boot(file){
  const manifest=JSON.parse(read(file)),alarms=new Map(),sent=[],clock=Date.UTC(2027,0,4,22);
  const data={pcpRem:{notify:true},pcpSnap:{seed:{id:1},eggs:[{id:1,hatchAt:clock+900000}]}};
  const changes=event(),messages=event(),installed=event(),perm=event(),level=event(),timers=new Map();
  let now=clock,status='granted',mode='ok',seq=0,queries=0;
  const api={runtime:{id:'extension',onMessage:messages,onInstalled:installed,onStartup:event(),getManifest:()=>manifest,getURL:f=>'extension://test/'+f},
    action:{onClicked:event()},tabs:{onActivated:event(),query:async()=>[]},permissions:{onAdded:perm,onRemoved:perm},
    alarms:{onAlarm:event(),getAll:async()=>[...alarms.values()],clear:async k=>alarms.delete(k),
      create:async(name,o)=>alarms.set(name,{name,scheduledTime:o.when,...o})},
    storage:{onChanged:changes,local:{get:async keys=>Object.fromEntries([].concat(keys).filter(k=>k in data).map(k=>[k,data[k]])),
      set:async o=>{Object.assign(data,o);changes.emit(Object.fromEntries(Object.keys(o).map(k=>[k,{newValue:o[k]}])),'local')}}}};
  if(manifest.permissions.includes('notifications'))api.notifications={
    getPermissionLevel:async()=>{queries++;return status},onPermissionLevelChanged:level,
    create:async(id,options)=>{if(mode==='fail')throw Error('request rejected');if(mode==='silent')return;sent.push([id,options]);return id}
  };
  const ctx=vm.createContext({browser:api,Date:class extends Date{static now(){return now}},Intl,console,URL,
    setTimeout:(fn,ms)=>{timers.set(++seq,{fn,ms});return seq},clearTimeout:id=>timers.delete(id),
    fetch:async()=>({json:async()=>({})})});
  vm.runInContext(read('chrome/reminders.js'),ctx);
  vm.runInContext(read('chrome/bg.js'),ctx);await tick();
  const call=async(pcp='test',sender={id:'extension',url:api.runtime.getURL('planner.html?tk=sample')})=>{
    const replies=[];messages.emit({pcp},sender,v=>replies.push(v));await tick();return replies;
  };
  const scheduled=()=>[...alarms.values()].filter(a=>a.name.startsWith('pcp|ev|'));
  return {sent,api,data,call,scheduled,alarms,perm,installed,queries:()=>queries,
    setMode:v=>mode=v,access:async v=>{status=v;level.emit(v);await tick()},
    fire:async a=>{now=a.scheduledTime;alarms.delete(a.name);api.alarms.onAlarm.emit(a);await tick();await tick()},
    set:async o=>{await api.storage.local.set(o);await tick();
      for(const [id,t] of timers)if(t.ms===2000){timers.delete(id);await t.fn()}await tick()}
  };
}
for(const path of ['chrome/manifest.json','manifests/firefox-classic.json']){
  test(path+' install, update, scheduled receipt, pause and opt-out',async()=>{
    const b=await boot(path);
    assert.ok(b.api.notifications,'release missing notifications permission');
    assert.ok(b.scheduled().length);
    const first=b.scheduled()[0];b.alarms.delete(first.name);
    b.installed.emit({reason:'update'});await tick();assert(b.alarms.has(first.name),'restore missing alarm');
    assert.equal((await b.call())[0]?.status,'accepted');assert.equal(b.sent.length,1);
    await b.fire(first);assert(b.sent.some(([id])=>id.startsWith('pcp-egg')));
    const count=b.sent.length;
    await b.set({pcpPaused:true});assert.equal(b.scheduled().length,0);
    assert.equal((await b.call())[0].status,'paused');await b.fire(first);assert.equal(b.sent.length,count);
    await b.set({pcpPaused:false});assert(b.scheduled().length);
    await b.set({pcpRem:{notify:false}});assert.equal(b.scheduled().length,0);
    assert.equal((await b.call())[0].status,'off');await b.fire(first);assert.equal(b.sent.length,count);
  });
}
test('permissions, absent API, denied preference, silent and rejected creates, sender',async()=>{
  const b=await boot('chrome/manifest.json');
  assert.deepEqual(await b.call('test',{id:'foreign',url:'https://example.invalid/'}),[]);
  await b.access('denied');assert.equal((await b.call())[0]?.status,'denied');
  assert.equal(b.scheduled().length,0);assert.equal(b.sent.length,0);
  await b.access('granted');assert.ok(b.scheduled().length>0);
  b.setMode('fail');await b.fire(b.scheduled()[0]);assert(!b.data.pcpSent);
  assert.equal((await b.call('notify-status'))[0].status,'failed');
  for(const mode of ['fail','silent']){b.setMode(mode);assert.equal((await b.call())[0].status,'failed')}
  b.setMode('ok');assert.equal((await b.call())[0].status,'accepted');
  assert.equal((await b.call('notify-status'))[0].status,'ready');
  const original=b.api.notifications;delete b.api.notifications;
  b.perm.emit({permissions:['notifications']});await tick();
  assert.equal((await b.call())[0].status,'unavailable');assert.equal(b.scheduled().length,0);
  b.api.notifications=original;b.perm.emit({permissions:['notifications']});await tick();
  assert.ok(b.scheduled().length>0);assert.equal(b.sent.length,1);
  const n=b.queries();
  for(let i=0;i<120;i++)await b.set({pcpSnap:{...b.data.pcpSnap,money:i}});
  assert.equal(b.queries(),n,'unrelated battle updates must not poll notification permissions');
});
